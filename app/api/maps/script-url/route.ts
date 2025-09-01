import { NextResponse } from "next/server"

export async function GET() {
  // Return an empty JavaScript file since we're not using Google Maps anymore
  return new NextResponse("// OpenStreetMap is used instead of Google Maps", {
    status: 200,
    headers: {
      "Content-Type": "application/javascript",
    },
  })
}
