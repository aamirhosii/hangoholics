"use client"

import { Button } from "@/components/ui/button"
import { PlusCircle } from "lucide-react"
import { useRouter } from "next/navigation"

interface AddPlanButtonProps {
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
}

export default function AddPlanButton({
  variant = "default",
  size = "default",
  className = "bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium",
}: AddPlanButtonProps) {
  const router = useRouter()

  const handleClick = () => {
    // Try to use the global function first
    if (typeof window.openPlanForm === "function") {
      window.openPlanForm()
    } else {
      // If the global function isn't available, navigate to the add plan page
      router.push("/add-plan")
    }
  }

  return (
    <Button onClick={handleClick} variant={variant} size={size} className={className}>
      <PlusCircle className="h-4 w-4 mr-2" />
      Drop a Plan
    </Button>
  )
}
