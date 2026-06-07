import { auth } from "@/lib/auth";
import RoleBadge from "@/components/RoleBadge";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Welcome back, {session?.user?.name}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Name
          </p>
          <p className="mt-1 text-lg font-semibold text-gray-900">
            {session?.user?.name ?? "—"}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Email
          </p>
          <p className="mt-1 text-lg font-semibold text-gray-900 break-all">
            {session?.user?.email ?? "—"}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Role
          </p>
          <div className="mt-2">
            <RoleBadge role={session?.user?.role ?? null} />
          </div>
        </div>
      </div>
    </div>
  );
}
