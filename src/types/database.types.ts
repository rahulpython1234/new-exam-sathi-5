/**
 * Manually authored stub — replace with generated types once Supabase project is set up:
 *   npx supabase gen types typescript --project-id <your-project-id> > src/types/database.types.ts
 *
 * These types mirror the schema defined in database/schema.sql
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          target_exam_id: string | null
          daily_goal_minutes: number
          trial_started_at: string | null
          subscription_status: 'trial' | 'active' | 'expired'
          subscription_expires_at: string | null
          xp: number
          current_level: number
          rank_tier: 'novice' | 'adept' | 'warrior' | 'master'
          current_streak: number
          longest_streak: number
          last_cleared_date: string | null
          share_progress: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          target_exam_id?: string | null
          daily_goal_minutes?: number
          trial_started_at?: string | null
          subscription_status?: 'trial' | 'active' | 'expired'
          subscription_expires_at?: string | null
          xp?: number
          current_level?: number
          rank_tier?: 'novice' | 'adept' | 'warrior' | 'master'
          current_streak?: number
          longest_streak?: number
          last_cleared_date?: string | null
          share_progress?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      exams: {
        Row: {
          id: string
          name: string
          category: 'UPSC' | 'SSC' | 'NEET' | 'STATE' | 'OTHER'
          stage: 'prelims' | 'mains' | 'single' | 'interview'
          notification_date: string | null
          application_start: string | null
          application_end: string | null
          admit_card_date: string | null
          exam_date: string | null
          result_date: string | null
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['exams']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['exams']['Insert']>
      }
      subjects: {
        Row: {
          id: string
          exam_id: string
          name: string
          weightage: number
          display_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['subjects']['Insert']>
      }
      topics: {
        Row: {
          id: string
          subject_id: string
          name: string
          est_minutes: number
          display_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['topics']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['topics']['Insert']>
      }
      plans: {
        Row: {
          id: string
          user_id: string
          exam_id: string
          start_date: string
          target_date: string
          total_nodes: number
          status: 'active' | 'completed' | 'archived'
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['plans']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['plans']['Insert']>
      }
      plan_items: {
        Row: {
          id: string
          plan_id: string
          topic_id: string
          scheduled_date: string
          status: 'pending' | 'done' | 'skipped'
          completed_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['plan_items']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['plan_items']['Insert']>
      }
      study_logs: {
        Row: {
          id: string
          user_id: string
          subject_id: string | null
          topic_id: string | null
          minutes: number
          log_date: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['study_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['study_logs']['Insert']>
      }
      daily_results: {
        Row: {
          id: string
          user_id: string
          result_date: string
          total_minutes: number
          cleared: boolean
          perfect: boolean
          node_earned: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['daily_results']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['daily_results']['Insert']>
      }
      mock_tests: {
        Row: {
          id: string
          user_id: string
          exam_id: string | null
          title: string
          total_marks: number
          scored_marks: number
          test_date: string
          notes: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['mock_tests']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['mock_tests']['Insert']>
      }
      journal: {
        Row: {
          id: string
          user_id: string
          entry_date: string
          body: string
          mood: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['journal']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['journal']['Insert']>
      }
      badges: {
        Row: {
          id: string
          slug: string
          name: string
          description: string
          icon: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['badges']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['badges']['Insert']>
      }
      user_badges: {
        Row: {
          id: string
          user_id: string
          badge_id: string
          earned_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_badges']['Row'], 'id' | 'earned_at'>
        Update: never
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Convenience row-type aliases
export type Profile      = Database['public']['Tables']['profiles']['Row']
export type Exam         = Database['public']['Tables']['exams']['Row']
export type Subject      = Database['public']['Tables']['subjects']['Row']
export type Topic        = Database['public']['Tables']['topics']['Row']
export type Plan         = Database['public']['Tables']['plans']['Row']
export type PlanItem     = Database['public']['Tables']['plan_items']['Row']
export type StudyLog     = Database['public']['Tables']['study_logs']['Row']
export type DailyResult  = Database['public']['Tables']['daily_results']['Row']
export type MockTest     = Database['public']['Tables']['mock_tests']['Row']
export type JournalEntry = Database['public']['Tables']['journal']['Row']
export type Badge        = Database['public']['Tables']['badges']['Row']
export type UserBadge    = Database['public']['Tables']['user_badges']['Row']
