import type { Metadata } from "next"
import ContactClientPage from "./ContactClientPage"

export const metadata: Metadata = {
  title: "Contact Us | Hangoholics",
  description: "Get in touch with the Hangoholics team for questions, feedback, or support",
}

export default function ContactPage() {
  return <ContactClientPage />
}
