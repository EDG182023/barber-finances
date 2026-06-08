import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/server"
import { getCurrentProfile } from "@/lib/db/queries"

const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN

const PLAN_PRICES: Record<string, { amount: number; title: string }> = {
  basic: { amount: 4999, title: "EdgBarbers Básico" },
  pro: { amount: 9999, title: "EdgBarbers Pro" },
}

export async function POST(request: Request) {
  if (!MP_ACCESS_TOKEN) {
    return NextResponse.json({ error: "MP_ACCESS_TOKEN no configurado" }, { status: 500 })
  }

  const profile = await getCurrentProfile()
  if (!profile) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const { plan, barbershop_id } = await request.json()
  const planInfo = PLAN_PRICES[plan]

  if (!planInfo) {
    return NextResponse.json({ error: "Plan inválido" }, { status: 400 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://localhost:3000"

  try {
    // Create MercadoPago preference
    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        items: [
          {
            title: planInfo.title,
            quantity: 1,
            currency_id: "ARS",
            unit_price: planInfo.amount,
          },
        ],
        back_urls: {
          success: `${baseUrl}/api/billing/success?plan=${plan}&barbershop_id=${barbershop_id}`,
          failure: `${baseUrl}/dashboard/billing?status=failed`,
          pending: `${baseUrl}/dashboard/billing?status=pending`,
        },
        auto_return: "approved",
        external_reference: `${barbershop_id}:${plan}`,
        metadata: {
          barbershop_id,
          plan,
          user_id: profile.id,
        },
      }),
    })

    const data = await res.json()

    if (!data.init_point) {
      return NextResponse.json({ error: "Error al crear preferencia", details: data }, { status: 500 })
    }

    return NextResponse.json({ init_point: data.init_point })
  } catch (err) {
    return NextResponse.json({ error: "Error de conexión con MercadoPago" }, { status: 500 })
  }
}
