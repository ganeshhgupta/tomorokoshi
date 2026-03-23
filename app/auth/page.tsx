'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';

type Tab = 'signin' | 'signup';

interface FormState {
  name: string;
  email: string;
  password: string;
}

export default function AuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('signin');
  const [form, setForm] = useState<FormState>({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError(null);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await signIn('credentials', {
        email: form.email,
        password: form.password,
        redirect: false,
      });
      if (result?.error) {
        setError('Invalid email or password. Please try again.');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError('Please fill in all fields.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Registration failed. Please try again.');
        return;
      }
      // Auto sign in after register
      const result = await signIn('credentials', {
        email: form.email,
        password: form.password,
        redirect: false,
      });
      if (result?.error) {
        setError('Account created but sign-in failed. Please sign in manually.');
        setTab('signin');
      } else {
        router.push('/onboarding');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isSignIn = tab === 'signin';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 relative overflow-hidden">

      {/* Background radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 40%, rgba(45,155,155,0.07) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Ambient floating dots */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full bg-primary-teal/20"
            style={{
              left: `${10 + i * 11}%`,
              top: `${15 + (i % 3) * 25}%`,
            }}
            animate={{ y: [0, -16, 0], opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 4 + i * 0.7, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="font-serif text-4xl font-medium text-text-primary tracking-wide mb-2">
            Tomorokoshi
          </h1>
          <p className="text-sm text-text-muted">A mirror that learns you.</p>
        </div>

        {/* Card */}
        <div className="glass-card p-8 md:p-10">

          {/* Tab toggle */}
          <div className="relative flex mb-8 bg-surface-elevated/50 rounded-xl p-1">
            <motion.div
              layoutId="auth-tab-indicator"
              className="absolute inset-y-1 rounded-lg bg-surface border border-primary-teal/15"
              style={{ width: 'calc(50% - 2px)' }}
              animate={{ left: isSignIn ? '4px' : 'calc(50% - 2px)' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
            <button
              onClick={() => { setTab('signin'); setError(null); }}
              className={`relative z-10 flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
                isSignIn ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('signup'); setError(null); }}
              className={`relative z-10 flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
                !isSignIn ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Error message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="mb-6 overflow-hidden"
              >
                <div className="px-4 py-3 rounded-xl border border-primary-teal/25 bg-primary-teal/5 text-sm text-text-secondary">
                  {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <AnimatePresence mode="wait">
            {isSignIn ? (
              <motion.form
                key="signin"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                onSubmit={handleSignIn}
                className="space-y-4"
              >
                <AuthInput
                  label="Email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                <AuthInput
                  label="Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Your password"
                  autoComplete="current-password"
                />

                <div className="pt-2">
                  <SubmitButton loading={loading}>
                    Sign In →
                  </SubmitButton>
                </div>

                <p className="text-center text-sm text-text-muted pt-1">
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => { setTab('signup'); setError(null); }}
                    className="text-primary-teal hover:text-primary-teal/80 transition-colors"
                  >
                    Create an account
                  </button>
                </p>
              </motion.form>
            ) : (
              <motion.form
                key="signup"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                onSubmit={handleSignUp}
                className="space-y-4"
              >
                <AuthInput
                  label="Your name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="What do you go by?"
                  autoComplete="name"
                />
                <AuthInput
                  label="Email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                <AuthInput
                  label="Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />

                <div className="pt-2">
                  <SubmitButton loading={loading}>
                    Create account →
                  </SubmitButton>
                </div>

                <p className="text-center text-sm text-text-muted pt-1">
                  Already have one?{' '}
                  <button
                    type="button"
                    onClick={() => { setTab('signin'); setError(null); }}
                    className="text-primary-teal hover:text-primary-teal/80 transition-colors"
                  >
                    Sign in
                  </button>
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Back to landing */}
        <div className="text-center mt-8">
          <a href="/" className="text-xs text-text-muted hover:text-text-secondary transition-colors">
            ← Back to home
          </a>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

interface AuthInputProps {
  label: string;
  name: string;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  autoComplete?: string;
}

function AuthInput({ label, name, type, value, onChange, placeholder, autoComplete }: AuthInputProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={name}
        className="block text-xs font-medium text-text-muted uppercase tracking-wider"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full px-4 py-3 rounded-xl bg-surface-elevated/60 border border-primary-teal/12 text-text-primary placeholder:text-text-muted/60 text-sm focus:border-primary-teal/40 focus:bg-surface-elevated transition-all duration-200 outline-none"
      />
    </div>
  );
}

interface SubmitButtonProps {
  loading: boolean;
  children: React.ReactNode;
}

function SubmitButton({ loading, children }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full py-3.5 rounded-xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 disabled:opacity-50 disabled:pointer-events-none transition-all duration-200 flex items-center justify-center gap-2"
    >
      {loading ? (
        <>
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Please wait...
        </>
      ) : children}
    </button>
  );
}
