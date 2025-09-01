"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ShieldCheck, ShieldX, Ban, CheckCircle, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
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

interface UserDetailActionsProps {
  user: any
}

export default function UserDetailActions({ user }: UserDetailActionsProps) {
  const router = useRouter()
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleToggleAdminStatus = async () => {
    setIsLoading(true)
    try {
      await updateUserAdminStatus(user.id, !user.is_admin)
      toast.success(`User ${user.is_admin ? "removed from" : "added to"} admin role`)
      router.refresh()
    } catch (error) {
      toast.error("Failed to update admin status")
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleSuspendStatus = async () => {
    setIsLoading(true)
    try {
      await suspendUser(user.id, !user.is_suspended)
      toast.success(`User ${user.is_suspended ? "unsuspended" : "suspended"} successfully`)
      router.refresh()
    } catch (error) {
      toast.error("Failed to update suspension status")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteUser = async () => {
    setIsLoading(true)
    try {
      await deleteUser(user.id)
      toast.success("User deleted successfully")
      router.push("/admin/users")
    } catch (error) {
      toast.error("Failed to delete user")
      setIsDeleteDialogOpen(false)
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" className="w-full justify-start" onClick={handleToggleAdminStatus} disabled={isLoading}>
        {user.is_admin ? (
          <>
            <ShieldX className="h-4 w-4 mr-2" />
            Remove Admin Role
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4 mr-2" />
            Make Admin
          </>
        )}
      </Button>

      <Button
        variant="outline"
        className="w-full justify-start"
        onClick={handleToggleSuspendStatus}
        disabled={isLoading}
      >
        {user.is_suspended ? (
          <>
            <CheckCircle className="h-4 w-4 mr-2" />
            Unsuspend User
          </>
        ) : (
          <>
            <Ban className="h-4 w-4 mr-2" />
            Suspend User
          </>
        )}
      </Button>

      <Button
        variant="outline"
        className="w-full justify-start text-red-600 hover:bg-red-50"
        onClick={() => setIsDeleteDialogOpen(true)}
        disabled={isLoading}
      >
        <Trash2 className="h-4 w-4 mr-2" />
        Delete User
      </Button>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user account for {user.name} ({user.email}). This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDeleteUser} disabled={isLoading}>
              {isLoading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
