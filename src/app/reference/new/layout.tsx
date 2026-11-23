import { getRoles, getYourRoles, requireAuthAndRoles } from "@/lib/session"
import { redirect } from "next/navigation"

export default async function NewReferenceLayout({ children }: {
  children:React.ReactNode
}) {
  const currentRoles = await getYourRoles()
  const valid = currentRoles.includes('admin') || currentRoles.includes('scientist')
  if (!valid) redirect("/forbidden")
  return (
    <main>{children}</main>
  )
}
