"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Shield, ShieldAlert, ShieldCheck, ShieldQuestion, Save } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface AdminRole {
  id: string
  name: string
  description: string
  permissions: {
    [key: string]: boolean
  }
  color: string
  icon: React.ReactNode
}

const defaultRoles: AdminRole[] = [
  {
    id: "super-admin",
    name: "Super Admin",
    description: "Full access to all admin features and settings",
    permissions: {
      manageUsers: true,
      managePlans: true,
      approveContent: true,
      viewAnalytics: true,
      manageSettings: true,
      manageAdmins: true,
      accessAPI: true,
      exportData: true,
    },
    color: "bg-red-100 text-red-800 border-red-200",
    icon: <ShieldAlert className="h-4 w-4" />,
  },
  {
    id: "content-admin",
    name: "Content Admin",
    description: "Can manage and approve content",
    permissions: {
      manageUsers: false,
      managePlans: true,
      approveContent: true,
      viewAnalytics: true,
      manageSettings: false,
      manageAdmins: false,
      accessAPI: false,
      exportData: true,
    },
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    id: "user-admin",
    name: "User Admin",
    description: "Can manage users and view analytics",
    permissions: {
      manageUsers: true,
      managePlans: false,
      approveContent: false,
      viewAnalytics: true,
      manageSettings: false,
      manageAdmins: false,
      accessAPI: false,
      exportData: true,
    },
    color: "bg-green-100 text-green-800 border-green-200",
    icon: <Shield className="h-4 w-4" />,
  },
  {
    id: "readonly-admin",
    name: "Read-Only Admin",
    description: "Can view data but cannot make changes",
    permissions: {
      manageUsers: false,
      managePlans: false,
      approveContent: false,
      viewAnalytics: true,
      manageSettings: false,
      manageAdmins: false,
      accessAPI: false,
      exportData: true,
    },
    color: "bg-gray-100 text-gray-800 border-gray-200",
    icon: <ShieldQuestion className="h-4 w-4" />,
  },
]

const permissionLabels = {
  manageUsers: "Manage Users",
  managePlans: "Manage Plans",
  approveContent: "Approve Content",
  viewAnalytics: "View Analytics",
  manageSettings: "Manage Settings",
  manageAdmins: "Manage Admins",
  accessAPI: "Access API",
  exportData: "Export Data",
}

export function AdminPermissions() {
  const [roles, setRoles] = useState<AdminRole[]>(defaultRoles)
  const [selectedRole, setSelectedRole] = useState<AdminRole | null>(defaultRoles[0])
  const [isSaving, setIsSaving] = useState(false)

  const handlePermissionChange = (permission: string, value: boolean) => {
    if (!selectedRole) return

    setSelectedRole({
      ...selectedRole,
      permissions: {
        ...selectedRole.permissions,
        [permission]: value,
      },
    })
  }

  const saveChanges = async () => {
    if (!selectedRole) return

    setIsSaving(true)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Update the roles array with the modified role
      const updatedRoles = roles.map((role) => (role.id === selectedRole.id ? selectedRole : role))

      setRoles(updatedRoles)

      toast({
        title: "Permissions updated",
        description: `Successfully updated permissions for ${selectedRole.name} role`,
      })
    } catch (error) {
      console.error("Error saving permissions:", error)
      toast({
        title: "Failed to update permissions",
        description: "There was an error updating the permissions",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Admin Roles</CardTitle>
          <CardDescription>Select a role to view and edit its permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {roles.map((role) => (
              <div
                key={role.id}
                className={`p-3 border rounded-md cursor-pointer transition-colors ${
                  selectedRole?.id === role.id ? "border-blue-500 bg-blue-50" : "hover:bg-gray-50"
                }`}
                onClick={() => setSelectedRole(role)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {role.icon}
                    <span className="font-medium">{role.name}</span>
                  </div>
                  <Badge variant="outline" className={role.color}>
                    {Object.values(role.permissions).filter(Boolean).length} permissions
                  </Badge>
                </div>
                <p className="text-sm text-gray-500 mt-1">{role.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedRole && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Permissions: {selectedRole.name}</CardTitle>
            <CardDescription>Configure what this role can access and modify</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(selectedRole.permissions).map(([permission, enabled]) => (
                <div key={permission} className="flex items-center justify-between">
                  <Label htmlFor={`permission-${permission}`} className="flex-1">
                    {permissionLabels[permission as keyof typeof permissionLabels]}
                  </Label>
                  <Switch
                    id={`permission-${permission}`}
                    checked={enabled}
                    onCheckedChange={(checked) => handlePermissionChange(permission, checked)}
                    disabled={selectedRole.id === "super-admin" && permission === "manageAdmins"}
                  />
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={saveChanges} disabled={isSaving} className="ml-auto flex items-center gap-1">
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}
