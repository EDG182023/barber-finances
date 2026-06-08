import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/db/queries"

export default async function RootPage() {
  const user = await getCurrentUser()
  if (user) redirect("/dashboard")
  redirect("/auth/login")
}
