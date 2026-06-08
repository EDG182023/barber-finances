import * as XLSX from "xlsx"
import type { Sale, Advance, FixedExpense, BarberSummary } from "@/lib/types"
import { formatCurrency, formatDate } from "@/lib/utils/format"

export function exportSalesToExcel(
  sales: Sale[],
  advances: Advance[],
  expenses: FixedExpense[],
  summaries: BarberSummary[],
  period: string,
  shopName: string
) {
  const wb = XLSX.utils.book_new()

  // Sales sheet
  const salesData = [
    ["Fecha", "Barbero", "Servicio", "Método", "Monto", "G. Barbero", "G. Local", "Comisión %"],
    ...sales.map((s) => [
      formatDate(s.sale_date),
      s.barber_name ?? "",
      s.service,
      s.payment_method ?? "",
      Number(s.amount),
      Number(s.barber_earnings ?? 0),
      Number(s.shop_earnings ?? 0),
      `${s.commission_percentage}%`,
    ]),
  ]
  const wsVentas = XLSX.utils.aoa_to_sheet(salesData)
  XLSX.utils.book_append_sheet(wb, wsVentas, "Ventas")

  // Barber summary sheet
  const summaryData = [
    ["Barbero", "Total Vendido", "Ganancias", "Adelantos", "Balance Neto"],
    ...summaries.map((s) => [
      s.barber_name,
      Number(s.totalSales),
      Number(s.totalEarnings),
      Number(s.totalAdvances),
      Number(s.netBalance),
    ]),
  ]
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen Barberos")

  // Advances sheet
  const advData = [
    ["Fecha", "Barbero", "Monto", "Descripción"],
    ...advances.map((a) => [
      formatDate(a.advance_date),
      a.barber_name ?? "",
      Number(a.amount),
      a.description ?? "",
    ]),
  ]
  const wsAdv = XLSX.utils.aoa_to_sheet(advData)
  XLSX.utils.book_append_sheet(wb, wsAdv, "Adelantos")

  // Expenses sheet
  const expData = [
    ["Gasto", "Monto", "Desde", "Hasta"],
    ...expenses.map((e) => [
      e.expense_name,
      Number(e.amount),
      e.start_date ? formatDate(e.start_date) : "",
      e.end_date ? formatDate(e.end_date) : "Vigente",
    ]),
  ]
  const wsExp = XLSX.utils.aoa_to_sheet(expData)
  XLSX.utils.book_append_sheet(wb, wsExp, "Gastos Fijos")

  const filename = `${shopName.replace(/\s+/g, "_")}_${period}.xlsx`
  XLSX.writeFile(wb, filename)
}
