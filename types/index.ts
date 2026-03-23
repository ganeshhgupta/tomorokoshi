// ─── Layer Enum ────────────────────────────────────────────────────────────────

export type NodeLayer =
  | 'core_self'
  | 'emotional_architecture'
  | 'cognitive_engine'
  | 'relational_world'
  | 'biographical_memory'
  | 'surface_preferences';

// ─── Edge Relationship Enum ────────────────────────────────────────────────────

export type EdgeRelationship =
  | 'reinforces'
  | 'contradicts'
  | 'is_defense_against'
  | 'was_caused_by'
  | 'compensates_for'
  | 'is_in_tension_with'
  | 'enables'
  | 'suppresses';

// ─── Graph Node ────────────────────────────────────────────────────────────────

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  layer: NodeLayer;
  /** Confidence score from 0 (uncertain) to 1 (highly confident) */
  confidence: number;
  /** Rigidity score from 0 (flexible) to 1 (deeply entrenched) */
  rigidity: number;
  /** Supporting evidence snippets (journal excerpts, MCQ signals, etc.) */
  evidence: string[];
  created_at: string;
  updated_at: string;
  activation_count: number;
}

// ─── Graph Edge ────────────────────────────────────────────────────────────────

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: EdgeRelationship;
  /** Strength of the relationship from 0 to 1 */
  weight: number;
  created_at: string;
}

// ─── Graph Meta ────────────────────────────────────────────────────────────────

export interface GraphMeta {
  version: number;
  last_updated: string;
  total_entries_processed: number;
  total_mcqs_processed: number;
  dominant_layer: NodeLayer | null;
  overall_confidence: number;
}

// ─── Mind Graph (full graph) ───────────────────────────────────────────────────

export interface MindGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  meta: GraphMeta;
}

// ─── Graph Diff ────────────────────────────────────────────────────────────────

export interface NodeDiff {
  id: string;
  /** If the node doesn't exist yet it should be created */
  action: 'create' | 'update' | 'delete';
  label?: string;
  type?: string;
  layer?: NodeLayer;
  confidence_delta?: number;
  rigidity_delta?: number;
  new_evidence?: string[];
  activation_count_delta?: number;
}

export interface EdgeDiff {
  id: string;
  action: 'create' | 'update' | 'delete';
  source?: string;
  target?: string;
  relationship?: EdgeRelationship;
  weight_delta?: number;
}

export interface GraphDiff {
  node_diffs: NodeDiff[];
  edge_diffs: EdgeDiff[];
  source: 'mcq' | 'journal' | 'initialization';
  generated_at: string;
}

// ─── Journal Entry ─────────────────────────────────────────────────────────────

export interface JournalEntry {
  id: string;
  user_id: string;
  content: string;
  mood_tags: string[];
  created_at: string;
  word_count: number;
  processed?: boolean;
}

// ─── MCQ Answer ────────────────────────────────────────────────────────────────

export interface MCQAnswer {
  id: string;
  user_id: string;
  question_id: string;
  question_text: string;
  answer_index: number;
  answer_text: string;
  layers: string[];
  created_at: string;
}

// ─── User Profile ──────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string;
  display_name: string | null;
  mind_graph: MindGraph | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
  streak_days: number;
  total_entries: number;
}

// ─── Discovery Question ────────────────────────────────────────────────────────

export interface DiscoveryQuestion {
  id: string;
  text: string;
  options: [string, string, string, string];
  layers: string[];
  isOnboarding?: boolean;
}

// ─── Twin Message ──────────────────────────────────────────────────────────────

export type TwinMessageRole = 'user' | 'assistant';

export interface TwinMessage {
  id: string;
  user_id: string;
  role: TwinMessageRole;
  content: string;
  created_at: string;
}

// ─── Psychological Signal (from journal analysis) ──────────────────────────────

export interface PsychologicalSignal {
  layer: NodeLayer;
  type: string;
  label: string;
  intensity: number;
  evidence_excerpt: string;
}

// ─── Shown Question ───────────────────────────────────────────────────────────

export interface ShownQuestion {
  id: string;
  user_id: string;
  question_id: string;
  shown_at: string;
}
