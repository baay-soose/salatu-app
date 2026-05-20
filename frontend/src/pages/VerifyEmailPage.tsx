import { useEffect, useRef, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { authApi } from '@/api/auth'
import { saveTokens } from '@/api/client'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

type State = 'loading' | 'success' | 'error'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [state, setState] = useState<State>('loading')
  // Guard against React StrictMode double-invocation (preserves ref across remount)
  const calledRef = useRef(false)

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true

    const token = searchParams.get('token')
    if (!token) {
      setState('error')
      return
    }

    authApi
      .verifyEmail(token)
      .then((tokens) => {
        saveTokens(tokens)
        setState('success')
      })
      .catch(() => {
        setState('error')
      })
  }, [searchParams])

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-emerald-50 to-white dark:from-gray-950 dark:to-gray-900 px-4">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="mb-8 text-center flex flex-col items-center">
          <Logo size={48} showText />
        </div>

        <Card className="w-full max-w-sm shadow-sm text-center">
          <CardHeader className="space-y-3">
            <div className="flex justify-center">
              {state === 'loading' && (
                <Loader2 className="h-12 w-12 text-emerald-600 animate-spin" />
              )}
              {state === 'success' && (
                <CheckCircle className="h-12 w-12 text-emerald-600" />
              )}
              {state === 'error' && (
                <XCircle className="h-12 w-12 text-destructive" />
              )}
            </div>

            <CardTitle className="text-xl">
              {state === 'loading' && 'Vérification en cours…'}
              {state === 'success' && 'Email vérifié !'}
              {state === 'error' && 'Lien invalide ou expiré'}
            </CardTitle>

            <CardDescription>
              {state === 'loading' && 'Veuillez patienter quelques instants.'}
              {state === 'success' && 'Votre adresse email a bien été confirmée. Vous pouvez maintenant accéder à votre compte.'}
              {state === 'error' && 'Ce lien de vérification est invalide ou a déjà été utilisé. Connectez-vous pour en recevoir un nouveau.'}
            </CardDescription>
          </CardHeader>

          {state !== 'loading' && (
            <CardContent>
              {state === 'success' ? (
                <Button className="w-full" onClick={() => navigate('/')}>
                  Accéder à mon compte
                </Button>
              ) : (
                <div className="space-y-3">
                  <Button variant="outline" className="w-full" asChild>
                    <Link to="/login">Se connecter</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      </div>

      <footer className="py-6 text-sm text-slate-500 dark:text-gray-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
