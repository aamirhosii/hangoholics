"use client"

import { Flame } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface HotPlanBadgeProps {
  score: number | undefined
  className?: string
  showScore?: boolean
  threshold?: number
  showTooltip?: boolean
}

export function HotPlanBadge({
  score = 0,
  className,
  showScore = false,
  threshold = 0,
  showTooltip = false,
}: HotPlanBadgeProps) {
  if (!score || score <= threshold) return null

  // Determine the intensity level based on the score
  const getIntensityLevel = (score: number) => {
    if (score >= 20) return 5 // Super hot
    if (score >= 15) return 4 // Very hot
    if (score >= 10) return 3 // Hot
    if (score >= 5) return 2 // Warm
    return 1 // Mild
  }

  const intensityLevel = getIntensityLevel(score)

  // Get color classes based on intensity
  const getColorClasses = (level: number) => {
    switch (level) {
      case 5:
        return "bg-gradient-to-r from-red-500 to-orange-500 text-white animate-pulse"
      case 4:
        return "bg-red-500 text-white"
      case 3:
        return "bg-orange-500 text-white"
      case 2:
        return "bg-orange-400 text-white"
      default:
        return "bg-orange-300 text-orange-800"
    }
  }

  const colorClasses = getColorClasses(intensityLevel)
  const displayScore = Math.round(score * 10) / 10

  const badge = (
    <div
      className={cn(
        "flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-medium",
        colorClasses,
        className,
      )}
    >
      <Flame className={cn("h-3 w-3", intensityLevel >= 3 ? "text-white" : "text-orange-700")} />
      {showScore && <span>{displayScore}</span>}
    </div>
  )

  if (showTooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{badge}</TooltipTrigger>
          <TooltipContent>
            <p>Hotness Score: {displayScore}</p>
            <p className="text-xs text-gray-500">Based on views and engagement</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return badge
}
