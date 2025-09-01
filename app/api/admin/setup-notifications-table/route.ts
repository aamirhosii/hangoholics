import { createServerSupabaseClient } from "@/lib/supabase-server"
import { NextResponse } from "next/server"

export async function POST() {
  try {
    const supabase = createServerSupabaseClient()

    // Check if user is admin
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return new NextResponse(JSON.stringify({ success: false, error: "Not authenticated" }), { status: 401 })
    }

    // Check if user is admin
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user.id)
      .single()

    if (userError || !userData?.is_admin) {
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: "You don't have permission to perform this action",
        }),
        { status: 403 },
      )
    }

    // Create the notifications table using the migration SQL
    const sql = `
    CREATE TABLE IF NOT EXISTS notifications (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      related_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
      related_plan_id UUID REFERENCES plans(id) ON DELETE SET NULL,
      related_event_id UUID REFERENCES events(id) ON DELETE SET NULL,
      related_conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    -- Create index for faster queries
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
    
    -- Add RLS policies
    ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
    
    -- Users can only see their own notifications
    CREATE POLICY "Users can view their own notifications"
      ON notifications FOR SELECT
      USING (auth.uid() = user_id);
    
    -- Users can only update their own notifications (for marking as read)
    CREATE POLICY "Users can update their own notifications"
      ON notifications FOR UPDATE
      USING (auth.uid() = user_id);
    
    -- Only authenticated users can delete their own notifications
    CREATE POLICY "Users can delete their own notifications"
      ON notifications FOR DELETE
      USING (auth.uid() = user_id);
    
    -- Only service role can insert notifications
    CREATE POLICY "Service role can insert notifications"
      ON notifications FOR INSERT
      TO authenticated
      WITH CHECK (true);
    `

    const { error } = await supabase.rpc("exec_sql", { sql })

    if (error) {
      console.error("Error creating notifications table:", error)
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: `Failed to create notifications table: ${error.message}`,
        }),
        { status: 500 },
      )
    }

    return new NextResponse(
      JSON.stringify({
        success: true,
        message: "Notifications table has been successfully created",
      }),
      { status: 200 },
    )
  } catch (error) {
    console.error("Error in setup-notifications-table route:", error)
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: "An unexpected error occurred",
      }),
      { status: 500 },
    )
  }
}
