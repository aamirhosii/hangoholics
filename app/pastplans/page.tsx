import type { Metadata } from "next"
import PastPlansComponent from "./PastPlansComponent"
import { createServerSupabaseClient } from "@/lib/supabase-server"

export const metadata: Metadata = {
  title: "Past Plans | Hang",
  description: "Browse past plans and events that have already occurred",
}

export default async function PastPlansPage() {
  const supabase = createServerSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const isLoggedIn = !!session

  return <PastPlansComponent isLoggedIn={isLoggedIn} />
}
