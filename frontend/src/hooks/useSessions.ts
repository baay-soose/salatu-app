import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { parseApiError, sessionsApi } from '@/api/sessions'
import type { PrayerSessionCreate, PrayerSessionDetail, UpdateSessionRequest } from '@/api/types'

export function getRefetchInterval(data: PrayerSessionDetail | undefined): number | false {
  return data?.status === 'active' ? 5000 : false
}

export function useSessions(communityId: string) {
  return useQuery({
    queryKey: ['sessions', communityId],
    queryFn: () => sessionsApi.list(communityId),
    enabled: Boolean(communityId),
  })
}

export function useSession(sessionId: string) {
  return useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => sessionsApi.get(sessionId),
    enabled: Boolean(sessionId),
    refetchInterval: (query) => getRefetchInterval(query.state.data),
    retry: (failureCount, error: unknown) => {
      if ((error as { response?: { status?: number } })?.response?.status === 404) return false
      return failureCount < 1
    },
  })
}

export function useCreateSession(communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PrayerSessionCreate) => sessionsApi.create(communityId, data),
    onSuccess: (session) => {
      qc.invalidateQueries({ queryKey: ['sessions', communityId] })
      toast.success(`Session « ${session.title} » créée`)
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de créer la session'))
    },
  })
}

export function usePledge(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (count: number) => sessionsApi.reserve(sessionId, count),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Engagement enregistré')
    },
    onError: (err) => {
      toast.error(parseApiError(err, "Impossible d'enregistrer l'engagement"))
    },
  })
}

export function useUpdateProgress(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (completedCount: number) => sessionsApi.updateProgress(sessionId, completedCount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success("Qu'Allah accepte")
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de mettre à jour la progression'))
    },
  })
}

export function useUpdateSession(sessionId: string, communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateSessionRequest) => sessionsApi.update(sessionId, data),
    onSuccess: (session) => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      qc.invalidateQueries({ queryKey: ['sessions', communityId] })
      toast.success(`Session « ${session.title} » mise à jour`)
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de modifier la session'))
    },
  })
}

export function useDeleteSession(sessionId: string, communityId: string) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => sessionsApi.delete(sessionId),
    onSuccess: () => {
      navigate(`/communities/${communityId}`)
      qc.invalidateQueries({ queryKey: ['sessions', communityId] })
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de supprimer la session'))
    },
  })
}

export function useCloseSession(sessionId: string, communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => sessionsApi.close(sessionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      qc.invalidateQueries({ queryKey: ['sessions', communityId] })
      toast.success('Session clôturée')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de clôturer la session'))
    },
  })
}

export function useReserveJuz(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (juzIds: string[]) => sessionsApi.reserveJuz(sessionId, juzIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Juz réservés')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de réserver ces juz'))
    },
  })
}

export function useReleaseJuz(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (juzIds: string[]) => sessionsApi.releaseJuz(sessionId, juzIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Juz libérés')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de libérer ces juz'))
    },
  })
}

export function useCompleteJuz(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (juzIds: string[]) => sessionsApi.completeJuz(sessionId, juzIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Juz complétés !')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de marquer ces juz'))
    },
  })
}

export function useUncompleteJuz(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (juzIds: string[]) => sessionsApi.uncompleteJuz(sessionId, juzIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Complétion annulée')
    },
    onError: (err) => {
      toast.error(parseApiError(err, "Impossible d'annuler la complétion"))
    },
  })
}

export function useAddPledge(sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (additionalCount: number) => sessionsApi.addPledge(sessionId, additionalCount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Engagement étendu')
    },
    onError: (err) => {
      toast.error(parseApiError(err, "Impossible d'ajouter à votre engagement"))
    },
  })
}

export function useLeaveSession(communityId: string, sessionId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => sessionsApi.leaveSession(sessionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', sessionId] })
      qc.invalidateQueries({ queryKey: ['sessions', communityId] })
      qc.invalidateQueries({ queryKey: ['communities', communityId, 'leave-impact'] })
      toast.success('Vous avez quitté cette session')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de quitter cette session'))
    },
  })
}
