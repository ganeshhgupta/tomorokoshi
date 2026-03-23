'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings } from 'lucide-react';
import { ForceGraph } from '@/components/mindmap/force-graph';
import { NodeDetail } from '@/components/mindmap/node-detail';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Sidebar } from '@/components/layout/sidebar';
import { useGraph } from '@/hooks/use-graph';
import { getLayerColor, getLayerLabel } from '@/lib/utils';
import type { GraphNode, MindGraph, NodeLayer } from '@/types';

type TabType = 'graph' | 'insights';

const LAYER_ORDER: NodeLayer[] = [
  'core_self',
  'emotional_architecture',
  'cognitive_engine',
  'relational_world',
  'biographical_memory',
  'surface_preferences',
];

export default function MindMapPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { graph, loading, error } = useGraph();
  const [tab, setTab] = useState<TabType>('graph');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  useEffect(() => {
    function checkMobile() {
      setIsMobile(window.innerWidth < 768);
    }
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node);
  }, []);

  const handleNodeClose = useCallback(() => {
    setSelectedNode(null);
  }, []);

  if (status === 'loading') return null;

  const displayName =
    (session?.user?.name as string | undefined) ?? undefined;
  const email = session?.user?.email ?? undefined;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <Sidebar
        displayName={displayName}
        email={email}
      />

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 pb-[72px] md:pb-0 relative">

        {/* Top bar */}
        <div
          className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-primary-teal/8 flex-shrink-0"
          style={{ background: 'rgba(13,31,31,0.95)', backdropFilter: 'blur(12px)', zIndex: 20 }}
        >
          {/* Logo (mobile only) */}
          <span className="font-serif text-lg font-medium text-text-primary md:hidden">
            Tomorokoshi
          </span>

          {/* Tabs — center */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1">
            <div className="relative flex bg-surface-elevated/50 rounded-xl p-1">
              <motion.div
                layoutId="mindmap-tab"
                className="absolute inset-y-1 rounded-lg bg-surface border border-primary-teal/15"
                style={{ width: 'calc(50% - 2px)' }}
                animate={{ left: tab === 'graph' ? '4px' : 'calc(50% - 2px)' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              />
              <button
                onClick={() => setTab('graph')}
                className={`relative z-10 px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                  tab === 'graph' ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                Graph
              </button>
              <button
                onClick={() => setTab('insights')}
                className={`relative z-10 px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                  tab === 'insights' ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                Key Insights
              </button>
            </div>
          </div>

          {/* Settings icon */}
          <button
            className="p-2 rounded-xl hover:bg-surface-elevated/50 transition-colors text-text-muted hover:text-text-secondary"
            aria-label="Settings"
          >
            <Settings size={18} />
          </button>
        </div>

        {/* Content area */}
        <div className="flex-1 relative">
          <AnimatePresence mode="wait">
            {tab === 'graph' ? (
              <motion.div
                key="graph"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0"
              >
                {loading ? (
                  <GraphLoadingSkeleton />
                ) : error ? (
                  <GraphErrorState error={error} />
                ) : graph && graph.nodes.length > 0 ? (
                  <ForceGraph
                    graph={graph}
                    onNodeClick={handleNodeClick}
                    compact={false}
                    className="w-full h-full"
                  />
                ) : (
                  <EmptyGraphState />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="insights"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 overflow-y-auto px-4 md:px-8 py-6"
              >
                {loading ? (
                  <InsightsLoadingSkeleton />
                ) : graph && graph.nodes.length > 0 ? (
                  <KeyInsightsView graph={graph} />
                ) : (
                  <EmptyGraphState />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Node detail — mobile: bottom sheet, desktop: side panel */}
        {isMobile ? (
          <NodeDetail
            node={selectedNode}
            onClose={handleNodeClose}
            mode="sheet"
          />
        ) : (
          <div className="hidden md:block absolute top-16 right-0 bottom-0 w-80 z-30 pointer-events-none">
            <div className="pointer-events-auto h-full p-4">
              <NodeDetail
                node={selectedNode}
                onClose={handleNodeClose}
                mode="panel"
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile bottom nav */}
      <BottomNav />
    </div>
  );
}

// ─── Key Insights View ───────────────────────────────────────────────────────

interface KeyInsightsViewProps {
  graph: MindGraph;
}

function KeyInsightsView({ graph }: KeyInsightsViewProps) {
  const nodesByLayer = LAYER_ORDER.reduce<Record<string, GraphNode[]>>(
    (acc, layer) => {
      acc[layer] = graph.nodes.filter((n) => n.layer === layer);
      return acc;
    },
    {}
  );

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-2xl md:text-3xl font-medium text-text-primary mb-1">
          Key Insights
        </h1>
        <p className="text-text-muted text-sm">
          {graph.nodes.length} nodes across {Object.values(nodesByLayer).filter((l) => l.length > 0).length} layers
        </p>
      </div>

      {LAYER_ORDER.map((layer) => {
        const nodes = nodesByLayer[layer];
        if (!nodes || nodes.length === 0) return null;
        const color = getLayerColor(layer);

        return (
          <motion.div
            key={layer}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl bg-surface border border-primary-teal/8 overflow-hidden"
          >
            {/* Layer header */}
            <div
              className="px-5 py-3 flex items-center gap-3"
              style={{ borderBottom: `1px solid ${color}18` }}
            >
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-sm font-medium" style={{ color }}>
                {getLayerLabel(layer)}
              </span>
              <span className="text-xs text-text-muted ml-auto">{nodes.length} nodes</span>
            </div>

            {/* Nodes */}
            <div className="p-4 space-y-3">
              {nodes
                .sort((a, b) => b.confidence - a.confidence)
                .map((node) => (
                  <div key={node.id} className="flex items-center gap-3">
                    <span className="text-sm text-text-secondary flex-1">{node.label}</span>
                    <div className="w-20 h-1 bg-surface-elevated rounded-full overflow-hidden flex-shrink-0">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${node.confidence * 100}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                      />
                    </div>
                    <span className="text-xs text-text-muted w-8 text-right flex-shrink-0">
                      {Math.round(node.confidence * 100)}%
                    </span>
                  </div>
                ))}
            </div>
          </motion.div>
        );
      })}

      {/* Meta */}
      <div className="text-center py-4">
        <p className="text-xs text-text-muted">
          Last updated{' '}
          {new Date(graph.meta.last_updated).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
          })}
          {' · '}
          {graph.meta.total_entries_processed} entries processed
        </p>
      </div>
    </div>
  );
}

// ─── Loading / Error / Empty States ─────────────────────────────────────────

function GraphLoadingSkeleton() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="text-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-12 h-12 rounded-full border border-primary-teal/25 mx-auto mb-4 flex items-center justify-center"
        >
          <div className="w-3 h-3 rounded-full bg-primary-teal/60" />
        </motion.div>
        <p className="text-text-muted text-sm">Loading your mind map...</p>
      </div>
    </div>
  );
}

function GraphErrorState({ error }: { error: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <p className="text-text-secondary text-sm mb-2">Unable to load graph</p>
        <p className="text-text-muted text-xs">{error}</p>
      </div>
    </div>
  );
}

function EmptyGraphState() {
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center"
          style={{ background: 'rgba(45,155,155,0.08)', border: '1px solid rgba(45,155,155,0.15)' }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="3" fill="#2D9B9B" opacity="0.6" />
            <circle cx="5" cy="7" r="2" fill="#2D9B9B" opacity="0.3" />
            <circle cx="19" cy="7" r="2" fill="#2D9B9B" opacity="0.3" />
            <circle cx="5" cy="17" r="2" fill="#2D9B9B" opacity="0.3" />
            <circle cx="19" cy="17" r="2" fill="#2D9B9B" opacity="0.3" />
          </svg>
        </div>
        <h3 className="font-serif text-xl font-medium text-text-primary mb-2">
          Your map is empty
        </h3>
        <p className="text-text-secondary text-sm leading-relaxed">
          Complete your onboarding or write a journal entry to begin building your mental model.
        </p>
      </div>
    </div>
  );
}

function InsightsLoadingSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-32 rounded-2xl" />
      ))}
    </div>
  );
}
