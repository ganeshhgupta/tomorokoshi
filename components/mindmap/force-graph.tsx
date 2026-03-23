'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import type { GraphNode, GraphEdge, MindGraph } from '@/types';
import { getLayerColor } from '@/lib/utils';

interface ForceGraphProps {
  graph: MindGraph;
  onNodeClick: (node: GraphNode) => void;
  compact?: boolean;
  className?: string;
}

interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  confidence: number;
  layer: GraphNode['layer'];
  originalNode: GraphNode;
}

interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  id: string;
  relationship: GraphEdge['relationship'];
  weight: number;
}

export function ForceGraph({
  graph,
  onNodeClick,
  compact = false,
  className = '',
}: ForceGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const simulationRef = useRef<d3.Simulation<D3Node, D3Link> | null>(null);

  const handleNodeClick = useCallback(
    (node: GraphNode) => {
      onNodeClick(node);
    },
    [onNodeClick]
  );

  useEffect(() => {
    if (!containerRef.current || graph.nodes.length === 0) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || (compact ? 260 : 480);

    // Clear previous SVG
    d3.select(container).select('svg').remove();

    // Create SVG
    const svg = d3
      .select(container)
      .append('svg')
      .attr('width', '100%')
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .style('background', 'transparent');

    svgRef.current = svg.node();

    // Defs for glow filter
    const defs = svg.append('defs');
    const filter = defs
      .append('filter')
      .attr('id', 'node-glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    filter
      .append('feGaussianBlur')
      .attr('stdDeviation', compact ? 3 : 5)
      .attr('result', 'coloredBlur');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Prepare data
    const nodes: D3Node[] = graph.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      confidence: n.confidence,
      layer: n.layer,
      originalNode: n,
    }));

    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    const links: D3Link[] = graph.edges
      .filter((e) => nodeById.has(e.source) && nodeById.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        relationship: e.relationship,
        weight: e.weight,
      }));

    // Simulation
    const simulation = d3
      .forceSimulation<D3Node, D3Link>(nodes)
      .force(
        'link',
        d3
          .forceLink<D3Node, D3Link>(links)
          .id((d) => d.id)
          .distance(compact ? 70 : 120)
          .strength(0.3)
      )
      .force('charge', d3.forceManyBody().strength(compact ? -120 : -200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide<D3Node>((d) => nodeRadius(d, compact) + 8))
      .alphaDecay(0.03);

    simulationRef.current = simulation;

    // Main group with zoom
    const g = svg.append('g');

    if (!compact) {
      const zoom = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.3, 3])
        .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
          g.attr('transform', event.transform.toString());
        });
      svg.call(zoom);
    }

    // Edges
    const edgeGroup = g.append('g').attr('class', 'edges');
    const link = edgeGroup
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('class', 'edge-line')
      .attr('stroke', (d) => edgeColor(d.relationship))
      .attr('stroke-width', (d) => Math.max(0.5, d.weight * 2.5))
      .attr('stroke-opacity', 0.3)
      .attr('stroke-dasharray', (d) =>
        d.relationship === 'contradicts' || d.relationship === 'is_in_tension_with'
          ? '4,3'
          : 'none'
      );

    // Nodes group
    const nodeGroup = g.append('g').attr('class', 'nodes');
    const node = nodeGroup
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('class', 'node-group')
      .style('cursor', 'pointer')
      .on('click', (_event: MouseEvent, d: D3Node) => {
        handleNodeClick(d.originalNode);
      });

    // Glow circle (outer)
    node
      .append('circle')
      .attr('r', (d) => nodeRadius(d, compact) * 1.5)
      .attr('fill', (d) => getLayerColor(d.layer))
      .attr('opacity', 0.08);

    // Main node circle
    node
      .append('circle')
      .attr('r', (d) => nodeRadius(d, compact))
      .attr('fill', (d) => getLayerColor(d.layer))
      .attr('fill-opacity', 0.85)
      .attr('filter', 'url(#node-glow)')
      .attr('stroke', (d) => getLayerColor(d.layer))
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.6);

    // Breathing animation on nodes
    node
      .selectAll('circle:last-of-type')
      .style('animation', (_d: unknown, i: number) => `breathe ${4 + (i % 3)}s ease-in-out infinite`)
      .style('transform-origin', 'center');

    // Labels (full graph only, or on hover for compact)
    if (!compact) {
      node
        .append('text')
        .attr('class', 'node-label')
        .attr('dy', (d) => nodeRadius(d, compact) + 12)
        .attr('text-anchor', 'middle')
        .attr('fill', '#9BB5B5')
        .attr('font-size', 10)
        .attr('pointer-events', 'none')
        .text((d) => truncateLabel(d.label, 20));
    } else {
      // Compact: show label only on hover (via title tooltip)
      node.append('title').text((d) => d.label);
    }

    // Drag behavior
    const drag = d3
      .drag<SVGGElement, D3Node>()
      .on('start', (event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    node.call(drag as any);

    // Tick function
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as D3Node).x ?? 0)
        .attr('y1', (d) => (d.source as D3Node).y ?? 0)
        .attr('x2', (d) => (d.target as D3Node).x ?? 0)
        .attr('y2', (d) => (d.target as D3Node).y ?? 0);

      node.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [graph, compact, handleNodeClick]);

  return (
    <div
      ref={containerRef}
      className={`graph-container w-full h-full ${className}`}
      style={{ minHeight: compact ? 260 : 420 }}
    />
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function nodeRadius(node: D3Node, compact: boolean): number {
  const base = compact ? 6 : 10;
  const confidenceBoost = node.confidence * (compact ? 8 : 14);
  return base + confidenceBoost;
}

function edgeColor(relationship: GraphEdge['relationship']): string {
  const colors: Record<GraphEdge['relationship'], string> = {
    reinforces: '#7BAE9F',
    contradicts: '#C9A96E',
    is_defense_against: '#9B6B8A',
    was_caused_by: '#8A7BAE',
    compensates_for: '#C4956A',
    is_in_tension_with: '#C9A96E',
    enables: '#2D9B9B',
    suppresses: '#9B6B8A',
  };
  return colors[relationship] ?? '#5C8080';
}

function truncateLabel(label: string, maxLen: number): string {
  if (label.length <= maxLen) return label;
  return label.slice(0, maxLen - 1) + '…';
}
