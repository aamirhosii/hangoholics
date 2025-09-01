import type { Metadata } from "next"
import BrowseClientComponent from "./BrowseClientComponent"

export const metadata: Metadata = {
  title: "Past Plans | Hang",
  description: "Browse past plans and events that have already occurred",
}

export default function BrowsePage() {
  return <BrowseClientComponent />
}
