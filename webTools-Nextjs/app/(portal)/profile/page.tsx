import { Suspense } from "react";
import { apiFetch } from "@/lib/apiClient";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import RoleBadge from "@/components/RoleBadge";

interface UserInfo {
  name: string;
  email: string;
  objectId: string;
  roles: string[];
}

async function ProfileContent() {
  let userInfo: UserInfo | null = null;
  let error: string | null = null;

  try {
    userInfo = await apiFetch<UserInfo>("/api/userInfo");
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load profile";
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-5 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Full Name
        </p>
        <p className="mt-1 text-gray-900">{userInfo?.name}</p>
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Email
        </p>
        <p className="mt-1 text-gray-900 break-all">{userInfo?.email}</p>
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Object ID
        </p>
        <p className="mt-1 font-mono text-sm text-gray-700">
          {userInfo?.objectId}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Roles
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {userInfo?.roles.map((role) => (
            <RoleBadge key={role} role={role} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">Your account information</p>
      </div>
      <Suspense fallback={<LoadingSkeleton rows={4} />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
