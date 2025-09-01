"use client"

import { Button } from "@/components/ui/button"
import { Clock } from "lucide-react"
import { useRouter } from "next/navigation"

export default function ExploreClient() {
  const router = useRouter()

  return (
    <div>
      {/* Example Navigation - Replace with your actual navigation structure */}
      <div className="flex space-x-4">
        <Button variant="outline" onClick={() => router.push("/explore")}>
          Browse Plans
        </Button>
        <Button variant="outline" className="flex items-center gap-2" onClick={() => router.push("/explore/browse")}>
          <Clock className="h-4 w-4" />
          Past Plans
        </Button>
        {/* Add more navigation buttons here */}
      </div>

      {/* Rest of your explore page content */}
      <h1>Explore Page</h1>
      <p>This is the explore page content.</p>
    </div>
  )
}
