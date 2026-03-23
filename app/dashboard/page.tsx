'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AppLayout } from '@/components/layout/app-layout';
import { getTimeGreeting, formatDate, getLayerLabel, getLayerColor } from '@/lib/utils';
import type { UserProfile } from '@/types';

// ─── Skeleton Components ─────────────────────────────────────────────────────

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className ?? ''}`} />;
}

// ─── Insight item ─────────────────────────────────────────────────────────────

interface InsightItem {
  id: string;
  content: string;
  created_at: string;
}

// ─── Mini graph preview (static decorative) ──────────────────────────────────

function MiniGraphPreview({ nodeCount }: { nodeCount: number }) {
  return (
    <svg
      width="100%"
      height="100"
      viewBox="0 0 280 100"
      fill="none"
      aria-hidden="true"
      className="opacity-70"
    >
      {/* Edges */}
      <line x1="140" y1="50" x2="60" y2="25" stroke="rgba(45,155,155,0.2)" strokeWidth="1" />
      <line x1="140" y1="50" x2="220" y2="25" stroke="rgba(45,155,155,0.2)" strokeWidth="1" />
      <line x1="140" y1="50" x2="60" y2="75" stroke="rgba(45,155,155,0.2)" strokeWidth="1" />
      <line x1="140" y1="50" x2="220" y2="75" stroke="rgba(45,155,155,0.2)" strokeWidth="1" />
      <line x1="140" y1="50" x2="140" y2="15" stroke="rgba(123,174,159,0.2)" strokeWidth="1" />
      <line x1="60" y1="25" x2="60" y2="75" stroke="rgba(45,155,155,0.12)" strokeWidth="1" />
      {/* Nodes */}
      <circle cx="140" cy="50" r="8" fill="#2D9B9B" opacity="0.7" />
      <circle cx="140" cy="50" r="14" fill="#2D9B9B" opacity="0.06" />
      <circle cx="60" cy="25" r="5" fill="#C9A96E" opacity="0.6" />
      <circle cx="220" cy="25" r="5" fill="#7BAE9F" opacity="0.6" />
      <circle cx="60" cy="75" r="4" fill="#9B6B8A" opacity="0.6" />
      <circle cx="220" cy="75" r="5" fill="#8A7BAE" opacity="0.6" />
      <circle cx="140" cy="15" r="3" fill="#2D9B9B" opacity="0.5" />
      {nodeCount > 6 && (
        <>
          <line x1="220" y1="25" x2="255" y2="50" stroke="rgba(45,155,155,0.12)" strokeWidth="1" />
          <circle cx="255" cy="50" r="4" fill="#C4956A" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = (await res.json()) as { profile: UserProfile };
        setProfile(data.profile);
      } else if (res.status === 401) {
        router.push('/auth');
      }
    } catch {
      // fail silently
    } finally {
      setLoadingProfile(false);
    }
  }, [router]);

  const fetchInsights = useCallback(async () => {
    try {
      const res = await fetch('/api/insights');
      if (res.ok) {
        const data = (await res.json()) as InsightItem[] | { insights?: InsightItem[] };
        setInsights(Array.isArray(data) ? data.slice(0, 3) : (data.insights ?? []).slice(0, 3));
      }
    } catch {
      // fail silently
    } finally {
      setLoadingInsights(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      void fetchProfile();
      void fetchInsights();
    }
  }, [status, fetchProfile, fetchInsights]);

  if (status === 'loading' || status === 'unauthenticated') {
    return null;
  }

  const displayName =
    profile?.display_name ??
    (session?.user?.name as string | undefined) ??
    'you';

  const greeting = getTimeGreeting();
  const today = formatDate(new Date().toISOString(), { weekday: 'long', month: 'long', day: 'numeric' });
  const nodeCount = profile?.mind_graph?.nodes.length ?? 0;
  const edgeCount = profile?.mind_graph?.edges.length ?? 0;

  const rightPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="font-serif text-lg font-medium text-text-primary mb-1">The Mental Model</h3>
        <p className="text-xs text-text-muted mb-4">{nodeCount} nodes · {edgeCount} connections</p>
        {nodeCount > 0 ? (
          <MiniGraphPreview nodeCount={nodeCount} />
        ) : (
          <div className="h-24 rounded-xl bg-surface-elevated/40 border border-primary-teal/8 flex items-center justify-center">
            <p className="text-xs text-text-muted text-center px-4">
              Complete your onboarding to begin building your map.
            </p>
          </div>
        )}
        <Link
          href="/mindmap"
          className="inline-block mt-3 text-xs text-primary-teal hover:text-primary-teal/80 transition-colors"
        >
          Explore full graph →
        </Link>
      </div>

      <div className="border-t border-primary-teal/8 pt-6">
        <h3 className="font-serif text-lg font-medium text-text-primary mb-3">Quick entry</h3>
        <Link
          href="/journal"
          className="block w-full px-4 py-3 rounded-xl bg-surface-elevated/60 border border-primary-teal/10 text-sm text-text-muted italic hover:border-primary-teal/25 hover:text-text-secondary transition-all duration-200"
        >
          Begin here...
        </Link>
      </div>
    </div>
  );

  return (
    <AppLayout
      displayName={displayName}
      email={session?.user?.email ?? undefined}
      streakDays={profile?.streak_days ?? 0}
      rightPanel={rightPanel}
    >
      <div className="max-w-2xl xl:max-w-full space-y-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-text-primary">
            {greeting}, {displayName}.
          </h1>
          <p className="text-text-muted text-sm mt-1">{today}</p>
        </motion.div>

        {/* Journal CTA Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-2xl bg-surface border border-primary-teal/10 overflow-hidden group hover:border-primary-teal/22 transition-all duration-400"
          style={{ borderLeftWidth: '3px', borderLeftColor: '#C9A96E' }}
        >
          <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{ background: 'radial-gradient(ellipse 80% 60% at 0% 50%, rgba(201,169,110,0.05) 0%, transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 md:p-8">
            <p className="text-xs font-medium tracking-widest uppercase text-accent-gold/70 mb-3">
              Today&apos;s Space
            </p>
            <h2 className="font-serif text-2xl font-medium text-text-primary mb-2">
              A space to breathe.
            </h2>
            <p className="text-text-secondary text-sm leading-relaxed mb-6 max-w-md">
              Your thoughts are seeds. Take a moment to plant them in your journal today.
            </p>
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-teal text-background text-sm font-medium hover:bg-primary-teal/90 transition-all duration-200 group/btn"
            >
              Begin Entry
              <span className="transition-transform duration-200 group-hover/btn:translate-x-0.5">→</span>
            </Link>
          </div>
        </motion.div>

        {/* Mental Model preview (mobile/tablet, shown at MD) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="xl:hidden rounded-2xl bg-surface border border-primary-teal/10 p-6"
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl font-medium text-text-primary">The Mental Model</h2>
              {loadingProfile ? (
                <SkeletonBlock className="w-40 h-3 mt-2" />
              ) : (
                <p className="text-xs text-text-muted mt-1">
                  {nodeCount} nodes &middot; {edgeCount} connections formed
                </p>
              )}
            </div>
            <Link href="/mindmap" className="text-xs text-primary-teal hover:text-primary-teal/80 transition-colors">
              Explore →
            </Link>
          </div>

          {loadingProfile ? (
            <SkeletonBlock className="w-full h-24" />
          ) : nodeCount > 0 ? (
            <MiniGraphPreview nodeCount={nodeCount} />
          ) : (
            <div className="h-20 rounded-xl bg-surface-elevated/40 border border-primary-teal/8 flex items-center justify-center">
              <p className="text-xs text-text-muted text-center px-4">
                Your map grows as you write and reflect.
              </p>
            </div>
          )}
        </motion.div>

        {/* Top Nodes (layer badges) */}
        {!loadingProfile && nodeCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="flex flex-wrap gap-2"
          >
            {profile?.mind_graph?.nodes.slice(0, 5).map((node) => (
              <span
                key={node.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: `${getLayerColor(node.layer)}14`,
                  border: `1px solid ${getLayerColor(node.layer)}30`,
                  color: getLayerColor(node.layer),
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: getLayerColor(node.layer) }} />
                {node.label}
              </span>
            ))}
            {nodeCount > 5 && (
              <Link href="/mindmap" className="inline-flex items-center px-3 py-1 rounded-full text-xs text-text-muted border border-primary-teal/10 hover:border-primary-teal/25 transition-colors">
                +{nodeCount - 5} more
              </Link>
            )}
          </motion.div>
        )}

        {/* Today's Discoveries */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl border overflow-hidden"
          style={{
            background: 'rgba(201,169,110,0.04)',
            borderColor: 'rgba(201,169,110,0.18)',
          }}
        >
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-accent-gold/70 mb-1">
                  Daily Practice
                </p>
                <h2 className="font-serif text-xl font-medium text-text-primary">
                  Today&apos;s Discoveries
                </h2>
              </div>
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(201,169,110,0.12)', border: '1px solid rgba(201,169,110,0.2)' }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <circle cx="7" cy="7" r="5" stroke="#C9A96E" strokeWidth="1.2" />
                  <circle cx="7" cy="7" r="2" fill="#C9A96E" opacity="0.6" />
                </svg>
              </div>
            </div>

            <p className="text-text-secondary text-sm leading-relaxed mb-6">
              Ten questions drawn from the landscape of your mind. Each one reveals something the last one couldn&apos;t.
            </p>

            <Link
              href="/discover"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium group/btn transition-all duration-200"
              style={{
                background: 'rgba(201,169,110,0.12)',
                border: '1px solid rgba(201,169,110,0.25)',
                color: '#C9A96E',
              }}
            >
              Begin Discovery
              <span className="transition-transform duration-200 group-hover/btn:translate-x-0.5">→</span>
            </Link>
          </div>
        </motion.div>

        {/* Recent Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl bg-surface border border-primary-teal/10 p-6 md:p-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-xl font-medium text-text-primary">Recent Insights</h2>
            <Link href="/journal/history" className="text-xs text-text-muted hover:text-primary-teal transition-colors">
              View Archive →
            </Link>
          </div>

          {loadingInsights ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <SkeletonBlock className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" />
                  <SkeletonBlock className="flex-1 h-12" />
                </div>
              ))}
            </div>
          ) : insights.length > 0 ? (
            <div className="space-y-5">
              {insights.map((insight, i) => (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="flex items-start gap-4"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary-teal flex-shrink-0 mt-2.5" />
                  <p className="font-serif text-base italic text-text-secondary leading-relaxed">
                    &ldquo;{insight.content}&rdquo;
                  </p>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-text-muted text-sm italic">
                Your insights will appear here after your first journal entry.
              </p>
              <Link
                href="/journal"
                className="inline-block mt-4 text-xs text-primary-teal hover:text-primary-teal/80 transition-colors"
              >
                Write your first entry →
              </Link>
            </div>
          )}
        </motion.div>

        {/* Layer summary (if profile loaded) */}
        {!loadingProfile && profile?.mind_graph && nodeCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            className="rounded-2xl bg-surface border border-primary-teal/10 p-6"
          >
            <h2 className="font-serif text-xl font-medium text-text-primary mb-5">
              Your Architecture
            </h2>
            <div className="space-y-3">
              {(['core_self', 'emotional_architecture', 'cognitive_engine', 'relational_world'] as const).map((layer) => {
                const layerNodes = profile.mind_graph!.nodes.filter((n) => n.layer === layer);
                if (layerNodes.length === 0) return null;
                const avgConf = layerNodes.reduce((sum, n) => sum + n.confidence, 0) / layerNodes.length;
                return (
                  <div key={layer} className="flex items-center gap-4">
                    <div className="flex items-center gap-2 w-40 flex-shrink-0">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: getLayerColor(layer) }} />
                      <span className="text-xs text-text-muted truncate">{getLayerLabel(layer)}</span>
                    </div>
                    <div className="flex-1 h-1.5 bg-surface-elevated rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: getLayerColor(layer) }}
                        initial={{ width: 0 }}
                        animate={{ width: `${avgConf * 100}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
                      />
                    </div>
                    <span className="text-xs text-text-muted w-8 text-right flex-shrink-0">
                      {layerNodes.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
