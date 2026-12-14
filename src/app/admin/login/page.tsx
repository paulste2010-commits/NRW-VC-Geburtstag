// Admin Login Page
// /admin/login

'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Shield, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Card, { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'

export default function AdminLoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { error: showError } = useToast()

  const callbackUrl = searchParams.get('callbackUrl') || '/admin/dashboard'
  const errorParam = searchParams.get('error')

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        username,
        password,
        redirect: false,
        callbackUrl,
      })

      if (result?.error) {
        setFormError('Ungültige Anmeldedaten')
        showError('Anmeldung fehlgeschlagen', 'Benutzername oder Passwort ist falsch')
      } else {
        router.push(callbackUrl)
        router.refresh()
      }
    } catch {
      setFormError('Ein Fehler ist aufgetreten')
      showError('Fehler', 'Anmeldung fehlgeschlagen')
    } finally {
      setLoading(false)
    }
  }

  // URL Error anzeigen
  if (errorParam === 'CredentialsSignin') {
    setFormError('Ungültige Anmeldedaten')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-nrw-bg-primary">
      {/* Hintergrund Effekte */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-nrw-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-nrw-accent/10 rounded-full blur-3xl" />
      </div>

      <Card variant="elevated" className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-nrw-accent/20 text-nrw-accent mb-4">
            <Shield className="h-8 w-8" />
          </div>
          <CardTitle>Admin Anmeldung</CardTitle>
          <CardDescription>Geschützter Bereich für Administratoren</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError && (
              <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 text-sm flex items-center gap-2"
                   role="alert">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {formError}
              </div>
            )}

            <Input
              label="Benutzername"
              placeholder="Paul"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              disabled={loading}
              icon={<Shield className="h-5 w-5" />}
            />

            <Input
              label="Passwort"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
            />

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              <Loader2 className="h-5 w-5 animate-spin" />
              Anmelden
            </Button>
          </form>

          <div className="mt-6 p-4 rounded-lg bg-nrw-bg-secondary/50 border border-nrw-border">
            <p className="text-sm text-nrw-text-muted text-center">
              Nur für autorisierte Administratoren zugänglich.
              Bei Problemen wende dich an den Server-Owner.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}