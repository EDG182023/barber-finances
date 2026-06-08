"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { slugify } from "@/lib/utils/format"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScissorsIcon } from "lucide-react"

export default function OnboardingPage() {
  const router = useRouter()
  const [shopName, setShopName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!shopName.trim()) return
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push("/auth/login"); return }

    // Create barbershop
    const slug = `${slugify(shopName)}-${Date.now()}`
    const { data: shop, error: shopError } = await supabase
      .from("barbershops")
      .insert({ name: shopName.trim(), slug, owner_id: user.id })
      .select()
      .single()

    if (shopError || !shop) {
      setError("Error al crear la barbería. Intentá nuevamente.")
      setLoading(false)
      return
    }

    // Link profile to barbershop
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ barbershop_id: shop.id, name: user.user_metadata?.name ?? null })
      .eq("id", user.id)

    if (profileError) {
      setError("Error al configurar el perfil.")
      setLoading(false)
      return
    }

    router.push("/dashboard")
    router.refresh()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary">
              <ScissorsIcon className="size-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">EdgBarbers</span>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle>Configurá tu barbería</CardTitle>
            <CardDescription>
              Estos datos se usarán en todos tus reportes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="shopName">Nombre de la Barbería</Label>
                <Input
                  id="shopName"
                  placeholder="Ej: Barber House"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {error && (
                <p className="text-sm text-destructive text-center">{error}</p>
              )}

              <Button type="submit" disabled={loading || !shopName.trim()} className="w-full">
                {loading ? "Guardando..." : "Continuar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
