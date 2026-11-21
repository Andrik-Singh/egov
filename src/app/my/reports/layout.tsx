import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Reports",
};

export default function MyReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
