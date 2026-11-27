import { getRedirectPath } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const role = await getRedirectPath()
  redirect(`${role}`)
}
