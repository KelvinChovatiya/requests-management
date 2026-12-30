import { Suspense } from "react";
import { RequestDetailView } from "@/components/RequestDetailView";

export default function RequestDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 px-4 py-12 text-center text-sm text-gray-500">
          Loading request...
        </div>
      }
    >
      <RequestDetailView />
    </Suspense>
  );
}
