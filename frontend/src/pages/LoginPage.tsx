import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { authApi } from '@/api/auth'
import { parseEmailNotVerified } from '@/api/errors'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const schema = z.object({
  email: z.string().email('Adresse email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

type FormValues = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, loginPending, isAuthenticated } = useAuth()
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const [resendPending, setResendPending] = useState(false)
  const [rateLimited, setRateLimited] = useState<{ retryAfter: number } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  const onSubmit = async (data: FormValues) => {
    setRateLimited(null)
    try {
      await login(data)
    } catch (err) {
      const notVerified = parseEmailNotVerified(err)
      if (notVerified) {
        setUnverifiedEmail(notVerified.email)
        return
      }
      const e = err as { response?: { status?: number; data?: { detail?: { retry_after_seconds?: number } } } }
      if (e?.response?.status === 429) {
        const retryAfter = e.response?.data?.detail?.retry_after_seconds ?? 900
        setRateLimited({ retryAfter })
      }
    }
  }

  const handleResend = async () => {
    if (!unverifiedEmail) return
    setResendPending(true)
    try {
      await authApi.resendVerification(unverifiedEmail)
      toast.success('Email de vérification renvoyé !')
    } catch {
      toast.error('Impossible de renvoyer le lien, réessayez plus tard.')
    } finally {
      setResendPending(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-emerald-50 to-white dark:from-gray-950 dark:to-gray-900 px-4">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="mb-8 text-center flex flex-col items-center">
          <Logo size={48} showText />
          <p className="text-sm text-muted-foreground mt-2">Vos intentions collectives, en un seul endroit</p>
        </div>

        {unverifiedEmail && (
          <div className="w-full max-w-sm mb-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium mb-1">Email non vérifié</p>
            <p className="text-amber-700 dark:text-amber-400 mb-2">
              Vérifiez votre boîte mail ({unverifiedEmail}) et cliquez sur le lien de confirmation.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="border-amber-300 text-amber-800 hover:bg-amber-100"
              onClick={handleResend}
              disabled={resendPending}
            >
              {resendPending ? 'Envoi…' : 'Renvoyer le lien'}
            </Button>
          </div>
        )}

        {rateLimited && (
          <div className="w-full max-w-sm mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30 px-4 py-3 text-sm text-red-900 dark:text-red-300">
            <p className="font-medium mb-1">Trop de tentatives</p>
            <p className="text-red-800 dark:text-red-400 mt-1">
              Pour des raisons de sécurité, vous devez patienter{' '}
              {Math.ceil(rateLimited.retryAfter / 60)} minutes avant de réessayer.
            </p>
            <p className="text-xs text-red-700 dark:text-red-500 mt-2">
              Si vous avez oublié votre mot de passe, utilisez{' '}
              <Link to="/forgot-password" className="underline font-medium">
                la récupération
              </Link>
              .
            </p>
          </div>
        )}

      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl">Se connecter</CardTitle>
          <CardDescription>Entrez vos identifiants pour accéder à votre compte</CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="vous@exemple.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={loginPending}>
              {loginPending ? 'Connexion…' : 'Se connecter'}
            </Button>
            <Link to="/forgot-password" className="text-sm text-muted-foreground hover:underline">
              Mot de passe oublié ?
            </Link>
            <p className="text-sm text-muted-foreground">
              Pas encore de compte ?{' '}
              <Link to="/register" className="text-emerald-700 hover:underline font-medium">
                S'inscrire
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
      </div>

      <footer className="py-3 text-sm text-slate-500 dark:text-gray-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
