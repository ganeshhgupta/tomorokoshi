'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export const MOOD_TAGS = [
  'Reflective',
  'Heavy',
  'Hopeful',
  'Confused',
  'Grateful',
  'Restless',
  'Calm',
  'Anxious',
  'Curious',
  'Tender',
] as const;

export type MoodTag = (typeof MOOD_TAGS)[number];

interface MoodTagsProps {
  selected: string[];
  onChange: (tags: string[]) => void;
  className?: string;
}

const TAG_EMOJI: Record<string, string> = {
  Reflective: '🌊',
  Heavy: '🌧',
  Hopeful: '🌤',
  Confused: '🌀',
  Grateful: '✨',
  Restless: '🔥',
  Calm: '🌿',
  Anxious: '⚡',
  Curious: '🔭',
  Tender: '🌸',
};

export function MoodTags({ selected, onChange, className }: MoodTagsProps) {
  function toggle(tag: string) {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  }

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {MOOD_TAGS.map((tag) => {
        const isSelected = selected.includes(tag);
        return (
          <motion.button
            key={tag}
            onClick={() => toggle(tag)}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium',
              'border transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-teal focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              isSelected
                ? [
                    'bg-primary-teal text-background border-primary-teal',
                    'shadow-glow-teal/20',
                  ]
                : [
                    'bg-transparent text-text-secondary border-primary-teal/20',
                    'hover:border-primary-teal/40 hover:text-text-primary',
                  ]
            )}
            aria-pressed={isSelected}
          >
            <span role="img" aria-hidden="true" className="text-xs">
              {TAG_EMOJI[tag]}
            </span>
            {tag}
          </motion.button>
        );
      })}
    </div>
  );
}
