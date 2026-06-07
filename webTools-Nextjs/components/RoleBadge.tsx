interface RoleBadgeProps {
  role: string | null;
}

const ROLE_STYLES: Record<string, string> = {
  Admin: "border-purple-200 bg-purple-100 text-purple-800",
  Viewer: "border-blue-200 bg-blue-100 text-blue-800",
};

export default function RoleBadge({ role }: RoleBadgeProps) {
  if (!role) {
    return (
      <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
        No Role
      </span>
    );
  }

  const styles =
    ROLE_STYLES[role] ?? "border-gray-200 bg-gray-100 text-gray-800";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      {role}
    </span>
  );
}
