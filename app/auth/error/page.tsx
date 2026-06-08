export default function AuthErrorPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground mb-2">Error de autenticación</h1>
        <p className="text-muted-foreground mb-4">
          Hubo un problema con el proceso de autenticación.
        </p>
        <a href="/auth/login" className="text-primary underline">
          Volver al inicio de sesión
        </a>
      </div>
    </div>
  )
}
