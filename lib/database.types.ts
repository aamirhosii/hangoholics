export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      plans: {
        Row: {
          id: string
          title: string
          time: string
          location: string
          user_id: string
          user_name: string
          created_at: string
          category: string | null
          description: string | null
          max_participants: number | null
          latitude: number | null
          longitude: number | null
          canceled_at: string | null
          canceled_reason: string | null
          cost: number | null
          verify_status: boolean
          hotness_score: number | null
          daily_hotness_score: number | null
          weekly_hotness_score: number | null
          monthly_hotness_score: number | null
          view_count: number | null
          unique_view_count: number | null
          last_calculated_at: string | null
          suspicious_activity_detected: boolean | null
        }
        Insert: {
          id?: string
          title: string
          time: string
          location: string
          user_id: string
          user_name: string
          created_at?: string
          category?: string | null
          description?: string | null
          max_participants?: number | null
          latitude?: number | null
          longitude?: number | null
          canceled_at?: string | null
          canceled_reason?: string | null
          cost?: number | null
          verify_status?: boolean
          hotness_score?: number | null
          daily_hotness_score?: number | null
          weekly_hotness_score?: number | null
          monthly_hotness_score?: number | null
          view_count?: number | null
          unique_view_count?: number | null
          last_calculated_at?: string | null
          suspicious_activity_detected?: boolean | null
        }
        Update: {
          id?: string
          title?: string
          time?: string
          location?: string
          user_id?: string
          user_name?: string
          created_at?: string
          category?: string | null
          description?: string | null
          max_participants?: number | null
          latitude?: number | null
          longitude?: number | null
          canceled_at?: string | null
          canceled_reason?: string | null
          cost?: number | null
          verify_status?: boolean
          hotness_score?: number | null
          daily_hotness_score?: number | null
          weekly_hotness_score?: number | null
          monthly_hotness_score?: number | null
          view_count?: number | null
          unique_view_count?: number | null
          last_calculated_at?: string | null
          suspicious_activity_detected?: boolean | null
        }
      }
      // Other tables remain the same...
    }
    // Other schema elements remain the same...
  }
}
