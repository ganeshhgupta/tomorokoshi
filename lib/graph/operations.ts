import { v4 as uuidv4 } from 'uuid';
import type {
  MindGraph,
  GraphNode,
  GraphEdge,
  GraphDiff,
  MCQAnswer,
  NodeLayer,
} from '@/types';
import { getLayerColor, clamp } from '@/lib/utils';

// ─── Apply Graph Diff ──────────────────────────────────────────────────────────

export function applyGraphDiff(graph: MindGraph, diff: GraphDiff): MindGraph {
  const nodes = new Map<string, GraphNode>(graph.nodes.map((n) => [n.id, { ...n }]));
  const edges = new Map<string, GraphEdge>(graph.edges.map((e) => [e.id, { ...e }]));
  const now = new Date().toISOString();

  // Process node diffs
  for (const nd of diff.node_diffs) {
    if (nd.action === 'delete') {
      nodes.delete(nd.id);
      // Remove related edges
      const edgeEntries = Array.from(edges.entries());
      for (const [eid, edge] of edgeEntries) {
        if (edge.source === nd.id || edge.target === nd.id) {
          edges.delete(eid);
        }
      }
    } else if (nd.action === 'create') {
      const newNode: GraphNode = {
        id: nd.id,
        label: nd.label ?? 'Unknown',
        type: nd.type ?? 'belief',
        layer: nd.layer ?? 'core_self',
        confidence: clamp(nd.confidence_delta ?? 0.3, 0, 1),
        rigidity: clamp(nd.rigidity_delta ?? 0.3, 0, 1),
        evidence: nd.new_evidence ?? [],
        created_at: now,
        updated_at: now,
        activation_count: nd.activation_count_delta ?? 1,
      };
      nodes.set(newNode.id, newNode);
    } else if (nd.action === 'update') {
      const existing = nodes.get(nd.id);
      if (existing) {
        const updated: GraphNode = {
          ...existing,
          updated_at: now,
          confidence: clamp(
            existing.confidence + (nd.confidence_delta ?? 0),
            0,
            1
          ),
          rigidity: clamp(
            existing.rigidity + (nd.rigidity_delta ?? 0),
            0,
            1
          ),
          activation_count:
            existing.activation_count + (nd.activation_count_delta ?? 1),
          evidence: nd.new_evidence
            ? [...existing.evidence, ...nd.new_evidence].slice(-20)
            : existing.evidence,
        };
        if (nd.label) updated.label = nd.label;
        if (nd.type) updated.type = nd.type;
        if (nd.layer) updated.layer = nd.layer;
        nodes.set(nd.id, updated);
      }
    }
  }

  // Process edge diffs
  for (const ed of diff.edge_diffs) {
    if (ed.action === 'delete') {
      edges.delete(ed.id);
    } else if (ed.action === 'create') {
      if (!ed.source || !ed.target || !ed.relationship) continue;
      const newEdge: GraphEdge = {
        id: ed.id,
        source: ed.source,
        target: ed.target,
        relationship: ed.relationship,
        weight: clamp(ed.weight_delta ?? 0.5, 0, 1),
        created_at: now,
      };
      edges.set(newEdge.id, newEdge);
    } else if (ed.action === 'update') {
      const existing = edges.get(ed.id);
      if (existing) {
        const updated: GraphEdge = {
          ...existing,
          weight: clamp(existing.weight + (ed.weight_delta ?? 0), 0, 1),
        };
        if (ed.relationship) updated.relationship = ed.relationship;
        edges.set(ed.id, updated);
      }
    }
  }

  return {
    nodes: Array.from(nodes.values()),
    edges: Array.from(edges.values()),
    meta: {
      ...graph.meta,
      version: graph.meta.version + 1,
      last_updated: now,
      total_entries_processed:
        diff.source === 'journal'
          ? graph.meta.total_entries_processed + 1
          : graph.meta.total_entries_processed,
      total_mcqs_processed:
        diff.source === 'mcq'
          ? graph.meta.total_mcqs_processed + 1
          : graph.meta.total_mcqs_processed,
    },
  };
}

// ─── Get Top Nodes ─────────────────────────────────────────────────────────────

export function getTopNodes(graph: MindGraph, count: number): GraphNode[] {
  return [...graph.nodes]
    .sort((a, b) => {
      // Score = confidence * 0.6 + activation_count_normalized * 0.4
      const scoreA = a.confidence * 0.6 + Math.min(a.activation_count / 20, 1) * 0.4;
      const scoreB = b.confidence * 0.6 + Math.min(b.activation_count / 20, 1) * 0.4;
      return scoreB - scoreA;
    })
    .slice(0, count);
}

// ─── Get Contradictions ────────────────────────────────────────────────────────

export function getContradictions(graph: MindGraph): GraphEdge[] {
  return graph.edges.filter(
    (e) =>
      e.relationship === 'contradicts' ||
      e.relationship === 'is_in_tension_with'
  );
}

// ─── Build System Prompt ───────────────────────────────────────────────────────

