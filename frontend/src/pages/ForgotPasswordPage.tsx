import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authApi } from '@/api/auth'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const schema = z.object({
  email: z.string().email('Adresse email invalide'),
})

type FormValues = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormValues) => {
    setPending(true)
    try {
      await authApi.forgotPassword(data.email)
    } finally {
      setPending(false)
      setSent(true)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-emerald-50 to-white dark:from-gray-950 dark:to-gray-900 px-4">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="mb-8 text-center flex flex-col items-center">
          <Logo size={48} showText />
        </div>

        <Card className="w-full max-w-sm shadow-sm">
          {sent ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl">Vérifiez vos emails</CardTitle>
                <CardDescription>
                  Si cette adresse est associée à un compte vérifié, vous recevrez un lien de réinitialisation dans quelques instants.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Link to="/login" className="text-sm text-emerald-700 hover:underline font-medium">
                  Retour à la connexion
                </Link>
              </CardFooter>
            </>
          ) : (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl">Mot de passe oublié</CardTitle>
                <CardDescription>
                  Entrez votre adresse email et nous vous enverrons un lien de réinitialisation.
                </CardDescription>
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
                </CardContent>

                <CardFooter className="flex flex-col gap-3">
                  <Button type="submit" className="w-full" disabled={pending}>
                    {pending ? 'Envoi…' : 'Envoyer le lien'}
                  </Button>
                  <Link to="/login" className="text-sm text-muted-foreground hover:underline">
                    Retour à la connexion
                  </Link>
                </CardFooter>
              </form>
            </>
          )}
        </Card>
      </div>

      <footer className="py-3 text-sm text-slate-500 dark:text-gray-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
