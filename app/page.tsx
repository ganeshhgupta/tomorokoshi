'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import Link from 'next/link';

// ─── Animated background graph SVG ────────────────────────────────────────────

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  opacity: number;
}

function AnimatedGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      if (!canvas) return;
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }

    resize();
    window.addEventListener('resize', resize);

    // Init dots
    const count = 28;
    dotsRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 2 + Math.random() * 3.5,
      opacity: 0.3 + Math.random() * 0.5,
    }));

    function draw() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const dots = dotsRef.current;

      // Update positions
      dots.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0 || d.x > canvas.width) d.vx *= -1;
        if (d.y < 0 || d.y > canvas.height) d.vy *= -1;
      });

      // Draw connections
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x;
          const dy = dots[i].y - dots[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 160) {
            const alpha = (1 - dist / 160) * 0.15;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(45, 155, 155, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw dots
      dots.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(45, 155, 155, ${d.opacity})`;
        ctx.fill();
        // Outer glow
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(45, 155, 155, ${d.opacity * 0.08})`;
        ctx.fill();
      });

      animFrameRef.current = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full opacity-60"
      aria-hidden="true"
    />
  );
}

// ─── Feature cards data ─────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M7 8h14M7 13h10M7 18h7" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="2" y="3" width="24" height="22" rx="3" stroke="#2D9B9B" strokeWidth="1.5" />
      </svg>
    ),
    title: 'Journal with depth',
    description:
      'Every entry you write is more than words on a page. Tomorokoshi listens for patterns, tensions, and recurring themes — the architecture beneath what you say.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="3" fill="#2D9B9B" />
        <circle cx="6" cy="8" r="2" fill="#2D9B9B" opacity="0.6" />
        <circle cx="22" cy="8" r="2" fill="#2D9B9B" opacity="0.6" />
        <circle cx="6" cy="20" r="2" fill="#2D9B9B" opacity="0.6" />
        <circle cx="22" cy="20" r="2" fill="#2D9B9B" opacity="0.6" />
        <line x1="14" y1="14" x2="6" y2="8" stroke="#2D9B9B" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="14" y1="14" x2="22" y2="8" stroke="#2D9B9B" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="14" y1="14" x2="6" y2="20" stroke="#2D9B9B" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="14" y1="14" x2="22" y2="20" stroke="#2D9B9B" strokeWidth="1" strokeOpacity="0.4" />
      </svg>
    ),
    title: 'Your mind, mapped',
    description:
      'A living force graph grows with you. Nodes of belief, emotion, memory, and tendency — connected, weighted, and shifting as you reveal more of yourself.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M14 3C14 3 6 8 6 16a8 8 0 0016 0C22 8 14 3 14 3z" stroke="#2D9B9B" strokeWidth="1.5" />
        <path d="M14 10v4l3 3" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    title: 'A twin that knows you',
    description:
      'The twin is not a chatbot. It is a reflection built from your own words — capable of speaking back what you have not yet let yourself hear.',
  },
];

// ─── How it works steps ─────────────────────────────────────────────────────

const STEPS = [
  {
    number: '01',
    title: 'Write',
    description:
      'Open the journal and write freely. There is no judgment here, no audience. Only the space to be honest.',
  },
  {
    number: '02',
    title: 'Reflect',
    description:
      'Answer questions drawn from psychological frameworks. Watch your mental model take shape — layer by layer.',
  },
  {
    number: '03',
    title: 'Understand',
    description:
      'Speak to your twin. Explore your mind map. Find the patterns in yourself that were always there, waiting to be named.',
  },
];

