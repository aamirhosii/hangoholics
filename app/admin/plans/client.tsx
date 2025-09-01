"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Search, ChevronLeft, ChevronRight } from "lucide-react"
import AdminPlanTable from "@/components/admin/admin-plan-table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { recalculateAllHotnessScoresAction } from "@/actions/admin-plan-actions"
import type { FormEvent } from "react"

interface AdminPlansClientProps {
  plans: any[]
  count: number
  page: number
  pageSize: number
  totalPages: number
  search: string
  status: string
  category: string
  suspicious: string
  uniqueCategories: string[]
}

export default function AdminPlansClient({
  plans,
  count,
  page,
  pageSize,
  totalPages,
  search,
  status,
  category,
  suspicious,
  uniqueCategories,
}: AdminPlansClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const searchQuery = formData.get("search") as string
    const statusValue = formData.get("status") as string
    const categoryValue = formData.get("category") as string
    const suspiciousValue = formData.get("suspicious") as string

    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (statusValue && statusValue !== "all") params.set("status", statusValue)
    if (categoryValue && categoryValue !== "all") params.set("category", categoryValue)
    if (suspiciousValue && suspiciousValue !== "all") params.set("suspicious", suspiciousValue)
    params.set("page", "1")

    router.push(`/admin/plans?${params.toString()}`)
  }

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(key, value)
    params.set("page", "1")
    router.push(`/admin/plans?${params.toString()}`)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Plan Management</h1>
        <RecalculateHotnessButton />
      </div>

      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-blue-600" />
            Plans
            {count !== null && <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200">{count}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <form onSubmit={handleSearch}>
                <Input
                  type="search"
                  name="search"
                  placeholder="Search plans..."
                  defaultValue={search}
                  className="pl-9"
                />
                <input type="hidden" name="status" value={status} />
                <input type="hidden" name="category" value={category} />
                <input type="hidden" name="suspicious" value={suspicious} />
                <Button type="submit" className="sr-only">
                  Search
                </Button>
              </form>
            </div>

            <div className="flex gap-2">
              <Select defaultValue={status} onValueChange={(value) => updateFilter("status", value)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="unverified">Unverified</SelectItem>
                </SelectContent>
              </Select>

              <Select defaultValue={category} onValueChange={(value) => updateFilter("category", value)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {uniqueCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select defaultValue={suspicious} onValueChange={(value) => updateFilter("suspicious", value)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Suspicious" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Plans</SelectItem>
                  <SelectItem value="yes">Suspicious</SelectItem>
                  <SelectItem value="no">Not Suspicious</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <AdminPlanTable plans={plans} />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-500">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, count)} of {count} plans
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/admin/plans?page=${page - 1}&search=${search}&status=${status}&category=${category}&suspicious=${suspicious}`}
                >
                  <Button variant="outline" size="sm" disabled={page <= 1}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                </Link>
                <Link
                  href={`/admin/plans?page=${page + 1}&search=${search}&status=${status}&category=${category}&suspicious=${suspicious}`}
                >
                  <Button variant="outline" size="sm" disabled={page >= totalPages}>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-4">
        <Link href="/admin" className="text-indigo-600 hover:text-indigo-900">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  )
}

// Create a separate component for the button
function RecalculateHotnessButton() {
  return (
    <form action={recalculateAllHotnessScoresAction}>
      <Button type="submit">Recalculate Hotness</Button>
    </form>
  )
}
