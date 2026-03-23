'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, BookOpen } from 'lucide-react';
import type { GraphNode } from '@/types';
import { getLayerColor, getLayerLabel, formatRelativeDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface NodeDetailProps {
  node: GraphNode | null;
  onClose: () => void;
  /** 'sheet' = mobile bottom sheet, 'panel' = desktop side panel */
  mode?: 'sheet' | 'panel';
}

export function NodeDetail({ node, onClose, mode = 'sheet' }: NodeDetailProps) {
  const isSheet = mode === 'sheet';

  return (
    <AnimatePresence>
      {node && (
        <>
          {/* Backdrop (sheet only) */}
          {isSheet && (
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm md:hidden"
              onClick={onClose}
            />
          )}

          <motion.div
            key="detail"
            initial={isSheet ? { y: '100%' } : { opacity: 0, x: 20 }}
            animate={isSheet ? { y: 0 } : { opacity: 1, x: 0 }}
            exit={isSheet ? { y: '100%' } : { opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className={cn(
              isSheet
                ? 'fixed bottom-0 left-0 right-0 z-50 md:hidden rounded-t-3xl'
                : 'relative rounded-2xl',
              'bg-surface-elevated border border-primary-teal/15',
              'p-6',
              isSheet && 'pb-[env(safe-area-inset-bottom,24px)]'
            )}
          >
            {/* Handle bar (sheet) */}
            {isSheet && (
              <div className="w-10 h-1 rounded-full bg-text-muted/40 mx-auto mb-5" />
            )}

            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex-1 min-w-0">
                {/* Layer badge */}
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mb-3"
                  style={{
                    backgroundColor: `${getLayerColor(node.layer)}18`,
                    border: `1px solid ${getLayerColor(node.layer)}35`,
                    color: getLayerColor(node.layer),
                  }}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: getLayerColor(node.layer) }}
                  />
                  {getLayerLabel(node.layer)}
                </div>

                {/* Node label */}
                <h3 className="font-serif text-2xl font-medium text-text-primary leading-tight">
                  {node.label}
                </h3>
              </div>

              <button
                onClick={onClose}
                className="flex-shrink-0 p-2 rounded-xl hover:bg-surface-elevated transition-colors text-text-muted hover:text-text-secondary"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Confidence visualization */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
                  Signal Strength
                </span>
                <span className="text-xs text-text-secondary">
                  {confidenceLabel(node.confidence)}
                </span>
              </div>
              <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: getLayerColor(node.layer),
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${node.confidence * 100}%` }}
                  transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>

            {/* Rigidity */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
                  Rigidity
                </span>
                <span className="text-xs text-text-secondary">
                  {rigidityLabel(node.rigidity)}
                </span>
              </div>
              <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-text-muted/40"
                  initial={{ width: 0 }}
                  animate={{ width: `${node.rigidity * 100}%` }}
                  transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <BookOpen size={14} className="text-text-muted flex-shrink-0" />
                <span>
                  {node.evidence.length} evidence piece
                  {node.evidence.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Clock size={14} className="text-text-muted flex-shrink-0" />
                <span>{formatRelativeDate(node.updated_at)}</span>
              </div>
            </div>

            {/* Evidence excerpts */}
            {node.evidence.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
                  From your entries
                </span>
                <div className="space-y-2 max-h-36 overflow-y-auto scroll-fade-bottom">
                  {node.evidence.slice(-3).map((ev, i) => (
                    <div
                      key={i}
                      className="text-sm text-text-secondary italic px-3 py-2 rounded-lg bg-surface border border-primary-teal/8 leading-relaxed"
                    >
                      &ldquo;{ev}&rdquo;
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function confidenceLabel(c: number): string {
  if (c >= 0.8) return 'Very strong';
  if (c >= 0.6) return 'Strong';
  if (c >= 0.4) return 'Moderate';
  if (c >= 0.2) return 'Tentative';
  return 'Emerging';
}

function rigidityLabel(r: number): string {
  if (r >= 0.8) return 'Deeply fixed';
  if (r >= 0.6) return 'Entrenched';
  if (r >= 0.4) return 'Moderately rigid';
  if (r >= 0.2) return 'Somewhat flexible';
  return 'Fluid';
}
