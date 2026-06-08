import { getBarbershop } from "@/lib/db/queries"
import { BillingClient } from "@/components/billing/billing-client"

export default async function BillingPage() {
  const barbershop = await getBarbershop()
  if (!barbershop) return null
  return <BillingClient barbershop={barbershop} />
}
