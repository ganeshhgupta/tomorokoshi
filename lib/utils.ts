import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { NodeLayer } from '@/types';

// ─── Class Name Utility ────────────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ─── Date Formatting ───────────────────────────────────────────────────────────

export function formatDate(
  dateString: string,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }
): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return formatDate(dateString, { month: 'long', day: 'numeric' });
}

// ─── Time Greeting ─────────────────────────────────────────────────────────────

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Layer Color Mapping ───────────────────────────────────────────────────────

const LAYER_COLORS: Record<NodeLayer, string> = {
  core_self: '#C9A96E',
  emotional_architecture: '#9B6B8A',
  cognitive_engine: '#7BAE9F',
  relational_world: '#C4956A',
  biographical_memory: '#8A7BAE',
  surface_preferences: '#2D9B9B',
};

export function getLayerColor(layer: NodeLayer): string {
  return LAYER_COLORS[layer] ?? '#5C8080';
}

const LAYER_LABELS: Record<NodeLayer, string> = {
  core_self: 'Core Self',
  emotional_architecture: 'Emotional Architecture',
  cognitive_engine: 'Cognitive Engine',
  relational_world: 'Relational World',
  biographical_memory: 'Biographical Memory',
  surface_preferences: 'Surface Preferences',
};

export function getLayerLabel(layer: NodeLayer): string {
  return LAYER_LABELS[layer] ?? layer;
}

// ─── Word Count ────────────────────────────────────────────────────────────────

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter((w) => w.length > 0).length;
}

// ─── Clamp ────────────────────────────────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// ─── Truncate ─────────────────────────────────────────────────────────────────

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '…';
}

// ─── Sleep (for background tasks) ─────────────────────────────────────────────

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Generate a readable short ID ─────────────────────────────────────────────

export function shortId(): string {
  return Math.random().toString(36).slice(2, 10);
}
