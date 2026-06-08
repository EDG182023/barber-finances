import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const plan = searchParams.get("plan")
  const barbershop_id = searchParams.get("barbershop_id")

  if (!plan || !barbershop_id) {
    return NextResponse.redirect(new URL("/dashboard/billing?status=error", request.url))
  }

  const supabase = createServiceClient()
  await supabase
    .from("barbershops")
    .update({
      plan,
      plan_status: "active",
    })
    .eq("id", barbershop_id)

  return NextResponse.redirect(new URL("/dashboard/billing?status=success", request.url))
}
