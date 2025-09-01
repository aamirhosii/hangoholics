"use client"

import { useState } from "react"

export default function SiteStructureVisualization() {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    main: true,
    user: false,
    plans: false,
    admin: false,
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Site Structure</h2>

      <div className="overflow-auto">
        <div className="min-w-[800px] min-h-[400px]">
          {/* Root node */}
          <div className="flex justify-center mb-4">
            <div className="bg-[#483D5F] text-white px-6 py-3 rounded-lg font-medium cursor-pointer hover:bg-[#483D5F]/90 transition-colors">
              Home Page
            </div>
          </div>

          {/* Connector */}
          <div className="flex justify-center">
            <div className="h-8 w-px bg-gray-300"></div>
          </div>

          {/* Main navigation level */}
          <div className="flex justify-center mb-8">
            <div className="grid grid-cols-5 gap-4">
              <div
                className="bg-[#483D5F]/80 text-white px-4 py-2 rounded-lg text-sm cursor-pointer hover:bg-[#483D5F]/70 transition-colors"
                onClick={() => toggleSection("main")}
              >
                About Us
              </div>
              <div className="bg-[#483D5F]/80 text-white px-4 py-2 rounded-lg text-sm cursor-pointer hover:bg-[#483D5F]/70 transition-colors">
                Contact Us
              </div>
              <div
                className="bg-[#483D5F]/80 text-white px-4 py-2 rounded-lg text-sm cursor-pointer hover:bg-[#483D5F]/70 transition-colors"
                onClick={() => toggleSection("plans")}
              >
                Plan Links
              </div>
              <div
                className="bg-[#FF4E9D] text-white px-4 py-2 rounded-lg text-sm cursor-pointer hover:bg-[#FF4E9D]/90 transition-colors"
                onClick={() => toggleSection("user")}
              >
                User Account
              </div>
              <div
                className="bg-[#483D5F]/80 text-white px-4 py-2 rounded-lg text-sm cursor-pointer hover:bg-[#483D5F]/70 transition-colors"
                onClick={() => toggleSection("admin")}
              >
                Admin
              </div>
            </div>
          </div>

          {/* Expanded sections */}
          {expandedSections.user && (
            <div className="mb-8">
              <div className="flex justify-center">
                <div className="h-8 w-px bg-gray-300"></div>
              </div>
              <div className="flex justify-center">
                <div className="grid grid-cols-5 gap-3">
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Profile</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Dashboard</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">My Plans</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Inbox</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Notifications</div>
                </div>
              </div>
            </div>
          )}

          {expandedSections.plans && (
            <div className="mb-8">
              <div className="flex justify-center">
                <div className="h-8 w-px bg-gray-300"></div>
              </div>
              <div className="flex justify-center">
                <div className="grid grid-cols-4 gap-3">
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Explore Map</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Hot Plans</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Feed</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Following Feed</div>
                </div>
              </div>
            </div>
          )}

          {expandedSections.admin && (
            <div className="mb-8">
              <div className="flex justify-center">
                <div className="h-8 w-px bg-gray-300"></div>
              </div>
              <div className="flex justify-center">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">User Management</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Plan Management</div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm">Analytics</div>
                </div>
              </div>
            </div>
          )}

          {/* Legal and other sections */}
          <div className="flex justify-between px-12">
            <div className="flex flex-col items-center">
              <div className="h-8 w-px bg-gray-300"></div>
              <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg text-sm">Privacy Policy</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="h-8 w-px bg-gray-300"></div>
              <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg text-sm">Terms of Use</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="h-8 w-px bg-gray-300"></div>
              <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg text-sm">Sitemap</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 text-sm text-gray-500">
        <p>Click on a section to expand/collapse its child pages</p>
      </div>
    </div>
  )
}
