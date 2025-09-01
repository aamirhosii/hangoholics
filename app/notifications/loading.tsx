import Header from "@/components/header"

export default function NotificationsLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header isLoggedIn={false} />

      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-8 w-32 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="bg-white rounded-lg shadow">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start p-4 border-b border-gray-100">
                <div className="h-10 w-10 rounded-full bg-gray-200 animate-pulse mr-4"></div>
                <div className="flex-1">
                  <div className="h-5 w-1/3 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-4 w-2/3 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-3 w-1/4 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
