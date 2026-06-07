import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Safety net in addition to middleware
  if (!session) {
    redirect("/api/auth/signin");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar role={session.user?.role ?? null} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar user={session.user} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
