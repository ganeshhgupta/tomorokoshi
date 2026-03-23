'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { MoodTags } from '@/components/journal/mood-tags';
import { WordCounter } from '@/components/journal/word-counter';
import { countWords } from '@/lib/utils';

const MAX_WORDS_FOR_PROGRESS = 500;

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

type JournalState = 'writing' | 'listening' | 'done';

export default function JournalPage() {
  const { status } = useSession();
  const router = useRouter();
  const [content, setContent] = useState('');
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [journalState, setJournalState] = useState<JournalState>('writing');
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wordCount = countWords(content);
  const progressPercent = Math.min((wordCount / MAX_WORDS_FOR_PROGRESS) * 100, 100);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight}px`;
  }, [content]);

  // Focus textarea on mount
  useEffect(() => {
    const timer = setTimeout(() => textareaRef.current?.focus(), 400);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (wordCount < 50 || loading) return;
    setLoading(true);
    setJournalState('listening');

    try {
      await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mood_tags: moodTags }),
      });
    } catch {
      // proceed anyway
    }

    // Show listening state for 1.5s then navigate
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setJournalState('done');
    await new Promise((resolve) => setTimeout(resolve, 400));
    router.push('/dashboard');
  }, [content, moodTags, wordCount, loading, router]);

  if (status === 'loading') return null;

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">

      {/* Top progress line */}
      <motion.div
        className="fixed top-0 left-0 right-0 z-50 h-px bg-primary-teal/30"
        aria-hidden="true"
      >
        <motion.div
          className="h-full bg-primary-teal"
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </motion.div>

      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 20%, rgba(45,155,155,0.05) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Header info */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 flex items-center justify-between px-6 md:px-12 pt-8 pb-4"
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-text-muted hover:text-text-secondary transition-colors text-sm"
            aria-label="Back to dashboard"
          >
            ← Back
          </button>
          <span className="text-text-muted text-sm hidden md:inline">
            {getFormattedDate()} · Tomorokoshi Flow
          </span>
          <Link
            href="/journal/history"
            className="text-text-muted hover:text-text-secondary transition-colors text-xs hidden md:inline"
          >
            Past entries →
          </Link>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-xs tracking-widest uppercase text-text-muted/70">Daily Journal</p>
        </div>
      </motion.div>

      {/* Main writing area */}
      <div className="relative z-10 flex-1 flex flex-col max-w-3xl mx-auto w-full px-6 md:px-8 pb-48">

        {/* Prompt */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="pt-6 mb-8"
        >
          <p className="text-xs font-medium tracking-widest uppercase text-text-muted mb-3">
            Daily Prompt
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-text-primary leading-snug">
            What&apos;s on your mind today?
          </h1>
        </motion.div>

        {/* Textarea */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex-1"
        >
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Begin here..."
            disabled={journalState !== 'writing'}
            className="journal-textarea min-h-[300px] w-full font-serif text-lg md:text-xl leading-[1.9] resize-none"
            style={{ caretColor: '#2D9B9B' }}
            aria-label="Journal entry"
          />
        </motion.div>

        {/* Date (mobile) */}
        <p className="text-xs text-text-muted mt-2 md:hidden">
          {getFormattedDate()}
        </p>
      </div>

      {/* Bottom toolbar — fixed */}
      <AnimatePresence>
        {journalState === 'writing' && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-0 left-0 right-0 z-30"
            style={{
              background: 'rgba(13,31,31,0.96)',
              borderTop: '1px solid rgba(45,155,155,0.1)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <div className="max-w-3xl mx-auto px-6 md:px-8 py-4 space-y-4">
              {/* Mood tags */}
              <div>
                <p className="text-xs text-text-muted mb-2">How are you feeling?</p>
                <MoodTags selected={moodTags} onChange={setMoodTags} />
              </div>

              {/* Word counter + submit */}
              <WordCounter
                wordCount={wordCount}
                minWords={20}
                onSubmit={handleSubmit}
                loading={loading}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* "Listening" overlay */}
      <AnimatePresence>
        {journalState === 'listening' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center"
            style={{ background: 'rgba(13,31,31,0.96)' }}
          >
            <motion.div
              animate={{ scale: [1, 1.04, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="mb-8"
            >
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
                <circle cx="28" cy="28" r="24" stroke="rgba(45,155,155,0.2)" strokeWidth="1" />
                <circle cx="28" cy="28" r="16" stroke="rgba(45,155,155,0.3)" strokeWidth="1" />
                <circle cx="28" cy="28" r="6" fill="#2D9B9B" opacity="0.7" />
              </svg>
            </motion.div>
            <p className="font-serif text-2xl font-medium text-text-primary mb-2">
              Tomorokoshi is listening...
            </p>
            <p className="text-sm text-text-muted">
              Your words are becoming part of the map.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
