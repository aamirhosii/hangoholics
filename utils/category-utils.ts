/**
 * Normalizes a category string to a standardized format
 */
export function normalizeCategory(category: string | null): string {
  if (!category) return "Other"

  const categoryMap: Record<string, string> = {
    food: "Food",
    "food & drink": "Food",
    dining: "Food",
    sports: "Sports",
    sport: "Sports",
    athletic: "Sports",
    fitness: "Sports",
    entertainment: "Entertainment",
    music: "Entertainment",
    concert: "Entertainment",
    movie: "Entertainment",
    theater: "Entertainment",
    social: "Social",
    party: "Social",
    gathering: "Social",
    meetup: "Social",
    education: "Education",
    learning: "Education",
    study: "Education",
    workshop: "Education",
    seminar: "Education",
    business: "Business",
    work: "Business",
    networking: "Business",
    professional: "Business",
    travel: "Travel",
    trip: "Travel",
    adventure: "Travel",
    tourism: "Travel",
    "video games": "Video Games",
    gaming: "Video Games",
    games: "Video Games",
    esports: "Video Games",
    outdoors: "Outdoors",
    hiking: "Outdoors",
    camping: "Outdoors",
    nature: "Outdoors",
    arts: "Arts & Culture",
    culture: "Arts & Culture",
    art: "Arts & Culture",
    exhibition: "Arts & Culture",
    museum: "Arts & Culture",
    nightlife: "Nightlife",
    club: "Nightlife",
    bar: "Nightlife",
    wellness: "Health & Wellness",
    health: "Health & Wellness",
    yoga: "Health & Wellness",
    meditation: "Health & Wellness",
    technology: "Technology",
    tech: "Technology",
    coding: "Technology",
    community: "Community",
    volunteer: "Community",
    charity: "Community",
  }

  const lowerCategory = category.toLowerCase()
  return categoryMap[lowerCategory] || "Other"
}

/**
 * Gets category-specific styling
 */
export function getCategoryStyle(category: string) {
  const normalizedCategory = normalizeCategory(category)

  const styleMap: Record<string, { color: string; emoji: string }> = {
    Food: { color: "#F59E0B", emoji: "🍔" }, // amber-500
    Sports: { color: "#3B82F6", emoji: "🏀" }, // blue-500
    Entertainment: { color: "#EC4899", emoji: "🎵" }, // pink-500
    Social: { color: "#10B981", emoji: "🎉" }, // green-500
    Education: { color: "#6366F1", emoji: "📚" }, // indigo-500
    Business: { color: "#64748B", emoji: "💼" }, // slate-500
    Travel: { color: "#10B981", emoji: "✈️" }, // emerald-500
    "Video Games": { color: "#06B6D4", emoji: "🎮" }, // cyan-500
    Outdoors: { color: "#84CC16", emoji: "🏞️" }, // lime-500
    "Arts & Culture": { color: "#F43F5E", emoji: "🎨" }, // rose-500
    Nightlife: { color: "#0EA5E9", emoji: "🌃" }, // sky-500
    "Health & Wellness": { color: "#14B8A6", emoji: "🧘" }, // teal-500
    Technology: { color: "#2563EB", emoji: "💻" }, // blue-600
    Community: { color: "#F97316", emoji: "👥" }, // orange-500
    Other: { color: "#9CA3AF", emoji: "📌" }, // gray-400
  }

  return styleMap[normalizedCategory] || { color: "#9CA3AF", emoji: "📌" }
}
