"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  MapPin,
  User,
  Clock,
  Tag,
  Users,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  BarChart3,
  ArrowLeft,
} from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import Link from "next/link"
import AdminPlanActions from "@/components/admin/admin-plan-actions"
import AdminPlanAnalytics from "@/components/admin/admin-plan-analytics"

interface AdminPlanDetailClientProps {
  plan: any
  analytics: any[]
  participants: any[]
  pendingRequests: any[]
}

export default function AdminPlanDetailClient({
  plan,
  analytics,
  participants,
  pendingRequests,
}: AdminPlanDetailClientProps) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Link href="/admin/plans">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Plans
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Plan Details</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-xl">{plan.title}</CardTitle>
                <div className="flex gap-2">
                  {plan.verify_status ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                      <XCircle className="h-3 w-3 mr-1" />
                      Unverified
                    </Badge>
                  )}

                  {plan.suspicious_activity_detected && (
                    <Badge className="bg-red-100 text-red-800 border-red-200">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Suspicious
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{format(new Date(plan.time), "EEEE, MMMM d, yyyy")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{format(new Date(plan.time), "h:mm a")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{plan.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{plan.category || "Uncategorized"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">
                    {plan.max_participants ? `${plan.max_participants} max participants` : "Unlimited participants"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">{plan.cost ? `$${plan.cost.toFixed(2)}` : "Free"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">
                    Created by {plan.users?.name || plan.user_name}
                    {plan.users?.email && ` (${plan.users.email})`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">Created {formatDistanceToNow(new Date(plan.created_at))} ago</span>
                </div>
              </div>

              {plan.description && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium mb-2">Description</h3>
                  <p className="text-sm text-gray-600 whitespace-pre-line">{plan.description}</p>
                </div>
              )}

              <div className="mt-6">
                <AdminPlanActions plan={plan} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
                Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AdminPlanAnalytics plan={plan} analytics={analytics} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Users className="h-5 w-5 mr-2 text-blue-600" />
                Participants
                {participants && participants.length > 0 && (
                  <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200">{participants.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!participants || participants.length === 0 ? (
                <p className="text-sm text-gray-500">No participants yet</p>
              ) : (
                <div className="space-y-2">
                  {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{participant.users?.name}</p>
                          <p className="text-xs text-gray-500">{participant.users?.email}</p>
                        </div>
                      </div>
                      <div>
                        <Link href={`/admin/users/${participant.user_id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {pendingRequests && pendingRequests.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <Users className="h-5 w-5 mr-2 text-amber-600" />
                  Pending Requests
                  <Badge className="ml-2 bg-amber-100 text-amber-800 border-amber-200">{pendingRequests.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {pendingRequests.map((request) => (
                    <div key={request.id} className="p-2 bg-amber-50 rounded-md">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-amber-100 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{request.users?.name}</p>
                          <p className="text-xs text-gray-500">{request.users?.email}</p>
                        </div>
                      </div>
                      {request.message && <p className="text-xs mt-1 text-gray-600">"{request.message}"</p>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Eye className="h-5 w-5 mr-2 text-blue-600" />
                Views
                {analytics && (
                  <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200">{analytics.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!analytics || analytics.length === 0 ? (
                <p className="text-sm text-gray-500">No views recorded yet</p>
              ) : (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Total Views</span>
                    <span className="text-sm">{analytics.length}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Unique Viewers</span>
                    <span className="text-sm">{plan.unique_view_count || 0}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Hotness Score</span>
                    <span className="text-sm">{plan.hotness_score?.toFixed(2) || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Last Calculated</span>
                    <span className="text-sm">
                      {plan.last_calculated_at
                        ? formatDistanceToNow(new Date(plan.last_calculated_at)) + " ago"
                        : "Never"}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
