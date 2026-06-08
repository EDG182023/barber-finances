import { createClient } from "@/lib/supabase/server"
import type {
  Barbershop,
  Profile,
  Sale,
  Advance,
  FixedExpense,
  DashboardKPIs,
  BarberSummary,
} from "@/lib/types"

// ── Auth helpers ─────────────────────────────────────────────────────────────

export async function getCurrentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) return null

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  return data
}

export async function getBarbershop(): Promise<Barbershop | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("barbershops")
    .select("*")
    .single()

  return data
}

// ── Sales ─────────────────────────────────────────────────────────────────────

export async function getSales(
  barbershopId: string,
  from: string,
  to: string
): Promise<Sale[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("sales")
    .select("*")
    .eq("barbershop_id", barbershopId)
    .gte("sale_date", from)
    .lte("sale_date", to)
    .order("sale_date", { ascending: false })

  return data ?? []
}

// ── Advances ──────────────────────────────────────────────────────────────────

export async function getAdvances(
  barbershopId: string,
  from?: string,
  to?: string
): Promise<Advance[]> {
  const supabase = await createClient()
  let query = supabase
    .from("advances")
    .select("*")
    .eq("barbershop_id", barbershopId)
    .order("advance_date", { ascending: false })

  if (from) query = query.gte("advance_date", from)
  if (to) query = query.lte("advance_date", to)

  const { data } = await query
  return data ?? []
}

// ── Fixed Expenses ────────────────────────────────────────────────────────────

export async function getFixedExpenses(barbershopId: string): Promise<FixedExpense[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("fixed_expenses")
    .select("*")
    .eq("barbershop_id", barbershopId)
    .order("created_at", { ascending: false })

  return data ?? []
}

// ── Barbers (profiles) ────────────────────────────────────────────────────────

export async function getBarbers(barbershopId: string): Promise<Profile[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("barbershop_id", barbershopId)
    .order("name", { ascending: true })

  return data ?? []
}

// ── Dashboard KPIs ────────────────────────────────────────────────────────────

export async function getDashboardKPIs(
  barbershopId: string,
  from: string,
  to: string,
  prevFrom: string,
  prevTo: string
): Promise<DashboardKPIs> {
  const [sales, prevSales, advances, expenses] = await Promise.all([
    getSales(barbershopId, from, to),
    getSales(barbershopId, prevFrom, prevTo),
    getAdvances(barbershopId, from, to),
    getFixedExpenses(barbershopId),
  ])

  const totalRevenue = sales.reduce((s, x) => s + Number(x.amount), 0)
  const shopEarnings = sales.reduce((s, x) => s + Number(x.shop_earnings ?? 0), 0)
  const barberEarnings = sales.reduce((s, x) => s + Number(x.barber_earnings ?? 0), 0)
  const totalAdvances = advances.reduce((s, x) => s + Number(x.amount), 0)

  // Expenses: active during this period
  const now = new Date(from)
  const activeExpenses = expenses.filter((e) => {
    if (e.start_date && new Date(e.start_date) > new Date(to)) return false
    if (e.end_date && new Date(e.end_date) < new Date(from)) return false
    return true
  })
  const totalExpenses = activeExpenses.reduce((s, x) => s + Number(x.amount), 0)

  const netProfit = shopEarnings - totalExpenses

  const prevRevenue = prevSales.reduce((s, x) => s + Number(x.amount), 0)
  const prevShop = prevSales.reduce((s, x) => s + Number(x.shop_earnings ?? 0), 0)
  const prevNet = prevShop - totalExpenses

  return {
    totalRevenue,
    shopEarnings,
    barberEarnings,
    totalExpenses,
    netProfit,
    totalSalesCount: sales.length,
    totalAdvances,
    prevTotalRevenue: prevRevenue,
    prevShopEarnings: prevShop,
    prevNetProfit: prevNet,
  }
}

// ── Barber Summaries ──────────────────────────────────────────────────────────

export async function getBarberSummaries(
  barbershopId: string,
  from: string,
  to: string
): Promise<BarberSummary[]> {
  const [sales, advances, barbers] = await Promise.all([
    getSales(barbershopId, from, to),
    getAdvances(barbershopId, from, to),
    getBarbers(barbershopId),
  ])

  const map = new Map<string, BarberSummary>()

  for (const sale of sales) {
    const key = sale.barber_id ?? sale.barber_name ?? "unknown"
    const existing = map.get(key)
    const profile = barbers.find(
      (b) => b.id === sale.barber_id || b.name === sale.barber_name
    )
    if (existing) {
      existing.totalSales += Number(sale.amount)
      existing.totalEarnings += Number(sale.barber_earnings ?? 0)
    } else {
      map.set(key, {
        barber_id: sale.barber_id,
        barber_name: sale.barber_name ?? "Sin nombre",
        totalSales: Number(sale.amount),
        totalEarnings: Number(sale.barber_earnings ?? 0),
        totalAdvances: 0,
        netBalance: 0,
        commission_percentage: profile?.commission_percentage ?? 50,
      })
    }
  }

  for (const advance of advances) {
    const key = advance.barber_id ?? advance.barber_name ?? "unknown"
    const existing = map.get(key)
    if (existing) {
      existing.totalAdvances += Number(advance.amount)
    }
  }

  for (const summary of map.values()) {
    summary.netBalance = summary.totalEarnings - summary.totalAdvances
  }

  return Array.from(map.values()).sort((a, b) => b.totalSales - a.totalSales)
}
