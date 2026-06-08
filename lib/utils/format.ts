import { format, parseISO, startOfMonth, endOfMonth, subMonths } from "date-fns"
import { es } from "date-fns/locale"

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(dateStr: string, fmt = "dd/MM/yyyy"): string {
  try {
    return format(parseISO(dateStr), fmt, { locale: es })
  } catch {
    return dateStr
  }
}

export function formatMonthYear(dateStr: string): string {
  try {
    return format(parseISO(dateStr), "MMMM yyyy", { locale: es })
  } catch {
    return dateStr
  }
}

export function getMonthRange(year: number, month: number) {
  const date = new Date(year, month - 1, 1)
  return {
    start: startOfMonth(date).toISOString(),
    end: endOfMonth(date).toISOString(),
  }
}

export function getPrevMonthRange(year: number, month: number) {
  const date = subMonths(new Date(year, month - 1, 1), 1)
  return {
    start: startOfMonth(date).toISOString(),
    end: endOfMonth(date).toISOString(),
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

export function pctChange(current: number, prev: number): number {
  if (prev === 0) return current > 0 ? 100 : 0
  return Math.round(((current - prev) / prev) * 100)
}
