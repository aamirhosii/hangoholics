import { Suspense } from "react"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import AdminPlansClient from "./client"
import { Skeleton } from "@/components/ui/skeleton"

interface AdminPlansPageProps {
  searchParams: {
    page?: string
    search?: string
    status?: string
    category?: string
    suspicious?: string
  }
}

export default async function AdminPlansPage({ searchParams }: AdminPlansPageProps) {
  return (
    <Suspense fallback={<PlansLoadingSkeleton />}>
      <AdminPlansContent searchParams={searchParams} />
    </Suspense>
  )
}

async function AdminPlansContent({ searchParams }: AdminPlansPageProps) {
  const page = Number.parseInt(searchParams.page || "1")
  const search = searchParams.search || ""
  const status = searchParams.status || "all"
  const category = searchParams.category || "all"
  const suspicious = searchParams.suspicious || "all"
  const pageSize = 10

  const supabase = createServerSupabaseClient()

  // Get all categories for filter
  const { data: categories } = await supabase
    .from("plans")
    .select("category")
    .not("category", "is", null)
    .order("category")

  // Create a unique set of categories
  const uniqueCategories = new Set<string>()
  categories?.forEach((item) => {
    if (item.category) uniqueCategories.add(item.category)
  })

  // Build the query
  let query = supabase.from("plans").select("*, users(name, email)", { count: "exact" })

  if (search) {
    query = query.or(`title.ilike.%${search}%,location.ilike.%${search}%`)
  }

  if (status !== "all") {
    if (status === "verified") {
      query = query.eq("verify_status", true)
    } else if (status === "unverified") {
      query = query.eq("verify_status", false)
    }
  }

  if (category !== "all") {
    query = query.eq("category", category)
  }

  if (suspicious !== "all") {
    if (suspicious === "yes") {
      query = query.eq("suspicious_activity_detected", true)
    } else if (suspicious === "no") {
      query = query.eq("suspicious_activity_detected", false)
    }
  }

  const {
    data: plans,
    count,
    error,
  } = await query.order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1)

  const totalPages = count ? Math.ceil(count / pageSize) : 0

  return (
    <AdminPlansClient
      plans={plans || []}
      count={count || 0}
      page={page}
      pageSize={pageSize}
      totalPages={totalPages}
      search={search}
      status={status}
      category={category}
      suspicious={suspicious}
      uniqueCategories={Array.from(uniqueCategories)}
    />
  )
}

function PlansLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-40" />
      </div>

      <Skeleton className="h-[600px] w-full rounded-lg" />
    </div>
  )
}
