'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { QUESTIONS } from '@/constants/questions';
import { BuildingMentalModel } from '@/components/onboarding/building-mental-model';
import type { DiscoveryQuestion } from '@/types';

// First 10 onboarding questions
const ONBOARDING_QUESTIONS: DiscoveryQuestion[] = QUESTIONS.filter(
  (q) => q.isOnboarding
).slice(0, 10);

// ─── Intro Screens ──────────────────────────────────────────────────────────

interface IntroScreen {
  title: string;
  body: string;
  svg: React.ReactNode;
}

const INTRO_SCREENS: IntroScreen[] = [
  {
    title: 'Welcome to Tomorokoshi.',
    body: 'This is a space that learns you. Not what you think about yourself — what you reveal about yourself.',
    svg: (
      <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <circle cx="60" cy="60" r="50" stroke="rgba(45,155,155,0.15)" strokeWidth="1" />
        <circle cx="60" cy="60" r="35" stroke="rgba(45,155,155,0.12)" strokeWidth="1" />
        <circle cx="60" cy="60" r="6" fill="#2D9B9B" opacity="0.8" />
        <circle cx="60" cy="60" r="12" fill="#2D9B9B" opacity="0.08" />
        <g opacity="0.5">
          <circle cx="30" cy="40" r="4" fill="#7BAE9F" />
          <circle cx="90" cy="40" r="3" fill="#7BAE9F" />
          <circle cx="25" cy="75" r="3" fill="#7BAE9F" />
          <circle cx="95" cy="72" r="4" fill="#7BAE9F" />
          <circle cx="60" cy="20" r="3" fill="#7BAE9F" />
          <circle cx="60" cy="98" r="3" fill="#7BAE9F" />
        </g>
        <g opacity="0.2" stroke="#2D9B9B" strokeWidth="0.75">
          <line x1="60" y1="60" x2="30" y2="40" />
          <line x1="60" y1="60" x2="90" y2="40" />
          <line x1="60" y1="60" x2="25" y2="75" />
          <line x1="60" y1="60" x2="95" y2="72" />
          <line x1="60" y1="60" x2="60" y2="20" />
          <line x1="60" y1="60" x2="60" y2="98" />
        </g>
      </svg>
    ),
  },
  {
    title: 'Every word you write here...',
    body: '...becomes part of a living map of who you are. Your patterns, your tensions, your hidden architecture.',
    svg: (
      <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        {/* Pen */}
        <path
          d="M35 85 L75 30 L90 45 L50 90 Z"
          stroke="#2D9B9B"
          strokeWidth="1.5"
          fill="rgba(45,155,155,0.06)"
        />
        <path d="M75 30 L90 45" stroke="#2D9B9B" strokeWidth="1.5" />
        <path d="M35 85 L30 90" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" />
        {/* Light rays */}
        <g opacity="0.3">
          <line x1="82" y1="37" x2="95" y2="25" stroke="#C9A96E" strokeWidth="1" strokeLinecap="round" />
          <line x1="87" y1="42" x2="100" y2="38" stroke="#C9A96E" strokeWidth="1" strokeLinecap="round" />
          <line x1="78" y1="32" x2="88" y2="18" stroke="#C9A96E" strokeWidth="1" strokeLinecap="round" />
        </g>
        {/* Lines of text */}
        <g opacity="0.2" stroke="#9BB5B5" strokeWidth="1">
          <line x1="25" y1="70" x2="55" y2="70" />
          <line x1="25" y1="76" x2="48" y2="76" />
          <line x1="25" y1="82" x2="52" y2="82" />
        </g>
      </svg>
    ),
  },
  {
    title: 'And when you\'re ready...',
    body: '...you\'ll be able to speak with the part of you that already knows.',
    svg: (
      <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        {/* Mirror */}
        <rect x="30" y="20" width="60" height="75" rx="30" stroke="#2D9B9B" strokeWidth="1.5" fill="rgba(45,155,155,0.04)" />
        {/* Reflection line */}
        <line x1="60" y1="20" x2="60" y2="95" stroke="rgba(45,155,155,0.2)" strokeWidth="1" strokeDasharray="3,3" />
        {/* Mirror figure */}
        <circle cx="45" cy="48" r="7" stroke="#7BAE9F" strokeWidth="1" fill="rgba(123,174,159,0.08)" />
        <path d="M38 72 Q45 60 52 72" stroke="#7BAE9F" strokeWidth="1" fill="none" />
        {/* Reflection figure (slightly different) */}
        <circle cx="75" cy="48" r="7" stroke="#2D9B9B" strokeWidth="1" fill="rgba(45,155,155,0.08)" />
        <path d="M68 72 Q75 60 82 72" stroke="#2D9B9B" strokeWidth="1" fill="none" />
        {/* Glow */}
        <circle cx="60" cy="57" r="28" fill="rgba(45,155,155,0.04)" />
      </svg>
    ),
  },
];

