'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AppLayout } from '@/components/layout/app-layout';
import { formatDate } from '@/lib/utils';
import type { JournalEntry } from '@/types';

function MoodTag({ tag }: { tag: string }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border border-primary-teal/15 text-text-muted bg-primary-teal/5">
      {tag}
    </span>
  );
}

function EntryCard({ entry, index }: { entry: JournalEntry; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const preview = entry.content.slice(0, 200).trim();
  const hasMore = entry.content.length > 200;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl bg-surface border border-primary-teal/10 p-6 hover:border-primary-teal/20 transition-colors duration-200"
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <p className="text-xs text-text-muted">
            {formatDate(entry.created_at, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
          {entry.word_count && (
            <p className="text-xs text-text-muted/60 mt-0.5">
              {entry.word_count} words
            </p>
          )}
        </div>
        <div
          className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${entry.processed ? 'bg-primary-teal' : 'bg-text-muted/30'}`}
          title={entry.processed ? 'Graph updated' : 'Pending graph update'}
        />
      </div>

      {/* Mood tags */}
      {entry.mood_tags && entry.mood_tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {entry.mood_tags.map((tag) => (
            <MoodTag key={tag} tag={tag} />
          ))}
        </div>
      )}

      {/* Content */}
      <p className="font-serif text-base text-text-secondary leading-relaxed">
        {expanded ? entry.content : preview}
        {!expanded && hasMore && '…'}
      </p>

      {hasMore && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-xs text-primary-teal hover:text-primary-teal/80 transition-colors"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </motion.div>
  );
}

export default function JournalHistoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetch('/api/journal')
      .then((r) => r.json())
      .then((data: { entries?: JournalEntry[] }) => {
        setEntries(data.entries ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status]);

  if (status === 'loading') return null;

  const displayName = (session?.user?.name as string | undefined) ?? 'you';
  const email = session?.user?.email ?? undefined;

  return (
    <AppLayout displayName={displayName} email={email}>
      <div className="max-w-2xl xl:max-w-full space-y-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="font-serif text-3xl font-medium text-text-primary">
              Your Reflections
            </h1>
            <p className="text-text-muted text-sm mt-1">
              {entries.length > 0 ? `${entries.length} entries` : 'No entries yet'}
            </p>
          </div>
          <Link
            href="/journal"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 transition-colors"
          >
            New Entry →
          </Link>
        </motion.div>

        {/* Entries */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl bg-surface border border-primary-teal/10 p-6 h-36 skeleton" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div
              className="w-14 h-14 rounded-full mb-6 flex items-center justify-center"
              style={{ background: 'rgba(45,155,155,0.06)', border: '1px solid rgba(45,155,155,0.12)' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 20h9" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 12.5-12.5z" stroke="#2D9B9B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="font-serif text-xl text-text-primary mb-2">Nothing yet.</p>
            <p className="text-sm text-text-muted mb-6 max-w-xs">
              Your reflections will live here. Each entry becomes part of your mind map.
            </p>
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 transition-colors"
            >
              Write your first entry →
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry, i) => (
              <EntryCard key={entry.id} entry={entry} index={i} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
