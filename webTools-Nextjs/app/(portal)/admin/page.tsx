import { Suspense } from "react";
import { apiFetch } from "@/lib/apiClient";
import LoadingSkeleton from "@/components/LoadingSkeleton";

interface AdminDetail {
  id: number;
  title: string;
  description: string;
}

interface AdminDetailsResponse {
  section: string;
  data: AdminDetail[];
}

async function AdminContent() {
  let details: AdminDetailsResponse | null = null;
  let error: string | null = null;

  try {
    details = await apiFetch<AdminDetailsResponse>("/api/adminDetails");
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load admin details";
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {details?.data.map((item) => (
        <div
          key={item.id}
          className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
        >
          <h3 className="font-semibold text-gray-900">{item.title}</h3>
          <p className="mt-1 text-sm text-gray-500">{item.description}</p>
        </div>
      ))}
    </div>
  );
}

export default function AdminPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="mt-1 text-sm text-gray-500">
          Administrative settings and data
        </p>
      </div>
      <Suspense fallback={<LoadingSkeleton rows={3} />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}
