import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import Header from "@/components/shared/header/header";
import { getSession, requireAuthAndRoles } from "@/lib/session";

export default async function MyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    const session = await getSession();
    if (!session?.user) redirect("/login");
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
