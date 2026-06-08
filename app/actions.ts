"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

// ─── AUTH ────────────────────────────────────────────────────────────────────

export async function signInAction(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message }

  // Check if user has a barbershop
  const { data: profile } = await supabase
    .from("profiles")
    .select("barbershop_id")
    .single()

  if (!profile?.barbershop_id) redirect("/onboarding")
  redirect("/dashboard")
}

export async function signUpAction(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const name = formData.get("name") as string

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo:
        process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
        `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback`,
    },
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/auth/login")
}

// ─── ONBOARDING ──────────────────────────────────────────────────────────────

export async function createBarbershopAction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const name = formData.get("name") as string
  const slug = (formData.get("slug") as string)
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")

  // Insert barbershop
  const { data: shop, error: shopError } = await supabase
    .from("barbershops")
    .insert({ name, slug, owner_id: user.id })
    .select()
    .single()

  if (shopError) return { error: shopError.message }

  // Link profile to barbershop
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ barbershop_id: shop.id, name: user.user_metadata?.name ?? name })
    .eq("id", user.id)

  if (profileError) return { error: profileError.message }

  redirect("/dashboard")
}

// ─── SALES ───────────────────────────────────────────────────────────────────

export async function addSaleAction(formData: FormData) {
  const supabase = await createClient()
  const barbershop_id = formData.get("barbershop_id") as string
  const barber_id = (formData.get("barber_id") as string) || null
  const barber_name = formData.get("barber_name") as string
  const service = formData.get("service") as string
  const amount = parseFloat(formData.get("amount") as string)
  const commission_percentage = parseFloat(
    formData.get("commission_percentage") as string
  )
  const payment_method = formData.get("payment_method") as string
  const sale_date = (formData.get("sale_date") as string) || new Date().toISOString()
  const notes = (formData.get("notes") as string) || null

  const barber_earnings = (amount * commission_percentage) / 100
  const shop_earnings = amount - barber_earnings

  const { error } = await supabase.from("sales").insert({
    barbershop_id,
    barber_id,
    barber_name,
    service,
    amount,
    commission_percentage,
    barber_earnings,
    shop_earnings,
    payment_method,
    sale_date,
    notes,
  })

  if (error) return { error: error.message }
  revalidatePath("/dashboard")
  revalidatePath("/dashboard/sales")
  return { success: true }
}

export async function deleteSaleAction(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from("sales").delete().eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/dashboard/sales")
  return { success: true }
}

// ─── BARBERS ─────────────────────────────────────────────────────────────────

export async function addBarberAction(formData: FormData) {
  const supabase = await createClient()
  const barbershop_id = formData.get("barbershop_id") as string
  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const commission_percentage = parseFloat(
    formData.get("commission_percentage") as string
  )

  // Check if a user with this email exists in auth
  // We insert a profile row without linking to auth user (barbers may not have logins initially)
  const fakeId = crypto.randomUUID()
  const { error } = await supabase.from("profiles").insert({
    id: fakeId,
    barbershop_id,
    name,
    email,
    commission_percentage,
    role: "barber",
  })

  if (error) return { error: error.message }
  revalidatePath("/dashboard/barbers")
  return { success: true }
}

export async function updateBarberAction(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get("id") as string
  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const commission_percentage = parseFloat(
    formData.get("commission_percentage") as string
  )

  const { error } = await supabase
    .from("profiles")
    .update({ name, email, commission_percentage })
    .eq("id", id)

  if (error) return { error: error.message }
  revalidatePath("/dashboard/barbers")
  return { success: true }
}

export async function deleteBarberAction(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from("profiles").delete().eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/dashboard/barbers")
  return { success: true }
}

// ─── ADVANCES ────────────────────────────────────────────────────────────────

export async function addAdvanceAction(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from("advances").insert({
    barbershop_id: formData.get("barbershop_id"),
    barber_id: (formData.get("barber_id") as string) || null,
    barber_name: formData.get("barber_name"),
    amount: parseFloat(formData.get("amount") as string),
    description: formData.get("description"),
    advance_date: formData.get("advance_date") || new Date().toISOString().split("T")[0],
  })
  if (error) return { error: error.message }
  revalidatePath("/dashboard/barbers")
  return { success: true }
}

export async function deleteAdvanceAction(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from("advances").delete().eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/dashboard/barbers")
  return { success: true }
}

// ─── EXPENSES ────────────────────────────────────────────────────────────────

export async function addExpenseAction(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from("fixed_expenses").insert({
    barbershop_id: formData.get("barbershop_id"),
    expense_name: formData.get("expense_name"),
    amount: parseFloat(formData.get("amount") as string),
    start_date: formData.get("start_date") || null,
    end_date: formData.get("end_date") || null,
    description: formData.get("description") || null,
  })
  if (error) return { error: error.message }
  revalidatePath("/dashboard/expenses")
  return { success: true }
}

export async function deleteExpenseAction(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from("fixed_expenses").delete().eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/dashboard/expenses")
  return { success: true }
}
