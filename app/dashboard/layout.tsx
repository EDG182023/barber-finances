import { redirect } from "next/navigation"
import { getCurrentProfile, getBarbershop } from "@/lib/db/queries"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getCurrentProfile()
  if (!profile) redirect("/auth/login")
  if (!profile.barbershop_id) redirect("/onboarding")

  const barbershop = await getBarbershop()

  return (
    <SidebarProvider>
      <AppSidebar barbershop={barbershop} profile={profile} />
      <SidebarInset>
        <main className="flex flex-col min-h-screen">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
