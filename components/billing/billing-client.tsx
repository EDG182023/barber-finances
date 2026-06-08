"use client"

import { useState } from "react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CheckCircle, Clock, CreditCard, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils/format"
import { toast } from "sonner"
import type { Barbershop } from "@/lib/types"

interface BillingClientProps {
  barbershop: Barbershop
}

const planFeatures = {
  trial: [
    "Hasta 50 ventas",
    "1 barbero",
    "Panel básico",
    "Exportar Excel",
  ],
  basic: [
    "Ventas ilimitadas",
    "Hasta 3 barberos",
    "Panel completo con gráficos",
    "Exportar Excel y PDF",
    "Soporte por email",
  ],
  pro: [
    "Ventas ilimitadas",
    "Barberos ilimitados",
    "Panel completo con gráficos",
    "Exportar Excel y PDF",
    "Importación de CSV",
    "Soporte prioritario",
    "Multi-sucursal (próximamente)",
  ],
}

export function BillingClient({ barbershop }: BillingClientProps) {
  const [loading, setLoading] = useState<string | null>(null)

  async function handleSubscribe(plan: "basic" | "pro") {
    setLoading(plan)
    try {
      const res = await fetch("/api/billing/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, barbershop_id: barbershop.id }),
      })
      const data = await res.json()
      if (data.init_point) {
        window.location.href = data.init_point
      } else {
        toast.error(data.error ?? "Error al crear suscripción")
      }
    } catch {
      toast.error("Error de conexión")
    } finally {
      setLoading(null)
    }
  }

  async function handleManage() {
    toast.info("Gestión de suscripción disponible próximamente")
  }

  const isActive = barbershop.plan_status === "active"
  const isTrial = barbershop.plan === "trial"
  const trialEnds = barbershop.trial_ends_at
    ? formatDate(barbershop.trial_ends_at)
    : "—"

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Facturación"
        description="Gestioná tu plan y suscripción"
      />

      <div className="flex-1 p-6 flex flex-col gap-6">
        {/* Current plan status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plan Actual</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                <CreditCard className="size-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold capitalize">
                  {barbershop.plan === "trial"
                    ? "Prueba Gratuita"
                    : barbershop.plan === "basic"
                    ? "Básico"
                    : "Pro"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isTrial ? `Vence el ${trialEnds}` : "Suscripción activa"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isActive ? (
                <Badge className="bg-green-500/10 text-green-500 gap-1">
                  <CheckCircle className="size-3" />
                  Activo
                </Badge>
              ) : (
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="size-3" />
                  Inactivo
                </Badge>
              )}
              {isTrial && (
                <Badge variant="secondary" className="gap-1">
                  <Clock className="size-3" />
                  Trial
                </Badge>
              )}
            </div>
          </CardContent>
          {!isTrial && (
            <>
              <Separator />
              <CardFooter className="pt-4">
                <Button variant="outline" onClick={handleManage}>
                  Gestionar Suscripción
                </Button>
              </CardFooter>
            </>
          )}
        </Card>

        {/* Plans grid */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Basic */}
          <Card className={barbershop.plan === "basic" ? "border-primary" : ""}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Básico</CardTitle>
                {barbershop.plan === "basic" && (
                  <Badge variant="outline" className="border-primary text-primary">
                    Plan actual
                  </Badge>
                )}
              </div>
              <CardDescription>Para barberías pequeñas</CardDescription>
              <div className="flex items-end gap-1 mt-2">
                <span className="text-3xl font-bold">$4.999</span>
                <span className="text-muted-foreground mb-1">/mes</span>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {planFeatures.basic.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm">
                  <CheckCircle className="size-4 text-primary shrink-0" />
                  {f}
                </div>
              ))}
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                variant={barbershop.plan === "basic" ? "outline" : "default"}
                disabled={barbershop.plan === "basic" || loading !== null}
                onClick={() => handleSubscribe("basic")}
              >
                {loading === "basic"
                  ? "Redirigiendo..."
                  : barbershop.plan === "basic"
                  ? "Plan actual"
                  : "Suscribirse"}
              </Button>
            </CardFooter>
          </Card>

          {/* Pro */}
          <Card className={barbershop.plan === "pro" ? "border-primary" : "border-primary/50"}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Pro</CardTitle>
                <Badge className="bg-primary/10 text-primary">Recomendado</Badge>
              </div>
              <CardDescription>Para barberías en crecimiento</CardDescription>
              <div className="flex items-end gap-1 mt-2">
                <span className="text-3xl font-bold">$9.999</span>
                <span className="text-muted-foreground mb-1">/mes</span>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {planFeatures.pro.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm">
                  <CheckCircle className="size-4 text-primary shrink-0" />
                  {f}
                </div>
              ))}
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                disabled={barbershop.plan === "pro" || loading !== null}
                onClick={() => handleSubscribe("pro")}
              >
                {loading === "pro"
                  ? "Redirigiendo..."
                  : barbershop.plan === "pro"
                  ? "Plan actual"
                  : "Suscribirse al Pro"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}
