"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { KpiCard } from "@/components/kpi-card"
import { MonthPicker } from "@/components/month-picker"
import { RevenueChart } from "@/components/charts/revenue-chart"
import { BarberChart } from "@/components/charts/barber-chart"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DollarSign,
  Store,
  Users,
  TrendingDown,
  TrendingUp,
  ShoppingCart,
  ArrowDownCircle,
  FileSpreadsheet,
} from "lucide-react"
import { formatCurrency, formatDate, pctChange } from "@/lib/utils/format"
import { exportSalesToExcel } from "@/lib/export"
import type { Barbershop, Sale, Advance, FixedExpense, DashboardKPIs, BarberSummary } from "@/lib/types"

interface DashboardClientProps {
  kpis: DashboardKPIs
  sales: Sale[]
  advances: Advance[]
  expenses: FixedExpense[]
  summaries: BarberSummary[]
  barbershop: Barbershop
  year: number
  month: number
}

export function DashboardClient({
  kpis,
  sales,
  advances,
  expenses,
  summaries,
  barbershop,
  year,
  month,
}: DashboardClientProps) {
  const router = useRouter()

  function handleMonthChange(y: number, m: number) {
    router.push(`/dashboard?year=${y}&month=${m}`)
  }

  function handleExport() {
    const period = `${year}-${String(month).padStart(2, "0")}`
    exportSalesToExcel(sales, advances, expenses, summaries, period, barbershop.name)
  }

  const revenueChange = pctChange(kpis.totalRevenue, kpis.prevTotalRevenue)
  const shopChange = pctChange(kpis.shopEarnings, kpis.prevShopEarnings)
  const profitChange = pctChange(kpis.netProfit, kpis.prevNetProfit)

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Panel de Control"
        description={`${barbershop.name} — Resumen financiero`}
        actions={
          <div className="flex items-center gap-2">
            <MonthPicker year={year} month={month} onChange={handleMonthChange} />
            <Button variant="outline" size="sm" onClick={handleExport}>
              <FileSpreadsheet className="size-4 mr-1.5" />
              Excel
            </Button>
          </div>
        }
      />

      <div className="flex-1 p-6 flex flex-col gap-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            title="Ingresos Totales"
            value={kpis.totalRevenue}
            icon={DollarSign}
            pctChange={revenueChange}
            variant="warning"
          />
          <KpiCard
            title="Ganancia del Local"
            value={kpis.shopEarnings}
            icon={Store}
            pctChange={shopChange}
            variant="success"
          />
          <KpiCard
            title="Ganancia Neta"
            value={kpis.netProfit}
            icon={TrendingUp}
            pctChange={profitChange}
            variant={kpis.netProfit >= 0 ? "success" : "destructive"}
          />
          <KpiCard
            title="Gastos Fijos"
            value={kpis.totalExpenses}
            icon={TrendingDown}
            variant="destructive"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            title="Ganancias Barberos"
            value={kpis.barberEarnings}
            icon={Users}
            variant="default"
          />
          <KpiCard
            title="Total de Ventas"
            value={kpis.totalSalesCount}
            icon={ShoppingCart}
            isCurrency={false}
            variant="default"
          />
          <KpiCard
            title="Adelantos"
            value={kpis.totalAdvances}
            icon={ArrowDownCircle}
            variant="destructive"
          />
          <KpiCard
            title="Ticket Promedio"
            value={kpis.totalSalesCount > 0 ? kpis.totalRevenue / kpis.totalSalesCount : 0}
            icon={DollarSign}
            variant="default"
          />
        </div>

        {/* Charts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <RevenueChart sales={sales} title="Ingresos por Día" />
          <BarberChart summaries={summaries} title="Ventas por Barbero" />
        </div>

        {/* Barber Summary Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Resumen por Barbero</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Barbero</TableHead>
                  <TableHead className="text-right">Vendido</TableHead>
                  <TableHead className="text-right">Ganancias</TableHead>
                  <TableHead className="text-right">Adelantos</TableHead>
                  <TableHead className="text-right">Balance Neto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Sin datos para este período
                    </TableCell>
                  </TableRow>
                ) : (
                  summaries.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{s.barber_name}</TableCell>
                      <TableCell className="text-right">{formatCurrency(s.totalSales)}</TableCell>
                      <TableCell className="text-right text-primary">{formatCurrency(s.totalEarnings)}</TableCell>
                      <TableCell className="text-right text-destructive">{formatCurrency(s.totalAdvances)}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="secondary"
                          className={s.netBalance >= 0 ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"}
                        >
                          {formatCurrency(s.netBalance)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Últimas Ventas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Barbero</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No hay ventas registradas
                    </TableCell>
                  </TableRow>
                ) : (
                  sales.slice(0, 10).map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="text-muted-foreground text-sm">{formatDate(sale.sale_date)}</TableCell>
                      <TableCell className="font-medium">{sale.service}</TableCell>
                      <TableCell>{sale.barber_name ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs capitalize">
                          {sale.payment_method ?? "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(Number(sale.amount))}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
