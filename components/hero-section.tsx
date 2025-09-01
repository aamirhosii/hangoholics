"use client"

import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import SignInForm from "@/components/sign-in-form"
import ClientAuthCheck from "@/components/client-auth-check"

export default function HeroSection() {
  const router = useRouter()
  const [showSignUpDialog, setShowSignUpDialog] = useState(false)

  return (
    <div className="w-full max-w-6xl mx-auto py-6 md:py-0 h-auto md:h-[calc(100vh-4rem)] flex items-center">
      <div className="hero-bg rounded-lg md:rounded-xl overflow-hidden bg-[#3e3446] h-full flex items-center">
        <div className="p-6 md:p-16 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div>
              <h1 className="text-3xl md:text-5xl font-medium text-white mb-4 tracking-wide leading-tight font-cormorant">
                Elevate Your Social Life with Hangoholics
              </h1>

              <p className="text-base md:text-lg text-white/90 mb-6 md:mb-8 leading-relaxed max-w-lg font-sans font-light">
                Discover the joy of spontaneous meetups and planned gatherings with Hang. Connect with friends and
                embark on new adventures, all in one convenient app.
              </p>

              <div className="flex flex-wrap gap-3 button-group mb-3">
                <ClientAuthCheck
                  fallback={
                    <Button
                      className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-normal px-4 md:px-6 py-2 text-base rounded-lg hero-button overflow-hidden h-10 md:h-12 w-full sm:w-auto"
                      onClick={() => router.push("/about-us")}
                    >
                      About Us
                    </Button>
                  }
                >
                  <div className="flex gap-3 w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="bg-[#333333] hover:bg-[#444444] text-white rounded-md px-4 md:px-6 transition-all border border-white/20 h-10 md:h-12 w-full sm:w-auto"
                      onClick={() => router.push("/dashboard")}
                    >
                      <svg
                        className="h-5 w-5 mr-2"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                      </svg>
                      Dashboard
                    </Button>
                  </div>
                </ClientAuthCheck>
              </div>
            </div>

            <div className="relative h-[200px] sm:h-[250px] md:h-[400px] w-full rounded-lg overflow-hidden shadow-2xl mt-4 md:mt-0">
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent z-10"></div>
              <Image
                src="/vibrant-social-gathering.png"
                alt="Friends enjoying social activities together"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
                className="object-cover object-center"
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.src = "/cartoon-friends-meeting.png"
                  target.onerror = null
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showSignUpDialog} onOpenChange={setShowSignUpDialog}>
        <DialogContent className="bg-white border-gray-200 rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-gray-800">Create an Account</DialogTitle>
            <DialogDescription className="text-gray-500">Sign up to create and share your plans</DialogDescription>
          </DialogHeader>
          <SignInForm defaultTab="signup" />
        </DialogContent>
      </Dialog>
    </div>
  )
}
