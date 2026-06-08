import { getBarbershop, getBarbers, getBarberSummaries } from "@/lib/db/queries"
import { getMonthRange } from "@/lib/utils/format"
import { BarbersClient } from "@/components/barbers/barbers-client"

export default async function BarbersPage() {
  const barbershop = await getBarbershop()
  if (!barbershop) return null

  const now = new Date()
  const { start, end } = getMonthRange(now.getFullYear(), now.getMonth() + 1)

  const [barbers, summaries] = await Promise.all([
    getBarbers(barbershop.id),
    getBarberSummaries(barbershop.id, start, end),
  ])

  return (
    <BarbersClient
      initialBarbers={barbers}
      initialSummaries={summaries}
      barbershopId={barbershop.id}
    />
  )
}