// ─── Main Landing Page ──────────────────────────────────────────────────────

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const ctaHref = session ? '/dashboard' : '/auth';

  const handleCta = () => {
    if (session) {
      router.push('/dashboard');
    } else {
      router.push('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-background text-text-primary">

      {/* ── Minimal top nav ─────────────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-5 md:px-12">
        <span className="font-serif text-xl font-medium text-text-primary tracking-wide">
          Tomorokoshi
        </span>
        {mounted && (
          <Link
            href={ctaHref}
            className="text-sm text-text-secondary hover:text-text-primary transition-colors duration-200"
          >
            {status === 'authenticated' ? 'Dashboard' : 'Sign in'}
          </Link>
        )}
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center justify-center min-h-screen px-6 overflow-hidden">

        {/* Radial gradient bg */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(45,155,155,0.10) 0%, transparent 70%), radial-gradient(ellipse 60% 80% at 20% 80%, rgba(123,174,159,0.06) 0%, transparent 60%)',
          }}
          aria-hidden="true"
        />

        {/* Animated graph canvas */}
        <AnimatedGraph />

        {/* Hero content */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-block text-xs font-medium tracking-[0.2em] uppercase text-primary-teal mb-8 opacity-80">
              A space to know yourself
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="font-serif font-medium text-text-primary text-balance mb-6"
            style={{ fontSize: 'clamp(2.8rem, 8vw, 5.5rem)', lineHeight: 1.08, letterSpacing: '-0.02em' }}
          >
            A mirror that<br />
            <em className="not-italic" style={{ color: '#7BAE9F' }}>learns you.</em>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="text-text-secondary text-lg md:text-xl mb-12 max-w-xl leading-relaxed"
          >
            Write. Reflect. Know yourself.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              onClick={handleCta}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-base font-medium bg-primary-teal text-background hover:bg-primary-teal/90 transition-all duration-300 hover:shadow-glow-teal group"
            >
              Begin knowing yourself
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.55 }}
            className="mt-6 text-xs text-text-muted"
          >
            Free to start. No credit card required.
          </motion.p>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          aria-hidden="true"
        >
          <span className="text-xs text-text-muted tracking-widest uppercase">Scroll</span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-px h-8 bg-gradient-to-b from-text-muted/40 to-transparent"
          />
        </motion.div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section className="relative px-6 py-28 md:py-36 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-16"
        >
          <h2 className="font-serif text-3xl md:text-4xl font-medium text-text-primary mb-4">
            What Tomorokoshi does
          </h2>
          <p className="text-text-secondary max-w-lg mx-auto">
            Three interlocking tools, built to reflect rather than distract.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative group rounded-2xl p-7 bg-surface border border-primary-teal/10 hover:border-primary-teal/22 transition-all duration-500 overflow-hidden"
              style={{ borderTopWidth: '2px', borderTopColor: 'rgba(45,155,155,0.35)' }}
            >
              {/* Subtle glow on hover */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(45,155,155,0.06) 0%, transparent 70%)' }}
                aria-hidden="true"
              />
              <div className="relative z-10">
                <div className="mb-5 w-12 h-12 rounded-xl bg-primary-teal/10 border border-primary-teal/15 flex items-center justify-center">
                  {feature.icon}
                </div>
                <h3 className="font-serif text-xl font-medium text-text-primary mb-3">
                  {feature.title}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────────── */}
      <section className="relative px-6 py-24 md:py-32">
        {/* Subtle gradient */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(18,40,40,0.8) 0%, transparent 80%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-20"
          >
            <h2 className="font-serif text-3xl md:text-4xl font-medium text-text-primary mb-4">
              How it works
            </h2>
            <p className="text-text-secondary">
              A simple rhythm. An infinite depth.
            </p>
          </motion.div>

          <div className="space-y-12 md:space-y-16">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-8"
              >
                <div
                  className="flex-shrink-0 w-12 h-12 rounded-full border border-primary-teal/30 flex items-center justify-center"
                  style={{ background: 'rgba(45,155,155,0.08)' }}
                >
                  <span className="font-serif text-sm font-medium text-primary-teal">
                    {step.number}
                  </span>
                </div>
                <div className="pt-1 flex-1">
                  <h3 className="font-serif text-2xl font-medium text-text-primary mb-2">
                    {step.title}
                  </h3>
                  <p className="text-text-secondary leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Bottom CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="mt-20 text-center"
          >
            <button
              onClick={handleCta}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-base font-medium border border-primary-teal/30 text-primary-teal hover:bg-primary-teal/8 transition-all duration-300 group"
            >
              Start your first entry
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* ── Quote interlude ──────────────────────────────────────────────────── */}
      <section className="relative px-6 py-24 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 80% at 50% 50%, rgba(45,155,155,0.05) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <motion.blockquote
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-2xl mx-auto text-center"
        >
          <p className="font-serif text-2xl md:text-3xl font-light text-text-primary leading-relaxed italic mb-6">
            &ldquo;The most terrifying thing is to accept oneself completely.&rdquo;
          </p>
          <cite className="text-sm text-text-muted not-italic">— C.G. Jung</cite>
        </motion.blockquote>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="px-6 py-12 md:px-12 border-t border-primary-teal/8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="font-serif text-lg font-medium text-text-primary">Tomorokoshi</p>
            <p className="text-sm text-text-muted mt-1">A mirror that learns you.</p>
          </div>
          <p className="text-xs text-text-muted text-center">
            Built for depth. Designed for stillness.
          </p>
        </div>
      </footer>

    </div>
  );
}
