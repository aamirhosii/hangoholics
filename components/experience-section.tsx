import Image from "next/image"
import { Button } from "@/components/ui/button"

export default function ExperienceSection() {
  return (
    <div className="w-full max-w-7xl mx-auto py-16 px-4 sm:px-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <div>
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wider">Mobile App</span>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mt-2 mb-4">Take Hang With You Everywhere</h2>

          <p className="text-gray-600 mb-6">
            Experience the full power of Hang on the go with our mobile app. Plan meetups, discover events, and connect
            with friends anytime, anywhere. Available now on the App Store.
          </p>

          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-3xl font-bold text-gray-800 mb-2">100+</h3>
              <p className="text-gray-600">Unique features designed for mobile experience</p>
            </div>
            <div>
              <h3 className="text-3xl font-bold text-gray-800 mb-2">4.8★</h3>
              <p className="text-gray-600">Average rating from thousands of happy users</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <a href="#" className="inline-block">
              <Image
                src="/app-store-badge.png"
                alt="Download on the App Store"
                width={200}
                height={60}
                className="h-[60px] w-auto"
              />
            </a>
            <Button variant="outline" className="border-[#cdb4e0] hover:bg-[#f5f0fa] text-[#3e3446]">
              Learn More <span className="ml-1">→</span>
            </Button>
          </div>
        </div>

        <div className="relative h-[500px] rounded-xl overflow-hidden shadow-lg bg-gradient-to-br from-[#f8f5fb] to-[#e3d9f0] flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-tr from-[#3e3446]/5 to-transparent z-10"></div>
          <Image
            src="/iphone-app-mockup.png"
            alt="Hang mobile app on iPhone"
            width={300}
            height={400}
            className="object-contain z-20 drop-shadow-2xl"
            priority
          />
        </div>
      </div>
    </div>
  )
}
