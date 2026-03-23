'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface StreamingResponseProps {
  text: string;
  isStreaming: boolean;
  className?: string;
}

interface WordSpan {
  word: string;
  id: number;
}

export function StreamingResponse({
  text,
  isStreaming,
  className,
}: StreamingResponseProps) {
  const [displayedWords, setDisplayedWords] = useState<WordSpan[]>([]);
  const prevTextRef = useRef('');
  const wordIdRef = useRef(0);

  useEffect(() => {
    const prevText = prevTextRef.current;
    if (text === prevText) return;

    // Find the new text appended since last render
    const newText = text.slice(prevText.length);
    prevTextRef.current = text;

    if (!newText) return;

    // Split new chunk into words (preserving spaces/newlines as separate tokens)
    const tokens = newText.split(/(\s+)/);

    const newWords: WordSpan[] = tokens.map((token) => ({
      word: token,
      id: wordIdRef.current++,
    }));

    setDisplayedWords((prev) => [...prev, ...newWords]);
  }, [text]);

  // When text is reset (new conversation turn), clear words
  useEffect(() => {
    if (text === '') {
      setDisplayedWords([]);
      prevTextRef.current = '';
    }
  }, [text]);

  return (
    <div
      className={cn(
        'text-sm md:text-base text-text-secondary leading-relaxed font-serif',
        className
      )}
    >
      <AnimatePresence initial={false}>
        {displayedWords.map((item) => (
          <motion.span
            key={item.id}
            initial={{ opacity: 0, filter: 'blur(4px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{
              duration: 0.25,
              ease: 'easeOut',
            }}
            style={{
              whiteSpace: 'pre-wrap',
              display: 'inline',
            }}
          >
            {item.word}
          </motion.span>
        ))}
      </AnimatePresence>

      {/* Blinking cursor when streaming */}
      <AnimatePresence>
        {isStreaming && (
          <motion.span
            key="cursor"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
            className="inline-block w-0.5 h-5 bg-primary-teal rounded-sm ml-0.5 align-middle"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Static version (for rendering already-complete twin messages) ─────────────

interface StaticTwinResponseProps {
  text: string;
  className?: string;
  highlighted?: boolean;
}

export function StaticTwinResponse({
  text,
  className,
}: StaticTwinResponseProps) {
  const paragraphs = text.split(/\n\n+/).filter((p) => p.trim());

  return (
    <div className={cn('text-sm md:text-base text-text-secondary leading-relaxed font-serif', className)}>
      {paragraphs.map((paragraph, i) => (
        <p key={i} className={cn(i > 0 && 'mt-3')}>
          {paragraph.trim()}
        </p>
      ))}
    </div>
  );
}
