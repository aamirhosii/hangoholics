import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, Calendar, MapPin, MessageSquare, UserPlus } from "lucide-react"

export default async function UserProfilePage({ params }: { params: { id: string } }) {
  const supabase = createServerComponentClient({ cookies })

  // Get the user profile data
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select(`
      id, 
      name, 
      username, 
      email, 
      bio, 
      profile_picture, 
      location,
      created_at
    `)
    .eq("id", params.id)
    .single()

  // If user not found, show 404
  if (userError || !userData) {
    return notFound()
  }

  // Get the current user to check if viewing own profile
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const isOwnProfile = session?.user?.id === userData.id

  // Get user's plans
  const { data: userPlans } = await supabase
    .from("plans")
    .select("*")
    .eq("user_id", params.id)
    .order("created_at", { ascending: false })
    .limit(5)

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date)
  }

  // Get user initials for avatar fallback
  const getInitials = () => {
    if (!userData.name) return "U"
    return userData.name.charAt(0).toUpperCase()
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/dashboard" className="inline-flex items-center text-blue-600 hover:text-blue-800">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {/* Profile header/banner */}
        <div className="h-32 bg-gradient-to-r from-blue-400 to-blue-600"></div>

        <div className="relative px-6 pb-6">
          {/* Avatar */}
          <div className="absolute -top-12">
            <Avatar className="h-24 w-24 border-4 border-white">
              <AvatarImage src={userData.profile_picture || ""} alt={userData.name || "User"} />
              <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">{getInitials()}</AvatarFallback>
            </Avatar>
          </div>

          {/* Profile actions */}
          <div className="flex justify-end pt-4 mb-4">
            {isOwnProfile ? (
              <Button variant="outline" asChild>
                <Link href="/profile">Edit Profile</Link>
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" className="flex items-center gap-1">
                  <UserPlus className="h-4 w-4" />
                  Follow
                </Button>
                <Button className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700">
                  <MessageSquare className="h-4 w-4" />
                  Message
                </Button>
              </div>
            )}
          </div>

          {/* Profile info */}
          <div className="mt-8">
            <h1 className="text-2xl font-bold">{userData.name}</h1>
            <p className="text-gray-500">@{userData.username}</p>

            {userData.bio && <p className="mt-4 text-gray-700">{userData.bio}</p>}

            <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500">
              {userData.location && (
                <div className="flex items-center">
                  <MapPin className="mr-1 h-4 w-4" />
                  {userData.location}
                </div>
              )}
              <div className="flex items-center">
                <Calendar className="mr-1 h-4 w-4" />
                Joined {formatDate(userData.created_at)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User's plans */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Recent Plans</h2>

        {userPlans && userPlans.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {userPlans.map((plan) => (
              <div key={plan.id} className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="font-medium">{plan.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{plan.description?.substring(0, 100)}...</p>
                <div className="mt-2 text-xs text-gray-400">{new Date(plan.date).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No plans to show</p>
        )}
      </div>
    </div>
  )
}
