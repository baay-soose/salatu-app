import { LogOut, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

function initials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function DashboardPage() {
  const { user, logout } = useAuth()

  if (!user) return null

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌿</span>
            <span className="font-semibold text-emerald-800">Niyya</span>
          </div>
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-emerald-100 text-emerald-800 text-xs font-medium">
                {initials(user.nom_complet)}
              </AvatarFallback>
            </Avatar>
            <Button variant="ghost" size="sm" onClick={logout} className="gap-1.5 text-muted-foreground">
              <LogOut className="h-4 w-4" />
              Se déconnecter
            </Button>
          </div>
        </div>
      </header>

      {/* Contenu */}
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-foreground">
            Bonjour, {user.nom_complet.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Bienvenue sur Niyya — vos communautés de prière collective.
          </p>
        </div>

        {/* Placeholder sessions 5 */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="border-dashed">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                <CardTitle className="text-sm font-medium">Mes communautés</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Créez ou rejoignez une communauté pour commencer.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" className="w-full text-emerald-700 border-emerald-200 hover:bg-emerald-50" disabled>
                Bientôt disponible
              </Button>
            </CardContent>
          </Card>

          <Card className="border-dashed">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="text-base">🤲</span>
                <CardTitle className="text-sm font-medium">Sessions actives</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Vos objectifs de prière en cours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" className="w-full text-emerald-700 border-emerald-200 hover:bg-emerald-50" disabled>
                Bientôt disponible
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
