import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { MailCheck } from 'lucide-react'
import { authApi } from '@/api/auth'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function CheckEmailPage() {
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email ?? ''
  const [resendPending, setResendPending] = useState(false)

  const handleResend = async () => {
    if (!email) return
    setResendPending(true)
    try {
      await authApi.resendVerification(email)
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
        </div>

        <Card className="w-full max-w-sm shadow-sm text-center">
          <CardHeader className="space-y-3">
            <div className="flex justify-center">
              <MailCheck className="h-12 w-12 text-emerald-600" />
            </div>
            <CardTitle className="text-xl">Vérifiez votre email</CardTitle>
            <CardDescription>
              Un lien de confirmation a été envoyé
              {email ? (
                <> à <span className="font-medium text-foreground">{email}</span></>
              ) : (
                ' à votre adresse email'
              )}.
              Cliquez sur ce lien pour activer votre compte.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Vous n'avez pas reçu l'email ? Vérifiez vos spams ou renvoyez le lien.
            </p>

            {email && (
              <Button
                variant="outline"
                className="w-full"
                onClick={handleResend}
                disabled={resendPending}
              >
                {resendPending ? 'Envoi…' : 'Renvoyer le lien'}
              </Button>
            )}

            <p className="text-sm text-muted-foreground">
              <Link to="/login" className="text-emerald-700 hover:underline font-medium">
                Retour à la connexion
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      <footer className="py-6 text-sm text-slate-500 dark:text-gray-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
