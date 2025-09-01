"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShieldCheck, ShieldX, MoreHorizontal, Edit, Trash2, Loader2, Ban, CheckCircle } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { updateUserAdminStatus, deleteUser, suspendUser } from "@/actions/admin-actions"
import { toast } from "sonner"
import { supabaseClient } from "@/lib/supabase"
import { createNotification } from "@/actions/notification-actions"

interface AdminUserTableProps {
  initialUsers?: any[]
}

export default function AdminUserTable({ initialUsers = [] }: AdminUserTableProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<any>(null)
  const [users, setUsers] = useState(initialUsers)
  const [isLoading, setIsLoading] = useState(initialUsers.length === 0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialUsers.length === 0) {
      fetchUsers()
    }
  }, [initialUsers.length])

  const fetchUsers = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const supabase = supabaseClient!
      const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })

      if (error) {
        throw error
      }

      setUsers(data || [])
    } catch (err: any) {
      console.error("Error fetching users:", err)
      setError(err.message || "Failed to load users")
      toast.error("Failed to load users. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleAdminStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await updateUserAdminStatus(userId, !currentStatus)
      toast.success("User admin status updated successfully")
      // Refresh the data
      fetchUsers()
    } catch (error) {
      toast.error("Failed to update user admin status")
    }
  }

  const handleToggleSuspendStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await suspendUser(userId, !currentStatus)

      // Send notification to the user
      await createNotification({
        userId: userId,
        type: "new_follower", // Using this type as a general notification
        title: !currentStatus ? "Account Suspended" : "Account Unsuspended",
        message: !currentStatus
          ? "Your account has been suspended by an admin. Contact support for more information."
          : "Your account has been unsuspended by an admin. You can now use all features again.",
      })

      toast.success(`User ${currentStatus ? "unsuspended" : "suspended"} successfully`)
      // Refresh the data
      fetchUsers()
    } catch (error) {
      toast.error("Failed to update user suspension status")
    }
  }

  const handleDeleteUser = async () => {
    if (!userToDelete) return

    try {
      await deleteUser(userToDelete.id)
      setIsDeleteDialogOpen(false)
      setUserToDelete(null)
      toast.success("User deleted successfully")
      // Refresh the data
      fetchUsers()
    } catch (error) {
      toast.error("Failed to delete user")
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2">Loading users...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500 mb-2">{error}</p>
        <Button onClick={fetchUsers} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  if (!users.length) {
    return <p className="text-gray-500 text-center py-4">No users found</p>
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead className="hidden md:table-cell">Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id} className={user.is_suspended ? "bg-red-50" : ""}>
                <TableCell className="font-medium">
                  <div>
                    <div>{user.name || "N/A"}</div>
                    <div className="text-xs text-gray-500 md:hidden">{user.email}</div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {user.created_at ? formatDistanceToNow(new Date(user.created_at)) + " ago" : "N/A"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    {user.is_admin ? (
                      <Badge className="bg-blue-100 text-blue-800 border-blue-200 w-fit">
                        <ShieldCheck className="h-3 w-3 mr-1" />
                        Admin
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-800 border-gray-200 w-fit">User</Badge>
                    )}
                    {user.is_suspended && (
                      <Badge className="bg-red-100 text-red-800 border-red-200 w-fit">
                        <Ban className="h-3 w-3 mr-1" />
                        Suspended
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Link href={`/admin/users/${user.id}`}>
                        <DropdownMenuItem>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem onClick={() => handleToggleAdminStatus(user.id, !!user.is_admin)}>
                        {user.is_admin ? (
                          <>
                            <ShieldX className="h-4 w-4 mr-2" />
                            Remove Admin
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-4 w-4 mr-2" />
                            Make Admin
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleSuspendStatus(user.id, !!user.is_suspended)}>
                        {user.is_suspended ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Unsuspend
                          </>
                        ) : (
                          <>
                            <Ban className="h-4 w-4 mr-2" />
                            Suspend
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          setUserToDelete(user)
                          setIsDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user account for {userToDelete?.name} ({userToDelete?.email}). This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDeleteUser}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
