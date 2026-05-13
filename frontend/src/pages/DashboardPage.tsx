import { useState } from 'react'
import { LogIn, Plus, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useMyCommunities } from '@/hooks/useCommunities'
import { CommunityCard } from '@/components/communities/CommunityCard'
import { CreateCommunityDialog } from '@/components/communities/CreateCommunityDialog'
import { JoinCommunityDialog } from '@/components/communities/JoinCommunityDialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function CommunitiesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="p-5 space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-1/2" />
        </Card>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { data: communities, isLoading, isError, refetch } = useMyCommunities()
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)

  if (!user) return null

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      {/* En-tête de page */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Bonjour, {user.nom_complet.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Mes communautés de prière</p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setJoinOpen(true)} className="gap-1.5">
            <LogIn className="h-4 w-4" />
            Rejoindre
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Créer une communauté
          </Button>
        </div>
      </div>

      {/* Contenu */}
      {isLoading && <CommunitiesSkeleton />}

      {isError && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-muted-foreground">Une erreur est survenue.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {!isLoading && !isError && communities && communities.length === 0 && (
        <Card className="flex flex-col items-center gap-4 py-16 text-center px-6 border-dashed">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
            <Users className="h-6 w-6 text-emerald-700" />
          </div>
          <div>
            <p className="font-medium">Aucune communauté pour l'instant</p>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
              Créez-en une ou rejoignez-en une existante avec un code d'invitation.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setJoinOpen(true)}>
              Rejoindre
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Créer une communauté
            </Button>
          </div>
        </Card>
      )}

      {!isLoading && !isError && communities && communities.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {communities.map((c) => (
            <CommunityCard key={c.id} community={c} />
          ))}
        </div>
      )}

      <CreateCommunityDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinCommunityDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </main>
  )
}