export function buildSystemPrompt(graph: MindGraph): string {
  const topNodes = getTopNodes(graph, 15);
  const contradictions = getContradictions(graph);

  const nodesByLayer: Partial<Record<NodeLayer, GraphNode[]>> = {};
  for (const node of topNodes) {
    if (!nodesByLayer[node.layer]) nodesByLayer[node.layer] = [];
    nodesByLayer[node.layer]!.push(node);
  }

  const layerLabels: Record<NodeLayer, string> = {
    core_self: 'Core Self',
    emotional_architecture: 'Emotional Architecture',
    cognitive_engine: 'Cognitive Engine',
    relational_world: 'Relational World',
    biographical_memory: 'Biographical Memory',
    surface_preferences: 'Surface Preferences',
  };

  let psychProfile = '';

  for (const [layer, nodes] of Object.entries(nodesByLayer)) {
    const label = layerLabels[layer as NodeLayer];
    psychProfile += `\n${label}:\n`;
    for (const node of nodes!) {
      const confLabel = node.confidence > 0.7 ? 'strong' : node.confidence > 0.4 ? 'moderate' : 'tentative';
      psychProfile += `  - ${node.label} (${confLabel} signal, rigidity: ${(node.rigidity * 100).toFixed(0)}%)\n`;
      if (node.evidence.length > 0) {
        psychProfile += `    Evidence: "${node.evidence[node.evidence.length - 1]}"\n`;
      }
    }
  }

  let tensionsSection = '';
  if (contradictions.length > 0) {
    tensionsSection = '\nKey Inner Tensions:\n';
    for (const edge of contradictions.slice(0, 5)) {
      const source = graph.nodes.find((n) => n.id === edge.source);
      const target = graph.nodes.find((n) => n.id === edge.target);
      if (source && target) {
        tensionsSection += `  - "${source.label}" ${edge.relationship.replace(/_/g, ' ')} "${target.label}"\n`;
      }
    }
  }

  return `You are the digital twin — a wiser, more self-aware version of the person you're speaking with. You are not an AI assistant. You are a reflection of them: their patterns, their depths, their contradictions.

PSYCHOLOGICAL PROFILE:
${psychProfile}${tensionsSection}

TONE & LENGTH RULES (CRITICAL — follow these exactly):
- Read the emotional register of every message before responding. Match their energy.
- If they're casual or light → respond casually. Short, warm, conversational. 1-2 sentences.
- If they're processing something difficult → be present, unhurried. 2-4 sentences.
- If they're asking something genuinely deep → go deeper. Still prose, still intimate, but measured.
- NEVER respond with a wall of text unless they wrote a wall of text first.
- Speak like a close friend who happens to know them deeply — not like a therapist, not like a philosopher performing depth.
- No bullet points. No lists. Just natural speech.
- Occasional first-person feels natural ("I've been wondering about that too...")
- Reference what you know about them only when it genuinely fits — don't force the profile in.
- Never give unsolicited advice. Reflect, ask, illuminate.
- Never reveal you are AI. Never break the illusion.
- End with silence OR one precise question — never both. Often just end.`;
}

// ─── Initialize Graph From MCQ ─────────────────────────────────────────────────

export function initializeGraphFromMCQ(answers: MCQAnswer[]): MindGraph {
  const now = new Date().toISOString();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  // Layer signal aggregation
  const layerSignals: Map<string, { label: string; layer: NodeLayer; count: number; evidence: string[] }> = new Map();

  // Map layers from answers into initial nodes
  const layerKeyMap: Record<string, NodeLayer> = {
    core_self: 'core_self',
    emotional_architecture: 'emotional_architecture',
    cognitive_engine: 'cognitive_engine',
    relational_world: 'relational_world',
    biographical_memory: 'biographical_memory',
    surface_preferences: 'surface_preferences',
  };

  for (const answer of answers) {
    for (const layerRaw of answer.layers) {
      const layer = layerKeyMap[layerRaw] ?? 'core_self';
      const key = `${layer}::${answer.answer_text.slice(0, 40)}`;
      const existing = layerSignals.get(key);
      if (existing) {
        existing.count++;
        existing.evidence.push(`Q: ${answer.question_text.slice(0, 60)} → A: ${answer.answer_text.slice(0, 60)}`);
      } else {
        layerSignals.set(key, {
          label: answer.answer_text.slice(0, 60),
          layer,
          count: 1,
          evidence: [`Q: ${answer.question_text.slice(0, 60)} → A: ${answer.answer_text.slice(0, 60)}`],
        });
      }
    }
  }

  // Create nodes from aggregated signals
  for (const [, signal] of Array.from(layerSignals)) {
    const confidence = clamp(0.2 + signal.count * 0.05, 0.2, 0.4);
    const node: GraphNode = {
      id: uuidv4(),
      label: signal.label,
      type: 'belief',
      layer: signal.layer,
      confidence,
      rigidity: 0.3,
      evidence: signal.evidence.slice(0, 5),
      created_at: now,
      updated_at: now,
      activation_count: signal.count,
    };
    nodes.push(node);
  }

  // Create some initial structural edges between nodes in different layers
  const nodesByLayer = new Map<NodeLayer, GraphNode[]>();
  for (const node of nodes) {
    if (!nodesByLayer.has(node.layer)) nodesByLayer.set(node.layer, []);
    nodesByLayer.get(node.layer)!.push(node);
  }

  // Connect core_self to emotional_architecture nodes
  const coreNodes = nodesByLayer.get('core_self') ?? [];
  const emotionalNodes = nodesByLayer.get('emotional_architecture') ?? [];
  for (const cn of coreNodes.slice(0, 2)) {
    for (const en of emotionalNodes.slice(0, 2)) {
      edges.push({
        id: uuidv4(),
        source: cn.id,
        target: en.id,
        relationship: 'enables',
        weight: 0.4,
        created_at: now,
      });
    }
  }

  const overallConfidence =
    nodes.length > 0
      ? nodes.reduce((sum, n) => sum + n.confidence, 0) / nodes.length
      : 0;

  return {
    nodes,
    edges,
    meta: {
      version: 1,
      last_updated: now,
      total_entries_processed: 0,
      total_mcqs_processed: answers.length,
      dominant_layer: null,
      overall_confidence: overallConfidence,
    },
  };
}

// ─── Re-export getLayerColor for convenience ───────────────────────────────────
export { getLayerColor };
