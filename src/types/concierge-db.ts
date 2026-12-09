/**
 * concierge-db — TypeScript shape of the `concierge` Postgres schema.
 *
 * Hand-written against supabase/migrations/0001_concierge_init.sql (the
 * migration is applied manually via the Dashboard, so there was no live
 * schema to introspect at authoring time). After the migration is applied
 * it can be regenerated and diffed:
 *
 *   npx supabase gen types typescript --project-id <ref> --schema concierge
 *
 * Columns arriving in later migrations are added here alongside those
 * migrations: 0002 tour-context, 0003 escape-hatch, 0004 rate-limit action,
 * 0005 briefs.brief_revision (Session 9), 0006 anonymized_at (Session 10),
 * 0007 conversations.routed_brand/routing_reason + briefs.delivered_brand
 * (Session 13 — portfolio triage routing).
 * NOTE: 0005 must be applied in the Dashboard before any briefs row is written
 * with brief_revision (i.e. before live S9 Phase 3) — see the build brief.
 * Likewise 0007 must be applied before the v4.2 prompt + routing wiring ship.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface ConciergeDatabase {
  concierge: {
    Tables: {
      sessions: {
        Row: {
          id: string;
          cookie_id: string;
          created_at: string;
          last_active_at: string;
          ip_hash: string | null;
          user_agent_hash: string | null;
          locale: string;
          email: string | null;
          email_verified: boolean | null;
          anonymized_at: string | null; // migration 0006 (Session 10)
        };
        Insert: {
          id?: string;
          cookie_id: string;
          created_at?: string;
          last_active_at?: string;
          ip_hash?: string | null;
          user_agent_hash?: string | null;
          locale?: string;
          email?: string | null;
          email_verified?: boolean | null;
          anonymized_at?: string | null;
        };
        Update: {
          id?: string;
          cookie_id?: string;
          created_at?: string;
          last_active_at?: string;
          ip_hash?: string | null;
          user_agent_hash?: string | null;
          locale?: string;
          email?: string | null;
          email_verified?: boolean | null;
          anonymized_at?: string | null;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          session_id: string | null;
          started_at: string;
          last_message_at: string;
          prompt_version: string;
          tour_slug: string | null;
          tour_title: string | null;
          brief_completed: boolean | null;
          brief_completed_at: string | null;
          brief_payload: Json | null;
          reviewed: boolean | null;
          reviewer_rating: number | null;
          reviewer_notes: string | null;
          archived: boolean | null;
          flagged: boolean | null;
          flag_reason: string | null;
          escape_hatch_used: boolean | null;
          escape_hatch_action: string | null;
          escape_hatch_at: string | null;
          routed_brand: string; // migration 0007 (Session 13) — NOT NULL, default 'travel2egypt'
          routing_reason: string | null; // migration 0007 (Session 13)
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          started_at?: string;
          last_message_at?: string;
          prompt_version?: string;
          tour_slug?: string | null;
          tour_title?: string | null;
          brief_completed?: boolean | null;
          brief_completed_at?: string | null;
          brief_payload?: Json | null;
          reviewed?: boolean | null;
          reviewer_rating?: number | null;
          reviewer_notes?: string | null;
          archived?: boolean | null;
          flagged?: boolean | null;
          flag_reason?: string | null;
          escape_hatch_used?: boolean | null;
          escape_hatch_action?: string | null;
          escape_hatch_at?: string | null;
          routed_brand?: string; // migration 0007 (Session 13)
          routing_reason?: string | null; // migration 0007 (Session 13)
        };
        Update: {
          id?: string;
          session_id?: string | null;
          started_at?: string;
          last_message_at?: string;
          prompt_version?: string;
          tour_slug?: string | null;
          tour_title?: string | null;
          brief_completed?: boolean | null;
          brief_completed_at?: string | null;
          brief_payload?: Json | null;
          reviewed?: boolean | null;
          reviewer_rating?: number | null;
          reviewer_notes?: string | null;
          archived?: boolean | null;
          flagged?: boolean | null;
          flag_reason?: string | null;
          escape_hatch_used?: boolean | null;
          escape_hatch_action?: string | null;
          escape_hatch_at?: string | null;
          routed_brand?: string; // migration 0007 (Session 13)
          routing_reason?: string | null; // migration 0007 (Session 13)
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_session_id_fkey';
            columns: ['session_id'];
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          created_at: string;
          response_time_ms: number | null;
          token_count_input: number | null;
          token_count_output: number | null;
          /** cache_read_input_tokens per real turn (0008); null = pre-0008 or canned wrap. */
          token_count_cache_read: number | null;
          model_version: string | null;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          created_at?: string;
          response_time_ms?: number | null;
          token_count_input?: number | null;
          token_count_output?: number | null;
          token_count_cache_read?: number | null;
          model_version?: string | null;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          role?: 'user' | 'assistant' | 'system';
          content?: string;
          created_at?: string;
          response_time_ms?: number | null;
          token_count_input?: number | null;
          token_count_output?: number | null;
          token_count_cache_read?: number | null;
          model_version?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
        ];
      };
      briefs: {
        Row: {
          id: string;
          conversation_id: string;
          created_at: string;
          payload: Json;
          autoura_webhook_status: 'pending' | 'sent' | 'failed' | 'retried' | null;
          autoura_webhook_response: Json | null;
          autoura_attempts: number | null;
          email_fallback_sent: boolean | null;
          brief_revision: number | null; // migration 0005 (Session 9)
          delivered_brand: string | null; // migration 0007 (Session 13)
        };
        Insert: {
          id?: string;
          conversation_id: string;
          created_at?: string;
          payload: Json;
          autoura_webhook_status?: 'pending' | 'sent' | 'failed' | 'retried' | null;
          autoura_webhook_response?: Json | null;
          autoura_attempts?: number | null;
          email_fallback_sent?: boolean | null;
          brief_revision?: number | null;
          delivered_brand?: string | null; // migration 0007 (Session 13)
        };
        Update: {
          id?: string;
          conversation_id?: string;
          created_at?: string;
          payload?: Json;
          autoura_webhook_status?: 'pending' | 'sent' | 'failed' | 'retried' | null;
          autoura_webhook_response?: Json | null;
          autoura_attempts?: number | null;
          email_fallback_sent?: boolean | null;
          brief_revision?: number | null;
          delivered_brand?: string | null; // migration 0007 (Session 13)
        };
        Relationships: [
          {
            foreignKeyName: 'briefs_conversation_id_fkey';
            columns: ['conversation_id'];
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
        ];
      };
      rate_limits: {
        Row: {
          id: string;
          cookie_id: string;
          action: string;
          ip_hash: string | null;
          window_start: string;
          message_count: number | null;
          blocked_until: string | null;
        };
        Insert: {
          id?: string;
          cookie_id: string;
          action?: string;
          ip_hash?: string | null;
          window_start?: string;
          message_count?: number | null;
          blocked_until?: string | null;
        };
        Update: {
          id?: string;
          cookie_id?: string;
          action?: string;
          ip_hash?: string | null;
          window_start?: string;
          message_count?: number | null;
          blocked_until?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          reference: string;
          created_at: string;
          kind: string;
          source: string;
          locale: string;
          email: string;
          whatsapp: string | null;
          travel_month: string | null;
          start_date: string | null;
          end_date: string | null;
          days_band: string | null;
          adults: number;
          children: number;
          child_ages: string | null;
          budget_band: string | null;
          notes: string | null;
          tour_slug: string | null;
          tour_title: string | null;
          page_path: string | null;
          utm: Record<string, string>;
          ip_hash: string | null;
          emailed: boolean;
          /** 0010: journey key, raw style answer (string | string[]), test flag. */
          journey: string | null;
          style_answer: string | string[] | null;
          is_test: boolean;
          /** 0011: attribution (old rows NULL); utm_* are generated from utm. */
          form_location: string | null;
          interest: string | null;
          landing_page: string | null;
          referrer_domain: string | null;
          utm_source: string | null;
          utm_medium: string | null;
          utm_campaign: string | null;
          utm_term: string | null;
          utm_content: string | null;
          status: string;
        };
        Insert: {
          id?: string;
          reference: string;
          created_at?: string;
          kind?: string;
          source: string;
          locale?: string;
          email: string;
          whatsapp?: string | null;
          travel_month?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          days_band?: string | null;
          adults?: number;
          children?: number;
          child_ages?: string | null;
          budget_band?: string | null;
          notes?: string | null;
          tour_slug?: string | null;
          tour_title?: string | null;
          page_path?: string | null;
          utm?: Record<string, string>;
          ip_hash?: string | null;
          emailed?: boolean;
          journey?: string | null;
          style_answer?: string | string[] | null;
          is_test?: boolean;
          form_location?: string | null;
          interest?: string | null;
          landing_page?: string | null;
          referrer_domain?: string | null;
          status?: string;
        };
        Update: Partial<{
          emailed: boolean;
          status: string;
        }>;
        Relationships: [];
      };
      eval_scores: {
        Row: {
          id: string;
          conversation_id: string;
          /** Cairo calendar day the sample covered (date, YYYY-MM-DD). */
          sampled_on: string;
          judge_model: string;
          pacing: number;
          grounding: number;
          tone: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sampled_on: string;
          judge_model: string;
          pacing: number;
          grounding: number;
          tone: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sampled_on?: string;
          judge_model?: string;
          pacing?: number;
          grounding?: number;
          tone?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'eval_scores_conversation_id_fkey';
            columns: ['conversation_id'];
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
        ];
      };
      pageviews_daily: {
        Row: { day: string; path: string; locale: string; referrer_domain: string; device: string; views: number };
        Insert: { day: string; path: string; locale?: string; referrer_domain?: string; device?: string; views?: number };
        Update: Partial<{ views: number }>;
        Relationships: [];
      };
      site_changes: {
        Row: { id: number; day: string; description: string; created_at: string };
        Insert: { day: string; description: string };
        Update: Partial<{ day: string; description: string }>;
        Relationships: [];
      };
      /** 0015: each tour's public price per language, a row when it changes. */
      tour_prices: {
        Row: { id: number; slug_en: string; locale: string; per_adult: Array<number | null>; since: string; created_at: string };
        Insert: { slug_en: string; locale: string; per_adult: Array<number | null>; since: string };
        Update: Partial<{ per_adult: Array<number | null>; since: string }>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    /** 0011: cookieless page counts + report functions. */
    Functions: {
      pv_increment: {
        Args: { p_day: string; p_path: string; p_locale: string; p_referrer: string; p_device: string };
        Returns: undefined;
      };
      pv_by_path: { Args: { p_from: string; p_to: string; p_locale?: string | null }; Returns: Array<{ path: string; views: number }> };
      pv_by_day: { Args: { p_from: string; p_to: string; p_locale?: string | null }; Returns: Array<{ day: string; views: number }> };
      pv_by_referrer: { Args: { p_from: string; p_to: string; p_locale?: string | null }; Returns: Array<{ referrer_domain: string; views: number }> };
      pv_by_device: { Args: { p_from: string; p_to: string; p_locale?: string | null }; Returns: Array<{ device: string; views: number }> };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type SessionRow = ConciergeDatabase['concierge']['Tables']['sessions']['Row'];
export type ConversationRow = ConciergeDatabase['concierge']['Tables']['conversations']['Row'];
export type MessageRow = ConciergeDatabase['concierge']['Tables']['messages']['Row'];
export type BriefRow = ConciergeDatabase['concierge']['Tables']['briefs']['Row'];
export type RateLimitRow = ConciergeDatabase['concierge']['Tables']['rate_limits']['Row'];
