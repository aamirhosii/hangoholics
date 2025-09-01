import type { Metadata } from "next"
import AboutUsClientPage from "./AboutUsClientPage"

export const metadata: Metadata = {
  title: "About Us | Hangoholics",
  description: "Learn more about Hangoholics - the platform for connecting and planning social gatherings",
}

export default function AboutUsPage() {
  return <AboutUsClientPage />
}
