import { Footer } from "@/components/shared";
import Header from "@/components/shared/header/header";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Reports",
};

export default function MyReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main>
      <Header />
      {children}
      <Footer/>
    </main>
  )
}
