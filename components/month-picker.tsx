"use client"

import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface MonthPickerProps {
  year: number
  month: number
  onChange: (year: number, month: number) => void
}

export function MonthPicker({ year, month, onChange }: MonthPickerProps) {
  function prev() {
    if (month === 1) onChange(year - 1, 12)
    else onChange(year, month - 1)
  }
  function next() {
    const now = new Date()
    if (year === now.getFullYear() && month === now.getMonth() + 1) return
    if (month === 12) onChange(year + 1, 1)
    else onChange(year, month + 1)
  }

  const label = format(new Date(year, month - 1, 1), "MMMM yyyy", { locale: es })
  const now = new Date()
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" onClick={prev} className="size-8">
        <ChevronLeft className="size-4" />
      </Button>
      <span className="min-w-[140px] text-center text-sm font-medium capitalize text-foreground">
        {label}
      </span>
      <Button
        variant="outline"
        size="icon"
        onClick={next}
        disabled={isCurrentMonth}
        className="size-8"
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )
}