// ─── Main Onboarding Page ────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const { update: updateSession } = useSession();
  // Step 0-2: intro screens, step 3-12: questions
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiProgress, setApiProgress] = useState(0);

  
  const isIntro = step < 3;
  const questionIndex = step - 3;
  const currentQuestion = isIntro ? null : ONBOARDING_QUESTIONS[questionIndex];
  const isLastQuestion = questionIndex === ONBOARDING_QUESTIONS.length - 1;

  const progressPercent = isIntro ? 0 : ((questionIndex) / ONBOARDING_QUESTIONS.length) * 100;

  const advance = useCallback(() => {
    setSelectedOption(null);
    setStep((s) => s + 1);
  }, []);

  function handleOptionSelect(idx: number) {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));

    setTimeout(() => {
      if (isLastQuestion) {
        handleFinish({ ...answers, [currentQuestion.id]: idx });
      } else {
        advance();
      }
    }, 600);
  }

  async function handleFinish(finalAnswers: Record<string, number>) {
    setSubmitting(true);
    setApiProgress(5);

    try {
      const payload = ONBOARDING_QUESTIONS.map((q) => ({
        question_id: q.id,
        question_text: q.text,
        answer_index: finalAnswers[q.id] ?? 0,
        answer_text: q.options[finalAnswers[q.id] ?? 0],
        layers: q.layers,
      }));

      // Step 1: Initialize graph (the heavy work)
      setApiProgress(15);
      const graphRes = fetch('/api/graph/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload }),
      });

      // Simulate graph-building phases
      setTimeout(() => setApiProgress(35), 800);
      setTimeout(() => setApiProgress(55), 1800);
      setTimeout(() => setApiProgress(70), 3000);

      await graphRes;
      setApiProgress(78);

      // Step 2: Mark onboarding complete
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboarding_completed: true }),
      });

      setApiProgress(95);

      // Brief pause to let the loading screen reach ~100% visually
      await new Promise((r) => setTimeout(r, 800));
      setApiProgress(100);
      await new Promise((r) => setTimeout(r, 400));

      // *** Critical: patch the JWT token so middleware sees onboardingCompleted=true ***
      // Without this, the stale JWT causes middleware to redirect back to /onboarding
      await updateSession({ onboardingCompleted: true });

      router.push('/dashboard');
    } catch {
      // Even on error, patch session so we don't loop back
      await updateSession({ onboardingCompleted: true }).catch(() => null);
      router.push('/dashboard');
    }
  }

  return (
    <>
      {/* Full-screen loading overlay when building mental model */}
      <AnimatePresence>
        {submitting && <BuildingMentalModel apiProgress={apiProgress} />}
      </AnimatePresence>

    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">

      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(45,155,155,0.06) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Progress bar — only during questions */}
      {!isIntro && (
        <div className="relative z-10 w-full h-px bg-surface-elevated">
          <motion.div
            className="h-full bg-primary-teal"
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
          <div className="absolute top-3 right-4 text-xs text-text-muted">
            {questionIndex + 1} of {ONBOARDING_QUESTIONS.length}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 relative z-10">
        <AnimatePresence mode="wait">
          {isIntro ? (
            <IntroScreen
              key={`intro-${step}`}
              screen={INTRO_SCREENS[step]}
              onContinue={advance}
              isLast={step === 2}
            />
          ) : currentQuestion ? (
            <QuestionScreen
              key={`question-${questionIndex}`}
              question={currentQuestion}
              selectedOption={selectedOption}
              onSelect={handleOptionSelect}
              submitting={submitting}
            />
          ) : null}
        </AnimatePresence>
      </div>

      {/* Step dots */}
      {isIntro && (
        <div className="relative z-10 flex justify-center gap-2 pb-12">
          {INTRO_SCREENS.map((_, i) => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                i === step ? 'bg-primary-teal w-5' : 'bg-text-muted/30'
              }`}
            />
          ))}
        </div>
      )}
    </div>
    </>
  );
}

// ─── Intro Screen Component ──────────────────────────────────────────────────

interface IntroScreenProps {
  screen: IntroScreen;
  onContinue: () => void;
  isLast: boolean;
}

function IntroScreen({ screen, onContinue, isLast }: IntroScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center text-center max-w-lg"
    >
      {/* SVG illustration */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10"
      >
        {screen.svg}
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.18, ease: 'easeOut' }}
        className="font-serif text-3xl md:text-4xl font-medium text-text-primary mb-5 leading-snug"
      >
        {screen.title}
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.28, ease: 'easeOut' }}
        className="text-text-secondary text-base md:text-lg leading-relaxed mb-12 max-w-sm"
      >
        {screen.body}
      </motion.p>

      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4, ease: 'easeOut' }}
        onClick={onContinue}
        className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 transition-all duration-300 group"
      >
        {isLast ? 'Begin the questions' : 'Continue'}
        <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
      </motion.button>
    </motion.div>
  );
}

// ─── Question Screen Component ───────────────────────────────────────────────

interface QuestionScreenProps {
  question: DiscoveryQuestion;
  selectedOption: number | null;
  onSelect: (idx: number) => void;
  submitting: boolean;
}

function QuestionScreen({ question, selectedOption, onSelect, submitting }: QuestionScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -32 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-2xl"
    >
      {/* Question */}
      <motion.h2
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05 }}
        className="font-serif text-2xl md:text-4xl font-medium text-text-primary text-center mb-10 leading-snug text-balance px-2"
      >
        {question.text}
      </motion.h2>

      {/* Options */}
      <div className="space-y-3">
        {question.options.map((option, idx) => {
          const isSelected = selectedOption === idx;
          const isDimmed = selectedOption !== null && !isSelected;

          return (
            <motion.button
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + idx * 0.07 }}
              onClick={() => onSelect(idx)}
              disabled={selectedOption !== null || submitting}
              className={`w-full text-left px-6 py-4 rounded-2xl border text-sm md:text-base font-sans leading-relaxed transition-all duration-300 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-primary-teal/12 border-primary-teal text-text-primary'
                  : isDimmed
                  ? 'bg-surface-elevated/20 border-primary-teal/6 text-text-muted opacity-40'
                  : 'bg-surface-elevated border-primary-teal/12 text-text-secondary hover:border-primary-teal/30 hover:bg-primary-teal/6 hover:text-text-primary'
              }`}
            >
              <span className="flex items-start gap-4">
                <span className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center text-xs font-medium mt-0.5 transition-all duration-300 ${
                  isSelected ? 'border-primary-teal bg-primary-teal text-background' : 'border-text-muted/30 text-text-muted'
                }`}>
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1">{option}</span>
              </span>
            </motion.button>
          );
        })}
      </div>

    </motion.div>
  );
}
