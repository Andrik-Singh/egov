import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scientist Reports",
};

export default function ScientistReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
