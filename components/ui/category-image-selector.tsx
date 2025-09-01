"use client"

import { cn } from "@/lib/utils"

interface CategoryImageSelectorProps {
  value: string
  onChange: (value: string) => void
  className?: string
}

const CATEGORIES = [
  { id: "Social", name: "Social", icon: "🎉", image: "/vibrant-city-gathering.png" },
  { id: "Sports", name: "Sports", icon: "⚽", image: "/diverse-athletes-in-motion.png" },
  { id: "Food", name: "Food", icon: "🍔", image: "/vibrant-market-eats.png" },
  {
    id: "Entertainment",
    name: "Entertainment",
    icon: "🎭",
    image: "/vibrant-city-festival.png",
  },
  {
    id: "Education",
    name: "Education",
    icon: "📚",
    image: "/diverse-minds-learning.png",
  },
  {
    id: "Business",
    name: "Business",
    icon: "💼",
    image: "/business-meeting-collaboration.png",
  },
  { id: "Travel", name: "Travel", icon: "✈️", image: "/placeholder.svg?key=j067d" },
  {
    id: "Video Games",
    name: "Video Games",
    icon: "🎮",
    image: "/placeholder.svg?key=0pn6q",
  },
  { id: "Other", name: "Other", icon: "✨", image: "/placeholder.svg?key=kamcc" },
]

export function CategoryImageSelector({ value, onChange, className }: CategoryImageSelectorProps) {
  return (
    <div className={cn("grid grid-cols-3 gap-2", className)}>
      {CATEGORIES.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onChange(category.id)}
          className={cn(
            "flex flex-col items-center justify-center p-2 rounded-lg border transition-all h-24",
            value === category.id
              ? "border-purple-500 bg-purple-50 text-purple-700"
              : "border-gray-200 hover:border-gray-300 bg-white",
          )}
        >
          <span className="text-2xl mb-1">{category.icon}</span>
          <span className="text-xs font-medium text-center">{category.name}</span>
        </button>
      ))}
    </div>
  )
}
