import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase credentials in .env.local")
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Export common DB types here as they get created
export type User = {
  id: string
  name: string | null
  phone: string
  exam_selected: string | null
  daily_goal_hours: number
  is_premium: boolean
}
