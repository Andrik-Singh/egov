import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import Header from "@/components/shared/header/header";
import { requireAuthAndRoles } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function LabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAuthAndRoles("lab");
  } catch {
    redirect("/login");
  }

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
