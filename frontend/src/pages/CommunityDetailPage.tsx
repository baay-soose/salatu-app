import { useState } from 'react'
import { ChevronLeft, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { useCommunity, useLeaveCommunity } from '@/hooks/useCommunities'
import { useSessions } from '@/hooks/useSessions'
import { CreateSessionDialog } from '@/components/sessions/CreateSessionDialog'
import { SessionCard } from '@/components/sessions/SessionCard'
import { InvitationCodeDisplay } from '@/components/communities/InvitationCodeDisplay'
import { CountTrigger } from '@/components/shared/CountTrigger'
import { MembersSheet } from '@/components/communities/MembersSheet'
import { EditCommunityDialog } from '@/components/communities/EditCommunityDialog'
import { DeleteCommunityDialog } from '@/components/communities/DeleteCommunityDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-12 w-full rounded-lg" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  )
}

export default function CommunityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [createSessionOpen, setCreateSessionOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [membersOpen, setMembersOpen] = useState(false)

  const { data: community, isLoading, isError, error } = useCommunity(id ?? '')
  const { data: sessions = [] } = useSessions(id ?? '')
  const { mutateAsync: leave, isPending: isLeaving } = useLeaveCommunity()

  const is404 =
    isError &&
    (error as { response?: { status?: number } })?.response?.status === 404

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <DetailSkeleton />
      </main>
    )
  }

  if (is404 || !community) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-medium">Communauté introuvable</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Elle n'existe pas ou vous n'en êtes pas membre.
        </p>
        <Button asChild className="mt-6" variant="outline">
          <Link to="/">Retour au dashboard</Link>
        </Button>
      </main>
    )
  }

  if (isError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-muted-foreground">Une erreur est survenue.</p>
        <Button asChild className="mt-4" variant="outline">
          <Link to="/">Retour</Link>
        </Button>
      </main>
    )
  }

  const isAdmin = community.current_user_role === 'admin'
  const currentUserId = user?.id ?? ''

  const handleLeave = async () => {
    try {
      await leave(community.id)
      toast.success(`Vous avez quitté « ${community.name} »`)
      navigate('/')
    } catch {
      // erreur déjà gérée dans le hook
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      {/* Navigation retour */}
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        Mes communautés
      </Link>

      {/* En-tête */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{community.name}</h1>
          {community.description && (
            <p className="mt-1 text-muted-foreground">{community.description}</p>
          )}
        </div>
        {isAdmin && (
          <div className="flex shrink-0 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifier
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              className="gap-1.5 text-destructive hover:border-destructive/50 hover:bg-destructive/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </Button>
          </div>
        )}
      </div>

      {/* Code d'invitation */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Code d'invitation</CardTitle>
        </CardHeader>
        <CardContent>
          {isAdmin ? (
            <InvitationCodeDisplay code={community.invitation_code} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Demandez le code à un administrateur pour inviter de nouveaux membres.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Membres */}
      <CountTrigger
        icon={Users}
        label="Membres"
        count={community.member_count}
        description={`${community.member_count} ${community.member_count > 1 ? 'personnes' : 'personne'}`}
        onClick={() => setMembersOpen(true)}
      />

      {/* Sessions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">Sessions</h2>
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => setCreateSessionOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Nouvelle session
            </Button>
          )}
        </div>

        {sessions.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <p className="text-sm text-muted-foreground">Aucune session pour le moment.</p>
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1"
                  onClick={() => setCreateSessionOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Créer la première session
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        )}
      </div>

      {isAdmin && (
        <CreateSessionDialog
          open={createSessionOpen}
          onOpenChange={setCreateSessionOpen}
          communityId={id ?? ''}
        />
      )}

      {isAdmin && (
        <EditCommunityDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          communityId={community.id}
          currentName={community.name}
          currentDescription={community.description}
        />
      )}

      {isAdmin && (
        <DeleteCommunityDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          communityId={community.id}
          communityName={community.name}
        />
      )}

      {/* Quitter la communauté */}
      <div className="pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLeaveOpen(true)}
          className="text-muted-foreground hover:text-destructive hover:border-destructive/50"
        >
          Quitter la communauté
        </Button>
      </div>

      {/* Sheet membres */}
      <MembersSheet
        open={membersOpen}
        onOpenChange={setMembersOpen}
        community={community}
        currentUserId={currentUserId}
        isCurrentUserAdmin={isAdmin}
      />

      {/* Dialog confirmation quitter */}
      <Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Quitter cette communauté ?</DialogTitle>
            <DialogDescription>
              Vous n'aurez plus accès aux sessions et aux membres de{' '}
              <strong>{community.name}</strong>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setLeaveOpen(false)}
              disabled={isLeaving}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleLeave}
              disabled={isLeaving}
            >
              {isLeaving ? 'Départ…' : 'Quitter'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
