"use client"

import { useState, useEffect } from "react"
import { X, ArrowRight, MapPin, Calendar, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClientSupabaseClient } from "@/lib/supabase"

export default function OnboardingTour() {
  const [showTour, setShowTour] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClientSupabaseClient()

  // Check if user is new and needs onboarding
  useEffect(() => {
    const checkUserOnboarding = async () => {
      const { data: session } = await supabase.auth.getSession()

      if (session?.session?.user?.id) {
        setUserId(session.session.user.id)

        // Check if user has completed onboarding
        const { data } = await supabase
          .from("users")
          .select("onboarding_completed")
          .eq("id", session.session.user.id)
          .single()

        if (data && !data.onboarding_completed) {
          setShowTour(true)
        }
      }
    }

    checkUserOnboarding()
  }, [supabase])

  // Complete onboarding
  const completeTour = async () => {
    if (userId) {
      await supabase.from("users").update({ onboarding_completed: true }).eq("id", userId)
    }
    setShowTour(false)
  }

  // Skip tour
  const skipTour = async () => {
    await completeTour()
  }

  // Next step
  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1)
    } else {
      completeTour()
    }
  }

  if (!showTour) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold">Welcome to Plan Dropper!</h3>
            <Button variant="ghost" size="sm" onClick={skipTour} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          </div>

          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-4 flex items-center">
                <Calendar className="h-10 w-10 text-blue-600 mr-4" />
                <div>
                  <h4 className="font-medium text-blue-800">Create Plans</h4>
                  <p className="text-sm text-blue-700">Create and share plans with friends or the community.</p>
                </div>
              </div>
              <p className="text-gray-600">
                Plan Dropper helps you organize social activities and find people with similar interests.
              </p>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="bg-green-50 rounded-lg p-4 flex items-center">
                <MapPin className="h-10 w-10 text-green-600 mr-4" />
                <div>
                  <h4 className="font-medium text-green-800">Discover Nearby</h4>
                  <p className="text-sm text-green-700">Find plans happening near you on the map.</p>
                </div>
              </div>
              <p className="text-gray-600">
                Use the Explore Map feature to see what's happening in your area and join events.
              </p>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="bg-purple-50 rounded-lg p-4 flex items-center">
                <Users className="h-10 w-10 text-purple-600 mr-4" />
                <div>
                  <h4 className="font-medium text-purple-800">Connect</h4>
                  <p className="text-sm text-purple-700">Follow people and join their plans.</p>
                </div>
              </div>
              <p className="text-gray-600">
                Build your network by following people with similar interests and joining their events.
              </p>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="bg-amber-50 rounded-lg p-4 text-center py-8">
                <h4 className="font-bold text-amber-800 text-xl mb-2">You're all set!</h4>
                <p className="text-amber-700">Start by exploring plans or creating your own.</p>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 p-4 flex justify-between">
          <div className="flex space-x-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-2 w-2 rounded-full ${step === currentStep ? "bg-blue-600" : "bg-gray-300"}`}
              />
            ))}
          </div>
          <div className="space-x-2">
            <Button variant="outline" onClick={skipTour}>
              Skip
            </Button>
            <Button onClick={nextStep}>
              {currentStep < 4 ? (
                <>
                  Next <ArrowRight className="ml-2 h-4 w-4" />
                </>
              ) : (
                "Get Started"
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
