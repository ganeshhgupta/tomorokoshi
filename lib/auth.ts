import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import sql from "@/lib/db";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/auth",
    newUser: "/onboarding",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
        isSignUp: { label: "Is Sign Up", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        const isSignUp = credentials.isSignUp === "true";

        if (isSignUp) {
          // Check if user exists
          const existing = await sql`
            SELECT id FROM users WHERE email = ${credentials.email}
          `;
          if (existing.length > 0) {
            throw new Error("An account with this email already exists");
          }

          // Create new user
          const passwordHash = await bcrypt.hash(credentials.password, 12);
          const [newUser] = await sql`
            INSERT INTO users (email, name, password_hash)
            VALUES (${credentials.email}, ${credentials.name || null}, ${passwordHash})
            RETURNING id, email, name
          `;

          // Create profile
          await sql`
            INSERT INTO profiles (id, display_name)
            VALUES (${newUser.id}, ${credentials.name || null})
          `;

          return {
            id: newUser.id,
            email: newUser.email,
            name: newUser.name,
            isNewUser: true,
          };
        } else {
          // Sign in
          const [user] = await sql`
            SELECT u.id, u.email, u.name, u.password_hash, p.onboarding_completed
            FROM users u
            LEFT JOIN profiles p ON p.id = u.id
            WHERE u.email = ${credentials.email}
          `;

          if (!user) {
            throw new Error("No account found with this email");
          }

          const isValid = await bcrypt.compare(
            credentials.password,
            user.password_hash
          );
          if (!isValid) {
            throw new Error("Incorrect password");
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            onboardingCompleted: user.onboarding_completed,
          };
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // Allow client-side update() calls to patch the token
      if (trigger === "update" && session) {
        return { ...token, ...(session as Record<string, unknown>) };
      }
      if (user) {
        token.id = user.id;
        token.isNewUser = (user as { isNewUser?: boolean }).isNewUser;
        token.onboardingCompleted = (
          user as { onboardingCompleted?: boolean }
        ).onboardingCompleted;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { onboardingCompleted?: boolean }).onboardingCompleted =
          token.onboardingCompleted as boolean;
      }
      return session;
    },
  },
};
