"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { MapPin, Grid3X3, List, Search, Calendar, ArrowLeft } from "lucide-react"

// Sample categories - you can replace with your actual categories
const categories = [
  { name: "All", icon: <span>🌍</span> },
  { name: "Food & Drink", icon: <span>🍔</span> },
  { name: "Sports", icon: <span>⚽</span> },
  { name: "Music", icon: <span>🎵</span> },
  { name: "Arts", icon: <span>🎨</span> },
  { name: "Outdoors", icon: <span>🏞️</span> },
  { name: "Nightlife", icon: <span>🌃</span> },
  { name: "Games", icon: <span>🎮</span> },
  { name: "Learning", icon: <span>📚</span> },
  { name: "Business", icon: <span>💼</span> },
  { name: "Wellness", icon: <span>🧘</span> },
  { name: "Technology", icon: <span>💻</span> },
  { name: "Community", icon: <span>👥</span> },
]

const getCategoryEmoji = (category) => {
  const categoryObj = categories.find((cat) => cat.name === category)
  return categoryObj ? categoryObj.icon : null
}

export default function BrowseClient() {
  const router = useRouter()
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedCategory, setSelectedCategory] = useState(null)

  // Mock data for plans
  const plans = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    title: `Plan ${i + 1}`,
    description: "This is a sample plan description that gives you an idea of what this plan is about.",
    location: "Sample Location",
    date: new Date(Date.now() + Math.random() * 10 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    category: categories[Math.floor(Math.random() * categories.length)].name,
    image: `/vibrant-social-gathering.png`,
  }))

  const filteredPlans = selectedCategory ? plans.filter((plan) => plan.category === selectedCategory) : plans

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.push("/explore")} className="mr-2">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">Browse Plans</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => setViewMode("grid")}
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>

            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>

            <Button variant="outline" className="flex items-center gap-2" onClick={() => router.push("/explore-map")}>
              <MapPin className="h-4 w-4" />
              <span className="hidden sm:inline">Map</span>
            </Button>
          </div>
        </div>

        <div className="mb-8 overflow-x-auto no-scrollbar">
          <div className="flex gap-2 snap-x snap-mandatory w-full px-1 pb-2">
            {categories.map((category) => (
              <div key={category.name} className="snap-start shrink-0">
                <button
                  onClick={() => setSelectedCategory(category.name === "All" ? null : category.name)}
                  className={`
                    px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap
                    ${
                      selectedCategory === category.name || (category.name === "All" && !selectedCategory)
                        ? "bg-purple-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }
                  `}
                >
                  {getCategoryEmoji(category.name)} {category.name}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Filters sidebar */}
          <div className="w-full md:w-64 space-y-4">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium mb-3">Search</h3>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input placeholder="Search plans..." className="pl-8" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium mb-3">Categories</h3>
                <div className="space-y-2">
                  {categories.slice(1, 7).map((category) => (
                    <div key={category.name} className="flex items-center">
                      <input type="checkbox" id={`cat-${category.name}`} className="mr-2" />
                      <label htmlFor={`cat-${category.name}`} className="text-sm">
                        {category.name}
                      </label>
                    </div>
                  ))}
                  <Button variant="link" className="text-xs p-0 h-auto">
                    Show more
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium mb-3">Date</h3>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <input type="radio" id="date-any" name="date" className="mr-2" defaultChecked />
                    <label htmlFor="date-any" className="text-sm">
                      Any time
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="date-today" name="date" className="mr-2" />
                    <label htmlFor="date-today" className="text-sm">
                      Today
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="date-tomorrow" name="date" className="mr-2" />
                    <label htmlFor="date-tomorrow" className="text-sm">
                      Tomorrow
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="date-week" name="date" className="mr-2" />
                    <label htmlFor="date-week" className="text-sm">
                      This week
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="date-weekend" name="date" className="mr-2" />
                    <label htmlFor="date-weekend" className="text-sm">
                      This weekend
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="date-custom" name="date" className="mr-2" />
                    <label htmlFor="date-custom" className="text-sm">
                      Custom
                    </label>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium mb-3">Distance</h3>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <input type="radio" id="dist-any" name="distance" className="mr-2" defaultChecked />
                    <label htmlFor="dist-any" className="text-sm">
                      Any distance
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="dist-1" name="distance" className="mr-2" />
                    <label htmlFor="dist-1" className="text-sm">
                      Within 1 mile
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="dist-5" name="distance" className="mr-2" />
                    <label htmlFor="dist-5" className="text-sm">
                      Within 5 miles
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="dist-10" name="distance" className="mr-2" />
                    <label htmlFor="dist-10" className="text-sm">
                      Within 10 miles
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input type="radio" id="dist-25" name="distance" className="mr-2" />
                    <label htmlFor="dist-25" className="text-sm">
                      Within 25 miles
                    </label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Plans grid/list */}
          <div className="flex-1">
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPlans.map((plan) => (
                  <Card key={plan.id} className="overflow-hidden hover:shadow-md transition-shadow">
                    <div className="aspect-video relative">
                      <img
                        src={plan.image || "/placeholder.svg"}
                        alt={plan.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2 bg-white/90 text-xs font-medium px-2 py-1 rounded">
                        {plan.category}
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-1">{plan.title}</h3>
                      <div className="flex items-center text-gray-500 text-sm mb-2">
                        <Calendar className="h-3 w-3 mr-1" />
                        {plan.date}
                      </div>
                      <div className="flex items-center text-gray-500 text-sm">
                        <MapPin className="h-3 w-3 mr-1" />
                        {plan.location}
                      </div>
                    </CardContent>
                    <CardFooter className="px-4 py-3 border-t border-gray-100 flex justify-between">
                      <Button variant="ghost" size="sm">
                        View Details
                      </Button>
                      <Button variant="outline" size="sm">
                        Join
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPlans.map((plan) => (
                  <Card key={plan.id} className="overflow-hidden hover:shadow-md transition-shadow">
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-48 h-32 md:h-auto">
                        <img
                          src={plan.image || "/placeholder.svg"}
                          alt={plan.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg mb-1">{plan.title}</h3>
                            <div className="flex items-center text-gray-500 text-sm mb-1">
                              <Calendar className="h-3 w-3 mr-1" />
                              {plan.date}
                            </div>
                            <div className="flex items-center text-gray-500 text-sm mb-2">
                              <MapPin className="h-3 w-3 mr-1" />
                              {plan.location}
                            </div>
                          </div>
                          <span className="bg-gray-100 text-xs font-medium px-2 py-1 rounded">{plan.category}</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{plan.description}</p>
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            View Details
                          </Button>
                          <Button variant="outline" size="sm">
                            Join
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
