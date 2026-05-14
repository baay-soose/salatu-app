import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Clock, Pencil, Sparkles, Target, Trash2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useCommunity } from '@/hooks/useCommunities'
import { useCloseSession, usePledge, useSession, useUpdateProgress } from '@/hooks/useSessions'
import { SESSION_TYPE_META } from '@/lib/sessionPresets'
import { CollectiveProgressBar } from '@/components/sessions/CollectiveProgressBar'
import { MyContributionCard } from '@/components/sessions/MyContributionCard'
import { PledgeDialog } from '@/components/sessions/PledgeDialog'
import { ProgressDialog } from '@/components/sessions/ProgressDialog'
import { EditSessionDialog } from '@/components/sessions/EditSessionDialog'
import { DeleteSessionDialog } from '@/components/sessions/DeleteSessionDialog'
import { Badge } from '@/components/ui/badge'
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

const STATUS_LABEL: Record<string, string> = {
  active: 'Active',
  complete: 'Clôturée',
  archived: 'Archivée',
}
const STATUS_CLASS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  complete: 'bg-blue-100 text-blue-700',
  archived: 'bg-gray-100 text-gray-600',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  )
}

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { user } = useAuth()
  const [pledgeOpen, setPledgeOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: session, isLoading, isError, error } = useSession(sessionId ?? '')
  const { data: community } = useCommunity(session?.community_id ?? '')
  const { mutateAsync: pledge, isPending: isPledging } = usePledge(sessionId ?? '')
  const { mutateAsync: updateProgress, isPending: isUpdating } = useUpdateProgress(sessionId ?? '')
  const { mutateAsync: closeSession, isPending: isClosing } = useCloseSession(
    sessionId ?? '',
    session?.community_id ?? '',
  )

  const is404 =
    isError && (error as { response?: { status?: number } })?.response?.status === 404

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <DetailSkeleton />
      </main>
    )
  }

  if (is404 || !session) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-medium">Session introuvable</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Elle n'existe pas ou vous n'avez pas accès à cette communauté.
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

  const isAdmin = community?.current_user_role === 'admin'
  const isActive = session.status === 'active'
  const isQuran = session.session_type === 'quran'
  const typeMeta = SESSION_TYPE_META[session.session_type]
  const myContribution = session.my_contribution
  const isCelebrating = session.completion_percentage >= 100

  // Stats selon le type
  const targetCount = isQuran ? (session.juz_total ?? 0) : (session.target_count ?? 0)
  const totalReserved = isQuran ? (session.juz_reserved ?? 0) : (session.total_pledged ?? 0)
  const totalCompleted = isQuran ? (session.juz_completed ?? 0) : (session.total_completed ?? 0)

  const available =
    !isQuran
      ? (session.target_count ?? 0) - (session.total_pledged ?? 0) + (myContribution?.reserved_count ?? 0)
      : 0

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      {/* Back navigation */}
      <Link
        to={`/communities/${session.community_id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        Communauté
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={STATUS_CLASS[session.status]}>{STATUS_LABEL[session.status]}</Badge>
            <span className="text-sm text-muted-foreground">
              {typeMeta.emoji} {typeMeta.label}
              {session.content_name && ` · ${session.content_name}`}
            </span>
          </div>
          <h1 className="text-2xl font-semibold leading-tight">{session.title}</h1>
          {session.deadline && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Jusqu'au {formatDate(session.deadline)}</span>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            {isActive && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditOpen(true)}
                className="gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                Modifier
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              className="gap-1.5 text-destructive hover:border-destructive/50 hover:bg-destructive/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </Button>
            {isActive && (
              <Button variant="outline" size="sm" onClick={() => setCloseOpen(true)}>
                Clôturer
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Celebration banner */}
      {isCelebrating && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center gap-3 py-4">
            <Sparkles className="h-6 w-6 text-primary shrink-0" />
            <div>
              <p className="font-semibold text-primary">Objectif atteint !</p>
              <p className="text-sm text-muted-foreground">
                100% complétées — BarakAllahu fikum
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Collective progress */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-5 w-5 text-primary" />
            Progression collective
            {!isQuran && session.target_count != null && (
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                objectif {session.target_count.toLocaleString()}
              </span>
            )}
            {isQuran && session.juz_total != null && (
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                {session.juz_total} juz
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CollectiveProgressBar
            targetCount={targetCount}
            totalReserved={totalReserved}
            totalCompleted={totalCompleted}
            completionPercentage={session.completion_percentage}
          />
        </CardContent>
      </Card>

      {/* My contribution — DRUSS/WIRD only */}
      {!isQuran && (
        <MyContributionCard
          myContribution={myContribution ?? undefined}
          sessionStatus={session.status}
          onPledge={() => setPledgeOpen(true)}
          onUpdateProgress={() => setProgressOpen(true)}
        />
      )}

      {/* Contributors list — DRUSS/WIRD */}
      {!isQuran && session.contributions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Participants · {session.contributions.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y px-4">
            {session.contributions.map((c) => {
              const pct =
                c.reserved_count > 0
                  ? Math.round((c.completed_count / c.reserved_count) * 100)
                  : 0
              return (
                <div key={c.user_id} className="flex items-center justify-between py-3">
                  <span className="text-sm font-medium">{c.full_name}</span>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>
                      {c.completed_count.toLocaleString()}/{c.reserved_count.toLocaleString()}
                    </span>
                    <span
                      className={`tabular-nums font-medium ${pct >= 100 ? 'text-emerald-600' : 'text-primary'}`}
                    >
                      {pct}%
                    </span>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* QURAN placeholder — Session 12 */}
      {isQuran && (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            La grille des juz sera disponible dans la prochaine session.
          </CardContent>
        </Card>
      )}

      {/* Pledge dialog — DRUSS/WIRD */}
      {!isQuran && (
        <PledgeDialog
          open={pledgeOpen}
          onOpenChange={setPledgeOpen}
          available={available}
          currentPledge={myContribution?.reserved_count}
          isPending={isPledging}
          onSubmit={async (count) => {
            await pledge(count)
          }}
        />
      )}

      {/* Progress dialog — DRUSS/WIRD */}
      {!isQuran && myContribution && (
        <ProgressDialog
          open={progressOpen}
          onOpenChange={setProgressOpen}
          pledged={myContribution.reserved_count}
          currentCompleted={myContribution.completed_count}
          isPending={isUpdating}
          onSubmit={async (completedCount) => {
            await updateProgress(completedCount)
          }}
        />
      )}

      {/* Edit session dialog */}
      {isAdmin && isActive && (
        <EditSessionDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          sessionId={sessionId ?? ''}
          communityId={session.community_id}
          currentTitle={session.title}
          currentContentName={session.content_name}
          currentTargetCount={session.target_count}
          currentDeadline={session.deadline}
          showTargetCount={!isQuran}
        />
      )}

      {/* Delete session dialog */}
      {isAdmin && (
        <DeleteSessionDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          sessionId={sessionId ?? ''}
          communityId={session.community_id}
          sessionTitle={session.title}
        />
      )}

      {/* Close session dialog */}
      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Clôturer cette session ?</DialogTitle>
            <DialogDescription>
              La session sera marquée comme terminée. Les membres ne pourront plus s'engager ni
              déclarer de progression.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCloseOpen(false)}
              disabled={isClosing}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              disabled={isClosing}
              onClick={async () => {
                await closeSession()
                setCloseOpen(false)
              }}
            >
              {isClosing ? 'Clôture…' : 'Clôturer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
