/**
 * Manually authored stub for Supabase types.
 * Replace with generated types once your project is set up:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.types.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type SubscriptionStatus = 'trial' | 'active' | 'expired'
type RankTier = 'novice' | 'adept' | 'warrior' | 'master'
type ExamCategory = 'UPSC' | 'SSC' | 'NEET' | 'STATE' | 'OTHER'
type ExamStage = 'prelims' | 'mains' | 'single' | 'interview'
type PlanStatus = 'active' | 'completed' | 'archived'
type ItemStatus = 'pending' | 'done' | 'skipped'

// ─── Per-table Insert/Update types (explicit — avoids circular references) ────

type ProfileInsert = {
  id: string
  full_name?: string | null
  target_exam_id?: string | null
  daily_goal_minutes?: number
  trial_started_at?: string | null
  subscription_status?: SubscriptionStatus
  subscription_expires_at?: string | null
  xp?: number
  current_level?: number
  rank_tier?: RankTier
  current_streak?: number
  longest_streak?: number
  last_cleared_date?: string | null
  share_progress?: boolean
}

type ProfileUpdate = Omit<Partial<ProfileInsert>, 'id'>

type ExamInsert = {
  id?: string
  name: string
  category: ExamCategory
  stage: ExamStage
  notification_date?: string | null
  application_start?: string | null
  application_end?: string | null
  admit_card_date?: string | null
  exam_date?: string | null
  result_date?: string | null
  is_active?: boolean
}

type StudyLogInsert = {
  user_id: string
  subject_id?: string | null
  topic_id?: string | null
  minutes: number
  log_date?: string
}

type DailyResultInsert = {
  user_id: string
  result_date: string
  total_minutes?: number
  cleared?: boolean
  perfect?: boolean
  node_earned?: boolean
}

type MockTestInsert = {
  user_id: string
  exam_id?: string | null
  title: string
  total_marks: number
  scored_marks: number
  test_date?: string
  notes?: string | null
}

type JournalInsert = {
  user_id: string
  entry_date?: string
  body: string
  mood?: string | null
}

type PlanInsert = {
  user_id: string
  exam_id: string
  start_date: string
  target_date: string
  total_nodes: number
  status?: PlanStatus
}

type PlanItemInsert = {
  plan_id: string
  topic_id: string
  scheduled_date: string
  status?: ItemStatus
  completed_at?: string | null
}

// ─── Full Database type ───────────────────────────────────────────────────────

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
          subscription_status: SubscriptionStatus
          subscription_expires_at: string | null
          xp: number
          current_level: number
          rank_tier: RankTier
          current_streak: number
          longest_streak: number
          last_cleared_date: string | null
          share_progress: boolean
          created_at: string
          updated_at: string
        }
        Insert: ProfileInsert
        Update: ProfileUpdate
        Relationships: []
      }
      exams: {
        Row: {
          id: string
          name: string
          category: ExamCategory
          stage: ExamStage
          notification_date: string | null
          application_start: string | null
          application_end: string | null
          admit_card_date: string | null
          exam_date: string | null
          result_date: string | null
          is_active: boolean
          created_at: string
        }
        Insert: ExamInsert
        Update: Partial<ExamInsert>
        Relationships: []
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
        Insert: { exam_id: string; name: string; weightage?: number; display_order?: number }
        Update: { name?: string; weightage?: number; display_order?: number }
        Relationships: [{ foreignKeyName: 'subjects_exam_id_fkey'; columns: ['exam_id']; referencedRelation: 'exams'; referencedColumns: ['id'] }]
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
        Insert: { subject_id: string; name: string; est_minutes?: number; display_order?: number }
        Update: { name?: string; est_minutes?: number; display_order?: number }
        Relationships: [{ foreignKeyName: 'topics_subject_id_fkey'; columns: ['subject_id']; referencedRelation: 'subjects'; referencedColumns: ['id'] }]
      }
      plans: {
        Row: {
          id: string
          user_id: string
          exam_id: string
          start_date: string
          target_date: string
          total_nodes: number
          status: PlanStatus
          created_at: string
        }
        Insert: PlanInsert
        Update: { status?: PlanStatus; target_date?: string }
        Relationships: []
      }
      plan_items: {
        Row: {
          id: string
          plan_id: string
          topic_id: string
          scheduled_date: string
          status: ItemStatus
          completed_at: string | null
          created_at: string
        }
        Insert: PlanItemInsert
        Update: { status?: ItemStatus; completed_at?: string | null; scheduled_date?: string }
        Relationships: []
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
        Insert: StudyLogInsert
        Update: { minutes?: number }
        Relationships: []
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
        Insert: DailyResultInsert
        Update: Partial<DailyResultInsert>
        Relationships: []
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
        Insert: MockTestInsert
        Update: { title?: string; total_marks?: number; scored_marks?: number; notes?: string | null }
        Relationships: []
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
        Insert: JournalInsert
        Update: { body?: string; mood?: string | null }
        Relationships: []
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
        Insert: { slug: string; name: string; description: string; icon: string }
        Update: { name?: string; description?: string; icon?: string }
        Relationships: []
      }
      user_badges: {
        Row: {
          id: string
          user_id: string
          badge_id: string
          earned_at: string
        }
        Insert: { user_id: string; badge_id: string }
        Update: never
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Row-type aliases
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
