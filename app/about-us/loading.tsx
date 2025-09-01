import { Skeleton } from "@/components/ui/skeleton"

export default function AboutUsLoading() {
  return (
    <div className="container max-w-5xl mx-auto py-12 px-4 md:px-6">
      <div className="space-y-16">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <Skeleton className="h-12 w-3/4 mx-auto" />
          <Skeleton className="h-6 w-full max-w-3xl mx-auto" />
        </div>

        {/* Our Story */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-[300px] w-full rounded-xl" />
        </div>

        {/* Our Mission */}
        <div className="bg-[#f8f5fb] p-8 rounded-xl">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <Skeleton className="h-8 w-40 mx-auto" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>

        {/* Our Values */}
        <div className="space-y-8">
          <Skeleton className="h-8 w-40 mx-auto" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-40 w-full rounded-xl" />
            ))}
          </div>
        </div>

        {/* Team */}
        <div className="space-y-8">
          <Skeleton className="h-8 w-40 mx-auto" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="text-center space-y-4">
                <Skeleton className="h-32 w-32 rounded-full mx-auto" />
                <Skeleton className="h-6 w-32 mx-auto" />
                <Skeleton className="h-4 w-24 mx-auto" />
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center space-y-6">
          <Skeleton className="h-8 w-64 mx-auto" />
          <Skeleton className="h-6 w-full max-w-2xl mx-auto" />
          <Skeleton className="h-12 w-32 mx-auto rounded-xl" />
        </div>
      </div>
    </div>
  )
}
