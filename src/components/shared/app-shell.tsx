"use client";

import { Footer } from "@/components/shared/footer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 w-full">{children}</main>
      <Footer />
    </div>
  );
}
