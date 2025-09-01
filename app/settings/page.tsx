import type { Metadata } from "next"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Settings | Hangoholics",
  description: "Manage your account settings and preferences",
}

export default async function SettingsPage() {
  const supabase = createServerComponentClient({ cookies })

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect("/")
  }

  const { data: userData } = await supabase.from("users").select("*").eq("id", session.user.id).single()

  return (
    <div className="container max-w-5xl py-8 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences.</p>
      </div>

      <Tabs defaultValue="account" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 md:w-auto md:inline-flex">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your profile information and how others see you on the platform.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage
                    src={userData?.profile_picture || "/images/default-profile.png"}
                    alt={userData?.name || "User"}
                  />
                  <AvatarFallback className="bg-[#CDB4DB] text-[#4b2d63]">
                    {userData?.name
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <Button variant="outline" size="sm">
                    Change Avatar
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <div className="p-2 border rounded-md bg-gray-50">{userData?.name || "Not set"}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <div className="p-2 border rounded-md bg-gray-50">{session.user.email}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Username</label>
                  <div className="p-2 border rounded-md bg-gray-50">{userData?.username || "Not set"}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <div className="p-2 border rounded-md bg-gray-50">{userData?.location || "Not set"}</div>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button>Edit Profile</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Security</CardTitle>
              <CardDescription>Manage your password and account security settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Password</label>
                <div className="p-2 border rounded-md bg-gray-50">••••••••</div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline">Change Password</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Danger Zone</CardTitle>
              <CardDescription>Irreversible and destructive actions.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Once you delete your account, there is no going back. Please be certain.
              </p>
            </CardContent>
            <CardFooter>
              <Button variant="destructive">Delete Account</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose what notifications you receive and how.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Plan Invitations</h4>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications when someone invites you to a plan.
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-5 w-10 bg-[#CDB4DB] rounded-full relative">
                      <div className="absolute right-1 top-1 h-3 w-3 bg-white rounded-full"></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">New Followers</h4>
                    <p className="text-sm text-muted-foreground">Receive notifications when someone follows you.</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-5 w-10 bg-[#CDB4DB] rounded-full relative">
                      <div className="absolute right-1 top-1 h-3 w-3 bg-white rounded-full"></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Messages</h4>
                    <p className="text-sm text-muted-foreground">Receive notifications for new messages.</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-5 w-10 bg-[#CDB4DB] rounded-full relative">
                      <div className="absolute right-1 top-1 h-3 w-3 bg-white rounded-full"></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Plan Updates</h4>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications when plans you're part of are updated.
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-5 w-10 bg-gray-200 rounded-full relative">
                      <div className="absolute left-1 top-1 h-3 w-3 bg-white rounded-full"></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button>Save Preferences</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Privacy Settings</CardTitle>
              <CardDescription>Control your privacy and visibility on the platform.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Profile Visibility</h4>
                    <p className="text-sm text-muted-foreground">Control who can see your profile.</p>
                  </div>
                  <select className="p-2 border rounded-md">
                    <option>Everyone</option>
                    <option>Followers Only</option>
                    <option>Private</option>
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Location Sharing</h4>
                    <p className="text-sm text-muted-foreground">Control when your location is shared.</p>
                  </div>
                  <select className="p-2 border rounded-md">
                    <option>Always</option>
                    <option>Only When Using App</option>
                    <option>Never</option>
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Activity Status</h4>
                    <p className="text-sm text-muted-foreground">Show when you're active on the platform.</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-5 w-10 bg-[#CDB4DB] rounded-full relative">
                      <div className="absolute right-1 top-1 h-3 w-3 bg-white rounded-full"></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Link href="/privacy-policy">
                <Button variant="link">View Privacy Policy</Button>
              </Link>
              <Button>Save Settings</Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
