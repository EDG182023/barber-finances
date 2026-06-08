import { getBarbershop, getSales, getBarbers } from "@/lib/db/queries"
import { getMonthRange } from "@/lib/utils/format"
import { SalesClient } from "@/components/sales/sales-client"

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>
}) {
  const params = await searchParams
  const now = new Date()
  const year = Number(params.year ?? now.getFullYear())
  const month = Number(params.month ?? now.getMonth() + 1)

  const barbershop = await getBarbershop()
  if (!barbershop) return null

  const { start, end } = getMonthRange(year, month)
  const [sales, barbers] = await Promise.all([
    getSales(barbershop.id, start, end),
    getBarbers(barbershop.id),
  ])

  return (
    <SalesClient
      initialSales={sales}
      barbers={barbers}
      barbershopId={barbershop.id}
      year={year}
      month={month}
    />
  )
}
