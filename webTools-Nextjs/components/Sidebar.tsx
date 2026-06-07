import Link from "next/link";

interface NavItem {
  label: string;
  path: string;
  roles: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard",    path: "/dashboard",   roles: ["Admin", "Viewer"] },
  { label: "Menu",         path: "/menu",         roles: ["Admin", "Viewer"] },
  { label: "Profile",      path: "/profile",      roles: ["Admin", "Viewer"] },
  { label: "Admin Panel",  path: "/admin",        roles: ["Admin"] },
  { label: "View Details", path: "/view",         roles: ["Viewer"] },
  { label: "API Tester",   path: "/api-tester",   roles: ["Admin", "Viewer"] },
];

interface SidebarProps {
  role: string | null;
}

export default function Sidebar({ role }: SidebarProps) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => role !== null && item.roles.includes(role),
  );

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-gray-200 bg-white">
      <div className="flex h-14 items-center border-b border-gray-200 px-5">
        <span className="text-base font-bold text-blue-600">WebTools</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {visibleItems.map((item) => (
            <li key={item.path}>
              <Link
                href={item.path}
                className="flex items-center rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
