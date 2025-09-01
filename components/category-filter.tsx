"use client"

import { Button } from "@/components/ui/button"

interface CategoryFilterProps {
  selectedCategory: string | null
  onSelectCategory: (category: string | null) => void
}

const CATEGORIES = [
  { id: "all", name: "All", emoji: "🌟" },
  { id: "Food", name: "Food", emoji: "🍔" },
  { id: "Sports", name: "Sports", emoji: "🏀" },
  { id: "Entertainment", name: "Entertainment", emoji: "🎵" },
  { id: "Social", name: "Social", emoji: "🎉" },
  { id: "Education", name: "Education", emoji: "📚" },
  { id: "Business", name: "Business", emoji: "💼" },
  { id: "Travel", name: "Travel", emoji: "✈️" },
  { id: "Video Games", name: "Video Games", emoji: "🎮" },
  { id: "Other", name: "Other", emoji: "📌" },
]

export default function CategoryFilter({ selectedCategory, onSelectCategory }: CategoryFilterProps) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-medium text-gray-500 mb-3">Filter by Category</h3>
      <div className="overflow-x-auto no-scrollbar pb-2">
        <div className="flex gap-2 min-w-max px-1">
          {CATEGORIES.map((category) => (
            <Button
              key={category.id}
              variant={selectedCategory === (category.id === "all" ? null : category.id) ? "default" : "outline"}
              size="sm"
              onClick={() => onSelectCategory(category.id === "all" ? null : category.id)}
              className={`
            ${
              (selectedCategory === null && category.id === "all") || selectedCategory === category.id
                ? "bg-blue-800 hover:bg-blue-700 text-white"
                : "border-2 border-gray-200 text-gray-700 hover:bg-gray-50"
            }
            rounded-full flex items-center justify-center h-9 whitespace-nowrap
          `}
            >
              <span className="mr-1">{category.emoji}</span> {category.name}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
