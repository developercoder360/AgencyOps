import * as React from "react"
import { QaDashboardClient } from "@/components/qa/qa-dashboard-client"
import { Skeleton } from "@/components/ui/skeleton"

export default function QaDashboardPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-80 w-full lg:col-span-12" />
            <Skeleton className="h-72 w-full lg:col-span-5" />
            <Skeleton className="h-72 w-full lg:col-span-7" />
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <QaDashboardClient />
    </React.Suspense>
  )
}
