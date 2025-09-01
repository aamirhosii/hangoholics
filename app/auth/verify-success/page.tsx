import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CheckCircle2 } from "lucide-react"

export default function VerifySuccessPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white rounded-lg shadow-md p-6 sm:p-8 text-center">
        <div className="flex justify-center mb-4 sm:mb-6">
          <div className="h-12 w-12 sm:h-16 sm:w-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 sm:h-10 sm:w-10 text-green-500" />
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Email Verified!</h1>
        <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">
          Your email has been successfully verified. You can now sign in to your account.
        </p>

        <div className="flex flex-col gap-3">
          <Link href="/">
            <Button className="w-full bg-pink-500 hover:bg-pink-600 text-white text-sm sm:text-base py-2">
              Go to Home Page
            </Button>
          </Link>

          <Link href="/?signin=true">
            <Button
              variant="outline"
              className="w-full border-pink-200 text-pink-600 hover:bg-pink-50 text-sm sm:text-base py-2"
            >
              Sign In
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
