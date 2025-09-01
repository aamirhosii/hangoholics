"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { ChevronDown, CheckCircle, XCircle, Shield, ShieldAlert, UserX } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface BatchOperationsProps {
  type: "users" | "plans"
  items: any[]
  onApproveSelected?: (ids: string[]) => Promise<void>
  onRejectSelected?: (ids: string[]) => Promise<void>
  onSuspendSelected?: (ids: string[]) => Promise<void>
  onUnsuspendSelected?: (ids: string[]) => Promise<void>
  onDeleteSelected?: (ids: string[]) => Promise<void>
}

export function AdminBatchOperations({
  type,
  items,
  onApproveSelected,
  onRejectSelected,
  onSuspendSelected,
  onUnsuspendSelected,
  onDeleteSelected,
}: BatchOperationsProps) {
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [isSelectAll, setIsSelectAll] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [confirmAction, setConfirmAction] = useState<string>("")
  const [isProcessing, setIsProcessing] = useState(false)

  const handleSelectAll = () => {
    if (isSelectAll) {
      setSelectedItems([])
    } else {
      setSelectedItems(items.map((item) => item.id))
    }
    setIsSelectAll(!isSelectAll)
  }

  const handleSelectItem = (id: string) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter((itemId) => itemId !== id))
    } else {
      setSelectedItems([...selectedItems, id])
    }
  }

  const handleConfirmAction = async () => {
    setIsProcessing(true)
    try {
      switch (confirmAction) {
        case "approve":
          if (onApproveSelected) await onApproveSelected(selectedItems)
          toast({
            title: "Plans approved",
            description: `Successfully approved ${selectedItems.length} plans`,
          })
          break
        case "reject":
          if (onRejectSelected) await onRejectSelected(selectedItems)
          toast({
            title: "Plans rejected",
            description: `Successfully rejected ${selectedItems.length} plans`,
          })
          break
        case "suspend":
          if (onSuspendSelected) await onSuspendSelected(selectedItems)
          toast({
            title: "Users suspended",
            description: `Successfully suspended ${selectedItems.length} users`,
          })
          break
        case "unsuspend":
          if (onUnsuspendSelected) await onUnsuspendSelected(selectedItems)
          toast({
            title: "Users unsuspended",
            description: `Successfully unsuspended ${selectedItems.length} users`,
          })
          break
        case "delete":
          if (onDeleteSelected) await onDeleteSelected(selectedItems)
          toast({
            title: "Items deleted",
            description: `Successfully deleted ${selectedItems.length} items`,
          })
          break
      }
      // Reset selection after successful operation
      setSelectedItems([])
      setIsSelectAll(false)
    } catch (error) {
      console.error("Error performing batch operation:", error)
      toast({
        title: "Operation failed",
        description: "There was an error performing the batch operation",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
      setShowConfirmDialog(false)
    }
  }

  const confirmBatchAction = (action: string) => {
    setConfirmAction(action)
    setShowConfirmDialog(true)
  }

  const getConfirmationMessage = () => {
    switch (confirmAction) {
      case "approve":
        return `Are you sure you want to approve ${selectedItems.length} plans?`
      case "reject":
        return `Are you sure you want to reject ${selectedItems.length} plans?`
      case "suspend":
        return `Are you sure you want to suspend ${selectedItems.length} users?`
      case "unsuspend":
        return `Are you sure you want to unsuspend ${selectedItems.length} users?`
      case "delete":
        return `Are you sure you want to delete ${selectedItems.length} ${type}? This action cannot be undone.`
      default:
        return "Are you sure you want to proceed with this action?"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Batch Operations</CardTitle>
        <CardDescription>Select multiple {type} to perform operations in bulk</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-2 mb-4">
          <Checkbox id="select-all" checked={isSelectAll} onCheckedChange={handleSelectAll} />
          <label
            htmlFor="select-all"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Select All ({items.length})
          </label>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
              <Checkbox
                id={`item-${item.id}`}
                checked={selectedItems.includes(item.id)}
                onCheckedChange={() => handleSelectItem(item.id)}
              />
              <label htmlFor={`item-${item.id}`} className="text-sm font-medium leading-none flex-1 cursor-pointer">
                {type === "users" ? item.name || item.email : item.title}
              </label>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-gray-500 p-2">No {type} available</p>}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <p className="text-sm text-gray-500">
          {selectedItems.length} {type} selected
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={selectedItems.length === 0}>
            <Button variant="outline" className="flex items-center gap-1">
              Actions <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Batch Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />

            {type === "plans" && onApproveSelected && (
              <DropdownMenuItem onClick={() => confirmBatchAction("approve")} className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Approve Selected
              </DropdownMenuItem>
            )}

            {type === "plans" && onRejectSelected && (
              <DropdownMenuItem onClick={() => confirmBatchAction("reject")} className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                Reject Selected
              </DropdownMenuItem>
            )}

            {type === "users" && onSuspendSelected && (
              <DropdownMenuItem onClick={() => confirmBatchAction("suspend")} className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Suspend Selected
              </DropdownMenuItem>
            )}

            {type === "users" && onUnsuspendSelected && (
              <DropdownMenuItem onClick={() => confirmBatchAction("unsuspend")} className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-600" />
                Unsuspend Selected
              </DropdownMenuItem>
            )}

            {onDeleteSelected && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => confirmBatchAction("delete")}
                  className="flex items-center gap-2 text-red-600"
                >
                  <UserX className="h-4 w-4" />
                  Delete Selected
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </CardFooter>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Batch Action</AlertDialogTitle>
            <AlertDialogDescription>{getConfirmationMessage()}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              disabled={isProcessing}
              className={confirmAction === "delete" ? "bg-red-600 hover:bg-red-700" : ""}
            >
              {isProcessing ? "Processing..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
