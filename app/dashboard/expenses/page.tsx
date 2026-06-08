import { getBarbershop, getFixedExpenses } from "@/lib/db/queries"
import { ExpensesClient } from "@/components/expenses/expenses-client"

export default async function ExpensesPage() {
  const barbershop = await getBarbershop()
  if (!barbershop) return null

  const expenses = await getFixedExpenses(barbershop.id)

  return <ExpensesClient initialExpenses={expenses} barbershopId={barbershop.id} />
}
