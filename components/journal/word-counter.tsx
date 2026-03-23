"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface WordCounterProps {
  wordCount: number;
  minWords?: number;
  onSubmit: () => void;
  loading?: boolean;
  className?: string;
}

export function WordCounter({
  wordCount,
  minWords = 20,
  onSubmit,
  loading = false,
  className,
}: WordCounterProps) {
  const hasEnough = wordCount >= minWords;
  const progress = Math.min(wordCount / minWords, 1);
  const remaining = minWords - wordCount;

  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      {/* Left: word count + progress */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <span
          className={cn(
            "text-sm tabular-nums transition-colors duration-300",
            hasEnough ? "text-primary-teal" : "text-text-muted"
          )}
        >
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>

        {!hasEnough && (
          <>
            <div
              className="flex-1 max-w-[100px] h-0.5 rounded-full overflow-hidden"
              style={{ background: "rgba(45,155,155,0.12)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: "rgba(45,155,155,0.5)" }}
                animate={{ width: `${progress * 100}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            </div>
            <span className="text-xs text-text-muted whitespace-nowrap">
              {remaining} more to save
            </span>
          </>
        )}
      </div>

      {/* Right: submit button — always visible, disabled until threshold */}
      <motion.button
        onClick={onSubmit}
        disabled={!hasEnough || loading}
        animate={{
          opacity: hasEnough ? 1 : 0.35,
          scale: hasEnough ? 1 : 0.97,
        }}
        whileTap={hasEnough ? { scale: 0.95 } : {}}
        transition={{ duration: 0.25 }}
        className={cn(
          "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium",
          "transition-colors duration-200 outline-none",
          "focus-visible:ring-2 focus-visible:ring-primary-teal focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          hasEnough
            ? "bg-primary-teal text-background hover:bg-primary-teal/90 cursor-pointer"
            : "bg-primary-teal/20 text-text-muted cursor-not-allowed pointer-events-none"
        )}
        aria-label="Save reflection"
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-3.5 w-3.5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Saving…
          </>
        ) : (
          <>
            Save Reflection
            <span aria-hidden="true">→</span>
          </>
        )}
      </motion.button>
    </div>
  );
}
