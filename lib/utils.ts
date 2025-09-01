import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Add a utility function to get the base URL without environment variables
export function getBaseUrl() {
  // In production, use the deployed URL
  if (process.env.NODE_ENV === "production") {
    return "https://plan-dropper.vercel.app"
  }
  // In development, use localhost
  return "http://localhost:3000"
}
