import { createServerSupabaseClient } from "@/lib/supabase-server"
import { notFound } from "next/navigation"
import AdminPlanDetailClient from "./admin-plan-detail-client"

export default async function AdminPlanDetailPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()

  // Fetch plan details
  const { data: plan, error } = await supabase
    .from("plans")
    .select(`
      *,
      users(name, email, username)
    `)
    .eq("id", params.id)
    .single()

  if (error || !plan) {
    notFound()
  }

  // Fetch plan analytics
  const { data: analytics } = await supabase
    .from("plan_analytics")
    .select("*")
    .eq("plan_id", params.id)
    .order("created_at", { ascending: false })

  // Fetch participants
  const { data: participants } = await supabase
    .from("event_participants")
    .select("*, users(name, email, username)")
    .eq("plan_id", params.id)

  // Fetch pending requests
  const { data: pendingRequests } = await supabase
    .from("event_requests")
    .select("*, users(name, email, username)")
    .eq("plan_id", params.id)
    .eq("status", "pending")

  return (
    <AdminPlanDetailClient
      plan={plan}
      analytics={analytics || []}
      participants={participants || []}
      pendingRequests={pendingRequests || []}
    />
  )
}
