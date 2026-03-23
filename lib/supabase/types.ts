import type { MindGraph } from '@/types';

// ─── Database type definitions for Supabase ───────────────────────────────────

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          mind_graph: MindGraph | null;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
          streak_days: number;
          total_entries: number;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          mind_graph?: MindGraph | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
          streak_days?: number;
          total_entries?: number;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string | null;
          mind_graph?: MindGraph | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
          streak_days?: number;
          total_entries?: number;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          content: string;
          mood_tags: string[];
          created_at: string;
          word_count: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          content: string;
          mood_tags?: string[];
          created_at?: string;
          word_count?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          content?: string;
          mood_tags?: string[];
          created_at?: string;
          word_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'journal_entries_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      mcq_answers: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          question_text: string;
          answer_index: number;
          answer_text: string;
          layers: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          question_id: string;
          question_text: string;
          answer_index: number;
          answer_text: string;
          layers: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          question_id?: string;
          question_text?: string;
          answer_index?: number;
          answer_text?: string;
          layers?: string[];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'mcq_answers_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      twin_messages: {
        Row: {
          id: string;
          user_id: string;
          role: 'user' | 'assistant';
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: 'user' | 'assistant';
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: 'user' | 'assistant';
          content?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'twin_messages_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      shown_questions: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          shown_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          question_id: string;
          shown_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          question_id?: string;
          shown_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shown_questions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
