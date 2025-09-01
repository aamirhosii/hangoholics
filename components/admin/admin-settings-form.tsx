"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { recalculateAllHotnessScores, resetAllSuspiciousFlags } from "@/actions/admin-actions"

export function AdminSettingsForm() {
  const [isRecalculating, setIsRecalculating] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  const handleRecalculateScores = async () => {
    try {
      setIsRecalculating(true)
      const result = await recalculateAllHotnessScores()

      if (result.success) {
        toast.success("Successfully recalculated all hotness scores")
      } else {
        toast.error("Failed to recalculate hotness scores")
      }
    } catch (error) {
      console.error("Error recalculating scores:", error)
      toast.error("An error occurred while recalculating scores")
    } finally {
      setIsRecalculating(false)
    }
  }

  const handleResetFlags = async () => {
    try {
      setIsResetting(true)
      const result = await resetAllSuspiciousFlags()

      if (result.success) {
        toast.success("Successfully reset all suspicious flags")
      } else {
        toast.error("Failed to reset suspicious flags")
      }
    } catch (error) {
      console.error("Error resetting flags:", error)
      toast.error("An error occurred while resetting flags")
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Hotness Scores</CardTitle>
          <CardDescription>Recalculate hotness scores for all plans in the system</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">
            This will recalculate the hotness scores for all plans based on their current analytics data. This operation
            may take some time depending on the number of plans in the system.
          </p>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleRecalculateScores}
            disabled={isRecalculating}
            className="flex items-center bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 text-white font-medium"
          >
            {isRecalculating && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
            {isRecalculating ? "Recalculating..." : "Recalculate All Scores"}
          </Button>
        </CardFooter>
      </Card>

      <Card className="border-amber-200 bg-amber-50">
        <CardHeader>
          <CardTitle className="flex items-center text-amber-800">
            <AlertTriangle className="mr-2 h-5 w-5 text-amber-600" />
            Suspicious Activity
          </CardTitle>
          <CardDescription className="text-amber-700">Reset suspicious activity flags for all plans</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-amber-700">
            This will reset the suspicious activity flags for all plans in the system. Use this option if you have
            reviewed the suspicious plans and determined they are legitimate.
          </p>
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            onClick={handleResetFlags}
            disabled={isResetting}
            className="border-amber-600 text-amber-800 hover:bg-amber-100 flex items-center"
          >
            {isResetting && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
            {isResetting ? "Resetting..." : "Reset All Suspicious Flags"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
