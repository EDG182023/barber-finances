"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/page-header"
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
import { Plus, MoreHorizontal, Trash2, Edit } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import type { FixedExpense } from "@/lib/types"

interface ExpensesClientProps {
  initialExpenses: FixedExpense[]
  barbershopId: string
}

export function ExpensesClient({ initialExpenses, barbershopId }: ExpensesClientProps) {
  const [expenses, setExpenses] = useState<FixedExpense[]>(initialExpenses)
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState<FixedExpense | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Form state
  const [expenseName, setExpenseName] = useState("")
  const [amount, setAmount] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [description, setDescription] = useState("")

  function openNew() {
    setEditingExpense(null)
    setExpenseName("")
    setAmount("")
    setStartDate("")
    setEndDate("")
    setDescription("")
    setShowForm(true)
  }

  function openEdit(expense: FixedExpense) {
    setEditingExpense(expense)
    setExpenseName(expense.expense_name)
    setAmount(String(expense.amount))
    setStartDate(expense.start_date ?? "")
    setEndDate(expense.end_date ?? "")
    setDescription(expense.description ?? "")
    setShowForm(true)
  }

  async function saveExpense(e: React.FormEvent) {
    e.preventDefault()
    if (!expenseName.trim() || !amount) return
    setSaving(true)

    const supabase = createClient()
    const payload = {
      barbershop_id: barbershopId,
      expense_name: expenseName.trim(),
      amount: Number(amount),
      start_date: startDate || null,
      end_date: endDate || null,
      description: description || null,
    }

    if (editingExpense) {
      const { error } = await supabase
        .from("fixed_expenses")
        .update(payload)
        .eq("id", editingExpense.id)

      if (error) { toast.error("Error al actualizar"); setSaving(false); return }
      setExpenses((prev) =>
        prev.map((ex) =>
          ex.id === editingExpense.id ? { ...ex, ...payload } : ex
        )
      )
      toast.success("Gasto actualizado")
    } else {
      const { data, error } = await supabase
        .from("fixed_expenses")
        .insert(payload)
        .select()
        .single()

      if (error) { toast.error("Error al guardar"); setSaving(false); return }
      if (data) setExpenses((prev) => [data, ...prev])
      toast.success("Gasto registrado")
    }

    setShowForm(false)
    setSaving(false)
  }

  async function deleteExpense(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from("fixed_expenses").delete().eq("id", id)
    if (error) { toast.error("Error al eliminar"); return }
    setExpenses((prev) => prev.filter((ex) => ex.id !== id))
    toast.success("Gasto eliminado")
    setDeleteId(null)
  }

  const totalMonthly = expenses.reduce((s, e) => s + Number(e.amount), 0)

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Gastos Fijos"
        description={`${expenses.length} gastos — Total mensual: ${formatCurrency(totalMonthly)}`}
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus className="size-4 mr-1.5" />
            Nuevo Gasto
          </Button>
        }
      />

      <div className="flex-1 p-6">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead>Hasta</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                      No hay gastos fijos registrados
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses.map((expense) => {
                    const isActive =
                      !expense.end_date || new Date(expense.end_date) >= new Date()
                    return (
                      <TableRow key={expense.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {expense.expense_name}
                            {isActive && (
                              <Badge variant="secondary" className="bg-green-500/10 text-green-500 text-xs">
                                Activo
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(Number(expense.amount))}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {expense.start_date ? formatDate(expense.start_date) : "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {expense.end_date ? formatDate(expense.end_date) : "Vigente"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {expense.description ?? "—"}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8">
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => openEdit(expense)}>
                                <Edit className="mr-2 size-4" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setDeleteId(expense.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="mr-2 size-4" />
                                Eliminar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExpense ? "Editar Gasto" : "Nuevo Gasto Fijo"}</DialogTitle>
            <DialogDescription>
              Gastos que se repiten mensualmente (alquiler, servicios, etc.)
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveExpense} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expName">Nombre del Gasto</Label>
              <Input
                id="expName"
                placeholder="Ej: Alquiler local"
                value={expenseName}
                onChange={(e) => setExpenseName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expAmount">Monto ($)</Label>
              <Input
                id="expAmount"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="startDate">Desde (opcional)</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="endDate">Hasta (opcional)</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="desc">Descripción (opcional)</Label>
              <Input
                id="desc"
                placeholder="Detalles adicionales"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
            <AlertDialogTitle>¿Eliminar gasto?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteExpense(deleteId)}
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
