"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/page-header"
import { MonthPicker } from "@/components/month-picker"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, MoreHorizontal, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import type { Sale, Profile } from "@/lib/types"

interface SalesClientProps {
  initialSales: Sale[]
  barbers: Profile[]
  barbershopId: string
  year: number
  month: number
}

export function SalesClient({ initialSales, barbers, barbershopId, year, month }: SalesClientProps) {
  const router = useRouter()
  const [sales, setSales] = useState<Sale[]>(initialSales)
  const [showForm, setShowForm] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Form state
  const [service, setService] = useState("")
  const [barberId, setBarberId] = useState<string>("none")
  const [amount, setAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<string>("cash")
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState("")

  function openNew() {
    setService("")
    setBarberId("none")
    setAmount("")
    setPaymentMethod("cash")
    setSaleDate(new Date().toISOString().slice(0, 10))
    setNotes("")
    setShowForm(true)
  }

  function getBarber(id: string): Profile | undefined {
    return barbers.find((b) => b.id === id)
  }

  async function saveSale(e: React.FormEvent) {
    e.preventDefault()
    if (!service.trim() || !amount) return
    setSaving(true)

    const selectedBarber = barberId !== "none" ? getBarber(barberId) : null
    const commissionPct = selectedBarber?.commission_percentage ?? 50
    const amountNum = Number(amount)
    const barberEarnings = Math.round((amountNum * commissionPct) / 100)
    const shopEarnings = amountNum - barberEarnings

    const supabase = createClient()
    const { data, error } = await supabase
      .from("sales")
      .insert({
        barbershop_id: barbershopId,
        barber_id: selectedBarber?.id ?? null,
        barber_name: selectedBarber?.name ?? null,
        service: service.trim(),
        payment_method: paymentMethod,
        amount: amountNum,
        barber_earnings: barberEarnings,
        shop_earnings: shopEarnings,
        commission_percentage: commissionPct,
        sale_date: new Date(saleDate + "T12:00:00").toISOString(),
        notes: notes || null,
      })
      .select()
      .single()

    if (error) { toast.error("Error al guardar venta"); setSaving(false); return }
    if (data) setSales((prev) => [data, ...prev])
    toast.success("Venta registrada")
    setShowForm(false)
    setSaving(false)
  }

  async function deleteSale(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from("sales").delete().eq("id", id)
    if (error) { toast.error("Error al eliminar"); return }
    setSales((prev) => prev.filter((s) => s.id !== id))
    toast.success("Venta eliminada")
    setDeleteId(null)
  }

  async function handleCSVImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const text = await file.text()
    const lines = text.split("\n").filter((l) => l.trim())
    // Expected CSV columns: date, service, barber_name, amount, payment_method
    const rows = lines.slice(1).map((line) => {
      const [date, service, barber_name, amount, payment_method] = line
        .split(",")
        .map((c) => c.trim().replace(/^"|"$/g, ""))

      const barber = barbers.find(
        (b) => b.name?.toLowerCase() === barber_name?.toLowerCase()
      )
      const commissionPct = barber?.commission_percentage ?? 50
      const amountNum = Number(amount) || 0
      const barberEarnings = Math.round((amountNum * commissionPct) / 100)
      const shopEarnings = amountNum - barberEarnings

      return {
        barbershop_id: barbershopId,
        barber_id: barber?.id ?? null,
        barber_name: barber_name || null,
        service: service || "Sin descripción",
        payment_method: payment_method || "cash",
        amount: amountNum,
        barber_earnings: barberEarnings,
        shop_earnings: shopEarnings,
        commission_percentage: commissionPct,
        sale_date: date ? new Date(date + "T12:00:00").toISOString() : new Date().toISOString(),
        notes: null,
      }
    }).filter((r) => r.amount > 0)

    if (rows.length === 0) { toast.error("No se encontraron filas válidas"); return }

    const supabase = createClient()
    const { data, error } = await supabase.from("sales").insert(rows).select()
    if (error) { toast.error("Error al importar"); return }
    if (data) setSales((prev) => [...data, ...prev])
    toast.success(`${rows.length} ventas importadas`)

    // Reset file input
    if (fileRef.current) fileRef.current.value = ""
  }

  function handleMonthChange(y: number, m: number) {
    router.push(`/dashboard/sales?year=${y}&month=${m}`)
  }

  const totalAmount = sales.reduce((s, x) => s + Number(x.amount), 0)

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Ventas"
        description={`${sales.length} ventas — Total: ${formatCurrency(totalAmount)}`}
        actions={
          <div className="flex items-center gap-2">
            <MonthPicker year={year} month={month} onChange={handleMonthChange} />
            <input
              type="file"
              accept=".csv"
              className="hidden"
              ref={fileRef}
              onChange={handleCSVImport}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="size-4 mr-1.5" />
              Importar CSV
            </Button>
            <Button size="sm" onClick={openNew}>
              <Plus className="size-4 mr-1.5" />
              Nueva Venta
            </Button>
          </div>
        }
      />

      <div className="flex-1 p-6">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Barbero</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">G. Barbero</TableHead>
                  <TableHead className="text-right">G. Local</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-10">
                      No hay ventas para este período
                    </TableCell>
                  </TableRow>
                ) : (
                  sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(sale.sale_date)}
                      </TableCell>
                      <TableCell className="font-medium">{sale.service}</TableCell>
                      <TableCell>{sale.barber_name ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs capitalize">
                          {sale.payment_method ?? "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(Number(sale.amount))}
                      </TableCell>
                      <TableCell className="text-right text-primary">
                        {formatCurrency(Number(sale.barber_earnings ?? 0))}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(Number(sale.shop_earnings ?? 0))}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => setDeleteId(sale.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 size-4" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* New Sale Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Venta</DialogTitle>
            <DialogDescription>Registrá un servicio realizado</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveSale} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="service">Servicio</Label>
              <Input
                id="service"
                placeholder="Ej: Corte + Barba"
                value={service}
                onChange={(e) => setService(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Barbero</Label>
                <Select value={barberId} onValueChange={setBarberId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin asignar</SelectItem>
                    {barbers.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} ({b.commission_percentage}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="amount">Monto ($)</Label>
                <Input
                  id="amount"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Método de Pago</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Efectivo</SelectItem>
                    <SelectItem value="transfer">Transferencia</SelectItem>
                    <SelectItem value="card">Tarjeta</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="saleDate">Fecha</Label>
                <Input
                  id="saleDate"
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {amount && barberId !== "none" && (
              <div className="rounded-lg bg-muted p-3 text-sm flex gap-4">
                <span className="text-muted-foreground">
                  Barbero:{" "}
                  <span className="text-primary font-medium">
                    {formatCurrency(
                      Math.round(
                        (Number(amount) * (getBarber(barberId)?.commission_percentage ?? 50)) / 100
                      )
                    )}
                  </span>
                </span>
                <span className="text-muted-foreground">
                  Local:{" "}
                  <span className="text-foreground font-medium">
                    {formatCurrency(
                      Number(amount) -
                        Math.round(
                          (Number(amount) * (getBarber(barberId)?.commission_percentage ?? 50)) / 100
                        )
                    )}
                  </span>
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes">Notas (opcional)</Label>
              <Input
                id="notes"
                placeholder="Observaciones..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar venta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteSale(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
