'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import type { DiscoveryQuestion } from '@/types';

const TOTAL_QUESTIONS = 10;

export default function DiscoverPage() {
  const { status } = useSession();
  const router = useRouter();
  const [questions, setQuestions] = useState<DiscoveryQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  const fetchQuestions = useCallback(async () => {
    try {
      const res = await fetch('/api/discover/questions');
      if (res.ok) {
        const data = (await res.json()) as DiscoveryQuestion[] | { questions?: DiscoveryQuestion[] };
        const qs = Array.isArray(data) ? data : (data.questions ?? []);
        setQuestions(qs.slice(0, TOTAL_QUESTIONS));
      }
    } catch {
      // fail silently — will show empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      void fetchQuestions();
    }
  }, [status, fetchQuestions]);

  const currentQuestion = questions[currentIndex];
  const progressPercent = (currentIndex / TOTAL_QUESTIONS) * 100;
  const isLast = currentIndex === questions.length - 1;

  const handleOptionSelect = useCallback(async (idx: number) => {
    if (selectedOption !== null || !currentQuestion) return;

    setSelectedOption(idx);
    const newAnswers = { ...answers, [currentQuestion.id]: idx };
    setAnswers(newAnswers);

    // Submit this answer to the API
    setSubmitting(true);
    try {
      await fetch('/api/graph/update-from-mcq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: currentQuestion.id,
          question_text: currentQuestion.text,
          answer_index: idx,
          answer_text: currentQuestion.options[idx],
          layers: currentQuestion.layers,
        }),
      });
    } catch {
      // proceed anyway
    } finally {
      setSubmitting(false);
    }

    // After 600ms, advance
    setTimeout(() => {
      setSelectedOption(null);
      if (isLast) {
        setCompleted(true);
      } else {
        setCurrentIndex((i) => i + 1);
      }
    }, 600);
  }, [selectedOption, currentQuestion, answers, isLast]);

  if (status === 'loading') return null;

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">

      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 30%, rgba(45,155,155,0.06) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Progress bar */}
      {!completed && (
        <div className="fixed top-0 left-0 right-0 z-50">
          <div className="h-0.5 bg-surface-elevated">
            <motion.div
              className="h-full bg-primary-teal"
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
          <div className="flex items-center justify-between px-6 pt-4 pb-2">
            <button
              onClick={() => router.push('/dashboard')}
              className="text-text-muted hover:text-text-secondary transition-colors text-sm"
              aria-label="Back to dashboard"
            >
              ← Back
            </button>
            {!loading && questions.length > 0 && (
              <div className="flex items-center gap-1.5">
                {Array.from({ length: TOTAL_QUESTIONS }, (_, i) => (
                  <div
                    key={i}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      i < currentIndex
                        ? 'bg-primary-teal w-4'
                        : i === currentIndex
                        ? 'bg-primary-teal/60 w-3'
                        : 'bg-surface-elevated w-2'
                    }`}
                  />
                ))}
              </div>
            )}
            {!loading && questions.length > 0 && (
              <span className="text-xs text-text-muted">
                {currentIndex + 1} / {Math.min(questions.length, TOTAL_QUESTIONS)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-24 pb-16 relative z-10">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center"
            >
              <div className="w-8 h-8 rounded-full border border-primary-teal/30 border-t-primary-teal animate-spin mx-auto mb-4" />
              <p className="text-text-muted text-sm">Preparing your questions...</p>
            </motion.div>
          ) : completed ? (
            <CompletionScreen onBack={() => router.push('/dashboard')} />
          ) : questions.length === 0 ? (
            <EmptyState onBack={() => router.push('/dashboard')} />
          ) : currentQuestion ? (
            <QuestionCard
              key={currentQuestion.id}
              question={currentQuestion}
              selectedOption={selectedOption}
              onSelect={handleOptionSelect}
              submitting={submitting}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Question Card ────────────────────────────────────────────────────────────

interface QuestionCardProps {
  question: DiscoveryQuestion;
  selectedOption: number | null;
  onSelect: (idx: number) => void;
  submitting: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function QuestionCard({ question, selectedOption, onSelect, submitting: _submitting }: QuestionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -40, scale: 0.97 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-2xl"
    >
      {/* Question card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05 }}
        className="rounded-3xl p-8 md:p-10 mb-6 text-center"
        style={{
          background: '#1A3535',
          border: '1px solid rgba(45,155,155,0.12)',
        }}
      >
        <h2 className="font-serif text-2xl md:text-4xl font-medium text-text-primary leading-snug text-balance">
          {question.text}
        </h2>
      </motion.div>

      {/* Options */}
      <div className="space-y-3">
        {question.options.map((option, idx) => {
          const isSelected = selectedOption === idx;
          const isDimmed = selectedOption !== null && !isSelected;

          return (
            <motion.button
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12 + idx * 0.07 }}
              onClick={() => onSelect(idx)}
              disabled={selectedOption !== null}
              className={`w-full text-left px-6 py-4 rounded-2xl border text-sm md:text-base leading-relaxed transition-all duration-300 disabled:cursor-not-allowed ${
                isSelected
                  ? 'border-primary-teal text-text-primary'
                  : isDimmed
                  ? 'border-primary-teal/6 text-text-muted opacity-35'
                  : 'border-primary-teal/12 text-text-secondary hover:border-primary-teal/30 hover:text-text-primary'
              }`}
              style={{
                background: isSelected
                  ? 'rgba(45,155,155,0.1)'
                  : isDimmed
                  ? 'rgba(26,53,53,0.3)'
                  : '#122828',
              }}
            >
              <span className="flex items-start gap-4">
                <motion.span
                  className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center text-xs font-medium mt-0.5 transition-all duration-300 ${
                    isSelected
                      ? 'border-primary-teal bg-primary-teal text-background'
                      : 'border-text-muted/25 text-text-muted'
                  }`}
                  animate={isSelected ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {String.fromCharCode(65 + idx)}
                </motion.span>
                <span className="flex-1">{option}</span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── Completion Screen ────────────────────────────────────────────────────────

interface CompletionScreenProps {
  onBack: () => void;
}

function CompletionScreen({ onBack }: CompletionScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="text-center max-w-lg"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-8 mx-auto w-20 h-20 rounded-full flex items-center justify-center"
        style={{ background: 'rgba(45,155,155,0.1)', border: '1px solid rgba(45,155,155,0.2)' }}
      >
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="12" stroke="#2D9B9B" strokeWidth="1.5" />
          <path d="M10 16.5 L14 20.5 L22 12" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>

      <h2 className="font-serif text-3xl md:text-4xl font-medium text-text-primary mb-4 leading-snug">
        That&apos;s enough for today.
      </h2>
      <p className="text-text-secondary text-base leading-relaxed mb-10 max-w-sm mx-auto">
        Each answer you gave has become part of your living map. The picture is becoming clearer.
      </p>

      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 transition-all duration-200 group"
      >
        Back to Home
        <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
      </button>
    </motion.div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

interface EmptyStateProps {
  onBack: () => void;
}

function EmptyState({ onBack }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center max-w-md"
    >
      <p className="text-text-muted text-sm mb-6">No questions available right now. Try again later.</p>
      <button
        onClick={onBack}
        className="text-sm text-primary-teal hover:text-primary-teal/80 transition-colors"
      >
        ← Back to dashboard
      </button>
    </motion.div>
  );
}
