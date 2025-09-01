import type { Metadata } from "next"
import ExploreClient from "./explore-client"

export const metadata: Metadata = {
  title: "Explore Plans | Hang",
  description: "Discover plans in your area through map view or browse by category",
}

export default function ExplorePage() {
  return <ExploreClient />
}
