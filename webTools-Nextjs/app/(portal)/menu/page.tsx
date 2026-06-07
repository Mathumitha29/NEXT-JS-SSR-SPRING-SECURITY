import { Suspense } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/apiClient";
import LoadingSkeleton from "@/components/LoadingSkeleton";

interface MenuItem {
  id: number;
  label: string;
  path: string;
}

async function MenuContent() {
  let items: MenuItem[] = [];
  let error: string | null = null;

  try {
    items = await apiFetch<MenuItem[]>("/api/menu");
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load menu";
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.path}
          className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <p className="font-medium text-blue-600">{item.label}</p>
          <p className="mt-1 text-xs text-gray-400">{item.path}</p>
        </Link>
      ))}
    </div>
  );
}

export default function MenuPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Menu</h1>
        <p className="mt-1 text-sm text-gray-500">Available navigation items</p>
      </div>
      <Suspense fallback={<LoadingSkeleton rows={4} />}>
        <MenuContent />
      </Suspense>
    </div>
  );
}
