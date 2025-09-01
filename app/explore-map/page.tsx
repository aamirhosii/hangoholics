import { ExploreMapClient } from "./explore-map-client"

export const metadata = {
  title: "Explore Plans Map | Plan Dropper",
  description: "Discover plans near you on an interactive map",
}

export default function ExploreMapPage() {
  return (
    <div className="h-[100dvh] w-full relative overflow-hidden">
      <ExploreMapClient />
    </div>
  )
}
