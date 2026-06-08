import { getDashboardKPIs, getBarbershop, getSales, getAdvances, getFixedExpenses, getBarberSummaries } from "@/lib/db/queries"
import { getMonthRange, getPrevMonthRange } from "@/lib/utils/format"
import { DashboardClient } from "@/components/dashboard/dashboard-client"

export default async function DashboardPage({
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
  const { start: prevStart, end: prevEnd } = getPrevMonthRange(year, month)

  const [kpis, sales, advances, expenses, summaries] = await Promise.all([
    getDashboardKPIs(barbershop.id, start, end, prevStart, prevEnd),
    getSales(barbershop.id, start, end),
    getAdvances(barbershop.id, start, end),
    getFixedExpenses(barbershop.id),
    getBarberSummaries(barbershop.id, start, end),
  ])

  return (
    <DashboardClient
      kpis={kpis}
      sales={sales}
      advances={advances}
      expenses={expenses}
      summaries={summaries}
      barbershop={barbershop}
      year={year}
      month={month}
    />
  )
}
