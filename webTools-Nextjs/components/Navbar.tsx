import type { Session } from "next-auth";
import { signOut } from "@/lib/auth";
import RoleBadge from "./RoleBadge";

interface NavbarProps {
  user: Session["user"];
}

async function handleSignOut() {
  "use server";
  await signOut({ redirectTo: "/api/auth/signin" });
}

export default function Navbar({ user }: NavbarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6 shadow-sm">
      <span className="text-sm font-semibold text-gray-700">
        WebTools Portal
      </span>

      <div className="flex items-center gap-4">
        <RoleBadge role={user?.role ?? null} />
        <span className="hidden text-sm text-gray-600 sm:block">
          {user?.name}
        </span>
        <form action={handleSignOut}>
          <button
            type="submit"
            className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
