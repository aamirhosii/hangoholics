import { AdminPermissions } from "@/components/admin/admin-permissions"
import { AdminSettingsForm } from "@/components/admin/admin-settings-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Admin Settings</h1>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <AdminSettingsForm />
        </TabsContent>

        <TabsContent value="permissions">
          <AdminPermissions />
        </TabsContent>
      </Tabs>
    </div>
  )
}
