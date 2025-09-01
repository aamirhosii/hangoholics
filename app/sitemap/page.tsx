import Link from "next/link"

export default function SitemapPage() {
  const siteStructure = [
    {
      name: "Main Pages",
      links: [
        { name: "Home", path: "/" },
        { name: "About Us", path: "/about" },
        { name: "Contact Us", path: "/contact" },
        { name: "Explore Map", path: "/explore-map" },
      ],
    },
    {
      name: "User Account",
      links: [
        { name: "Profile", path: "/profile" },
        { name: "Dashboard", path: "/dashboard" },
        { name: "My Plans", path: "/my-plans" },
        { name: "Notifications", path: "/notifications" },
        { name: "Inbox", path: "/inbox" },
      ],
    },
    {
      name: "Plan Discovery",
      links: [
        { name: "Feed", path: "/feed" },
        { name: "Hot Plans", path: "/hot-plans" },
        { name: "Following Feed", path: "/feed" },
      ],
    },
    {
      name: "Legal",
      links: [
        { name: "Privacy Policy", path: "/privacy-policy" },
        { name: "Terms of Use", path: "/terms-of-use" },
      ],
    },
    {
      name: "Admin",
      links: [
        { name: "Admin Dashboard", path: "/admin" },
        { name: "User Management", path: "/admin/users" },
        { name: "Plan Management", path: "/admin/plans" },
        { name: "Analytics", path: "/admin/analytics" },
        { name: "Settings", path: "/admin/settings" },
        { name: "Hotness Settings", path: "/admin/hotness" },
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#483D5F] py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold text-white text-center">Website Sitemap</h1>
          <p className="mt-4 text-white/80 text-center max-w-2xl mx-auto">
            A complete overview of all pages available on the Hang platform
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {siteStructure.map((section) => (
            <div key={section.name} className="bg-white rounded-lg shadow-md p-6 border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-4">{section.name}</h2>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.path}>
                    <Link
                      href={link.path}
                      className="text-[#483D5F] hover:text-[#FF4E9D] transition-colors flex items-center"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-gray-50 rounded-lg p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Sitemap Visualization</h2>
          <div className="overflow-auto">
            <div className="min-w-[800px]">
              <div className="flex justify-center mb-8">
                <div className="bg-[#483D5F] text-white px-4 py-2 rounded-lg font-medium">Home</div>
              </div>

              <div className="flex justify-center">
                <div className="h-8 w-px bg-gray-300"></div>
              </div>

              <div className="flex justify-center mb-8">
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-[#483D5F]/80 text-white px-3 py-1 rounded-lg text-sm">About</div>
                  <div className="bg-[#483D5F]/80 text-white px-3 py-1 rounded-lg text-sm">Contact</div>
                  <div className="bg-[#483D5F]/80 text-white px-3 py-1 rounded-lg text-sm">Explore Map</div>
                  <div className="bg-[#FF4E9D] text-white px-3 py-1 rounded-lg text-sm">User Account</div>
                </div>
              </div>

              <div className="flex justify-between">
                <div className="w-1/4 flex flex-col items-center">
                  <div className="h-8 w-px bg-gray-300"></div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-lg text-sm">Legal Pages</div>
                </div>
                <div className="w-1/4 flex flex-col items-center">
                  <div className="h-8 w-px bg-gray-300"></div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-lg text-sm">Admin</div>
                </div>
                <div className="w-1/4 flex flex-col items-center">
                  <div className="h-8 w-px bg-gray-300"></div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-lg text-sm">Plans</div>
                </div>
                <div className="w-1/4 flex flex-col items-center">
                  <div className="h-8 w-px bg-gray-300"></div>
                  <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-lg text-sm">User Features</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
