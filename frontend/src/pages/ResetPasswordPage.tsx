import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authApi } from '@/api/auth'
import { saveTokens } from '@/api/client'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const schema = z
  .object({
    new_password: z
      .string()
      .min(8, 'Au moins 8 caractères')
      .refine((v) => /[a-zA-Z]/.test(v), 'Doit contenir au moins une lettre')
      .refine((v) => /[0-9]/.test(v), 'Doit contenir au moins un chiffre'),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })

type FormValues = z.infer<typeof schema>

type PageState = 'loading' | 'invalid' | 'form' | 'success'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [pageState, setPageState] = useState<PageState>('loading')
  const [submitPending, setSubmitPending] = useState(false)
  const calledRef = useRef(false)

  const token = searchParams.get('token') ?? ''

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true

    if (!token) {
      setPageState('invalid')
      return
    }

    authApi
      .verifyResetToken(token)
      .then(() => setPageState('form'))
      .catch(() => setPageState('invalid'))
  }, [token])

  const onSubmit = async (data: FormValues) => {
    setSubmitPending(true)
    try {
      const tokens = await authApi.resetPassword(token, data.new_password)
      saveTokens(tokens)
      setPageState('success')
    } catch {
      setPageState('invalid')
    } finally {
      setSubmitPending(false)
    }
  }

  useEffect(() => {
    if (pageState === 'success') {
      const timer = setTimeout(() => navigate('/', { replace: true }), 2000)
      return () => clearTimeout(timer)
    }
  }, [pageState, navigate])

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-emerald-50 to-white dark:from-gray-950 dark:to-gray-900 px-4">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="mb-8 text-center flex flex-col items-center">
          <Logo size={48} showText />
        </div>

        <Card className="w-full max-w-sm shadow-sm">
          {pageState === 'loading' && (
            <CardHeader>
              <CardDescription className="text-center py-4">Vérification du lien…</CardDescription>
            </CardHeader>
          )}

          {pageState === 'invalid' && (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl">Lien invalide ou expiré</CardTitle>
                <CardDescription>
                  Ce lien de réinitialisation est invalide ou a déjà été utilisé.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Link to="/forgot-password" className="text-sm text-emerald-700 hover:underline font-medium">
                  Demander un nouveau lien
                </Link>
              </CardFooter>
            </>
          )}

          {pageState === 'form' && (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl">Nouveau mot de passe</CardTitle>
                <CardDescription>Choisissez un nouveau mot de passe sécurisé.</CardDescription>
              </CardHeader>

              <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="new_password">Nouveau mot de passe</Label>
                    <Input
                      id="new_password"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      {...register('new_password')}
                    />
                    {errors.new_password && (
                      <p className="text-xs text-destructive">{errors.new_password.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm_password">Confirmer le mot de passe</Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      {...register('confirm_password')}
                    />
                    {errors.confirm_password && (
                      <p className="text-xs text-destructive">{errors.confirm_password.message}</p>
                    )}
                  </div>
                </CardContent>

                <CardFooter>
                  <Button type="submit" className="w-full" disabled={submitPending}>
                    {submitPending ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
                  </Button>
                </CardFooter>
              </form>
            </>
          )}

          {pageState === 'success' && (
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl text-emerald-700">Mot de passe modifié !</CardTitle>
              <CardDescription>
                Votre mot de passe a été réinitialisé avec succès. Vous allez être redirigé…
              </CardDescription>
            </CardHeader>
          )}
        </Card>
      </div>

      <footer className="py-3 text-sm text-slate-500 dark:text-gray-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
