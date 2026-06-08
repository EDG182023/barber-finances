export type Plan = "trial" | "basic" | "pro"
export type PlanStatus = "active" | "inactive" | "past_due"
export type Role = "admin" | "barber"
export type PaymentMethod = "cash" | "transfer" | "card"

export interface Barbershop {
  id: string
  name: string
  slug: string
  owner_id: string
  plan: Plan
  plan_status: PlanStatus
  mercadopago_subscription_id: string | null
  trial_ends_at: string
  created_at: string
}

export interface Profile {
  id: string
  barbershop_id: string | null
  role: Role
  name: string | null
  email: string | null
  commission_percentage: number
  created_at: string
}

export interface Sale {
  id: string
  barbershop_id: string
  barber_id: string | null
  barber_name: string | null
  service: string
  payment_method: PaymentMethod | null
  amount: number
  barber_earnings: number | null
  shop_earnings: number | null
  commission_percentage: number
  sale_date: string
  notes: string | null
  created_at: string
}

export interface Advance {
  id: string
  barbershop_id: string
  barber_id: string | null
  barber_name: string | null
  amount: number
  description: string | null
  advance_date: string
  created_at: string
}

export interface FixedExpense {
  id: string
  barbershop_id: string
  expense_name: string
  amount: number
  start_date: string | null
  end_date: string | null
  description: string | null
  created_at: string
}

export interface Commission {
  id: string
  barbershop_id: string
  barber_id: string | null
  barber_name: string | null
  percentage: number
  start_date: string
  end_date: string | null
  created_at: string
}

export interface DashboardKPIs {
  totalRevenue: number
  shopEarnings: number
  barberEarnings: number
  totalExpenses: number
  netProfit: number
  totalSalesCount: number
  totalAdvances: number
  prevTotalRevenue: number
  prevShopEarnings: number
  prevNetProfit: number
}

export interface BarberSummary {
  barber_id: string | null
  barber_name: string
  totalSales: number
  totalEarnings: number
  totalAdvances: number
  netBalance: number
  commission_percentage: number
}
