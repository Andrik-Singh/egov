import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import { requireAuthAndRoles } from "@/lib/session";
import Header from "@/components/shared/header/header";

async function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 w-full container mx-auto px-4 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAuthAndRoles("admin");
  } catch (error) {
    console.error("Admin authorization failed:", error);
    redirect("/forbidden");
  }

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}
