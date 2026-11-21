import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import Header from "@/components/shared/header/header";
import { requireAuthAndRoles } from "@/lib/session";

export default async function ScientistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAuthAndRoles("scientist");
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
