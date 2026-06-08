"use server"
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { MercadoPagoConfig, PreApproval } from "mercadopago"

const mp = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN!,
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, data } = body

    if (type === "subscription_preapproval") {
      const subscriptionId = data?.id
      if (!subscriptionId) return NextResponse.json({ ok: true })

      const preApproval = new PreApproval(mp)
      const subscription = await preApproval.get({ id: subscriptionId })

      const supabase = await createClient()

      let planStatus: "active" | "inactive" | "past_due" = "inactive"
      if (subscription.status === "authorized") planStatus = "active"
      else if (subscription.status === "paused") planStatus = "past_due"

      await supabase
        .from("barbershops")
        .update({
          plan_status: planStatus,
          mercadopago_subscription_id: subscriptionId,
        })
        .eq("mercadopago_subscription_id", subscriptionId)
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("[v0] Webhook error:", err)
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 })
  }
}
