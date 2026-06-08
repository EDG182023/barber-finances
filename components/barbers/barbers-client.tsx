"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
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
import { Plus, MoreHorizontal, Trash2, Edit, ArrowDownCircle } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import type { Profile, BarberSummary } from "@/lib/types"

interface BarbersClientProps {
  initialBarbers: Profile[]
  initialSummaries: BarberSummary[]
  barbershopId: string
}

export function BarbersClient({ initialBarbers, initialSummaries, barbershopId }: BarbersClientProps) {
  const router = useRouter()
  const [barbers, setBarbers] = useState<Profile[]>(initialBarbers)
  const [summaries] = useState<BarberSummary[]>(initialSummaries)

  // Barber form state
  const [showBarberForm, setShowBarberForm] = useState(false)
  const [editingBarber, setEditingBarber] = useState<Profile | null>(null)
  const [barberName, setBarberName] = useState("")
  const [commissionPct, setCommissionPct] = useState("50")
  const [savingBarber, setSavingBarber] = useState(false)

  // Advance form state
  const [showAdvanceForm, setShowAdvanceForm] = useState(false)
  const [advanceBarber, setAdvanceBarber] = useState<Profile | null>(null)
  const [advanceAmount, setAdvanceAmount] = useState("")
  const [advanceDate, setAdvanceDate] = useState(new Date().toISOString().slice(0, 10))
  const [advanceDesc, setAdvanceDesc] = useState("")
  const [savingAdvance, setSavingAdvance] = useState(false)

  function openNewBarber() {
    setEditingBarber(null)
    setBarberName("")
    setCommissionPct("50")
    setShowBarberForm(true)
  }

  function openEditBarber(b: Profile) {
    setEditingBarber(b)
    setBarberName(b.name ?? "")
    setCommissionPct(String(b.commission_percentage))
    setShowBarberForm(true)
  }

  function openAdvance(b: Profile) {
    setAdvanceBarber(b)
    setAdvanceAmount("")
    setAdvanceDate(new Date().toISOString().slice(0, 10))
    setAdvanceDesc("")
    setShowAdvanceForm(true)
  }

  async function saveBarber(e: React.FormEvent) {
    e.preventDefault()
    if (!barberName.trim()) return
    setSavingBarber(true)

    const supabase = createClient()

    if (editingBarber) {
      const { error } = await supabase
        .from("profiles")
        .update({ name: barberName.trim(), commission_percentage: Number(commissionPct) })
        .eq("id", editingBarber.id)

      if (error) { toast.error("Error al actualizar barbero"); setSavingBarber(false); return }
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === editingBarber.id
            ? { ...b, name: barberName.trim(), commission_percentage: Number(commissionPct) }
            : b
        )
      )
      toast.success("Barbero actualizado")
    } else {
      // Insert a non-auth profile (barber without login)
      const fakeId = crypto.randomUUID()
      const { data, error } = await supabase
        .from("profiles")
        .insert({
          id: fakeId,
          barbershop_id: barbershopId,
          name: barberName.trim(),
          commission_percentage: Number(commissionPct),
          role: "barber",
        })
        .select()
        .single()

      if (error) {
        // If can't insert with fake UUID (FK constraint), show meaningful error
        toast.error("Para agregar un barbero sin cuenta, pedile que se registre con su email")
        setSavingBarber(false)
        return
      }
      if (data) setBarbers((prev) => [...prev, data])
      toast.success("Barbero agregado")
    }

    setShowBarberForm(false)
    setSavingBarber(false)
  }

  async function deleteBarber(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from("profiles").delete().eq("id", id)
    if (error) { toast.error("Error al eliminar"); return }
    setBarbers((prev) => prev.filter((b) => b.id !== id))
    toast.success("Barbero eliminado")
  }

  async function saveAdvance(e: React.FormEvent) {
    e.preventDefault()
    if (!advanceBarber || !advanceAmount) return
    setSavingAdvance(true)

    const supabase = createClient()
    const { error } = await supabase.from("advances").insert({
      barbershop_id: barbershopId,
      barber_id: advanceBarber.id,
      barber_name: advanceBarber.name,
      amount: Number(advanceAmount),
      advance_date: advanceDate,
      description: advanceDesc || null,
    })

    if (error) { toast.error("Error al registrar adelanto"); setSavingAdvance(false); return }
    toast.success("Adelanto registrado")
    setShowAdvanceForm(false)
    setSavingAdvance(false)
    router.refresh()
  }

  function getSummary(barberId: string) {
    return summaries.find((s) => s.barber_id === barberId)
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Barberos"
        description="Gestión de equipo, comisiones y adelantos"
        actions={
          <Button size="sm" onClick={openNewBarber}>
            <Plus className="size-4 mr-1.5" />
            Nuevo Barbero
          </Button>
        }
      />

      <div className="flex-1 p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Equipo del Mes</CardTitle>
            <CardDescription>Rendimiento del mes actual</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="text-center">Comisión</TableHead>
                  <TableHead className="text-right">Vendido</TableHead>
                  <TableHead className="text-right">Ganancias</TableHead>
                  <TableHead className="text-right">Adelantos</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {barbers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                      No hay barberos registrados
                    </TableCell>
                  </TableRow>
                ) : (
                  barbers.map((barber) => {
                    const s = getSummary(barber.id)
                    return (
                      <TableRow key={barber.id}>
                        <TableCell className="font-medium">{barber.name ?? "Sin nombre"}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{barber.commission_percentage}%</Badge>
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(s?.totalSales ?? 0)}</TableCell>
                        <TableCell className="text-right text-primary">{formatCurrency(s?.totalEarnings ?? 0)}</TableCell>
                        <TableCell className="text-right text-destructive">{formatCurrency(s?.totalAdvances ?? 0)}</TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="secondary"
                            className={
                              (s?.netBalance ?? 0) >= 0
                                ? "bg-green-500/10 text-green-500"
                                : "bg-destructive/10 text-destructive"
                            }
                          >
                            {formatCurrency(s?.netBalance ?? 0)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8">
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => openEditBarber(barber)}>
                                <Edit className="mr-2 size-4" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => openAdvance(barber)}>
                                <ArrowDownCircle className="mr-2 size-4" />
                                Registrar Adelanto
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => deleteBarber(barber.id)}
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

      {/* Barber Form Dialog */}
      <Dialog open={showBarberForm} onOpenChange={setShowBarberForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBarber ? "Editar Barbero" : "Nuevo Barbero"}</DialogTitle>
            <DialogDescription>
              {editingBarber
                ? "Actualizá los datos del barbero"
                : "Completá los datos para agregar un barbero"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveBarber} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="barberName">Nombre</Label>
              <Input
                id="barberName"
                placeholder="Nombre del barbero"
                value={barberName}
                onChange={(e) => setBarberName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commissionPct">Comisión (%)</Label>
              <Input
                id="commissionPct"
                type="number"
                min={0}
                max={100}
                step={1}
                value={commissionPct}
                onChange={(e) => setCommissionPct(e.target.value)}
                required
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowBarberForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingBarber}>
                {savingBarber ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Advance Form Dialog */}
      <Dialog open={showAdvanceForm} onOpenChange={setShowAdvanceForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Adelanto</DialogTitle>
            <DialogDescription>
              Adelanto para {advanceBarber?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveAdvance} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="advAmount">Monto ($)</Label>
              <Input
                id="advAmount"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="advDate">Fecha</Label>
              <Input
                id="advDate"
                type="date"
                value={advanceDate}
                onChange={(e) => setAdvanceDate(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="advDesc">Descripción (opcional)</Label>
              <Input
                id="advDesc"
                placeholder="Ej: Adelanto semanal"
                value={advanceDesc}
                onChange={(e) => setAdvanceDesc(e.target.value)}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowAdvanceForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingAdvance}>
                {savingAdvance ? "Guardando..." : "Registrar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
