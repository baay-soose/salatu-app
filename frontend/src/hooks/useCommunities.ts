import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { communitiesApi, extractErrorMessage } from '@/api/communities'
import type { CreateCommunityRequest, JoinCommunityRequest, UpdateCommunityRequest } from '@/api/types'

export function useMyCommunities() {
  return useQuery({
    queryKey: ['communities'],
    queryFn: communitiesApi.list,
  })
}

export function useCommunity(id: string) {
  return useQuery({
    queryKey: ['communities', id],
    queryFn: () => communitiesApi.get(id),
    enabled: !!id,
    retry: (count, err) => {
      const status = (err as { response?: { status?: number } })?.response?.status
      return status !== 404 && count < 2
    },
  })
}

export function useCreateCommunity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCommunityRequest) => communitiesApi.create(data),
    onSuccess: (comm) => {
      qc.invalidateQueries({ queryKey: ['communities'] })
      toast.success(`Communauté « ${comm.name} » créée`)
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de créer la communauté'))
    },
  })
}

export function useUpdateCommunity(communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateCommunityRequest) => communitiesApi.update(communityId, data),
    onSuccess: (comm) => {
      qc.invalidateQueries({ queryKey: ['communities'] })
      qc.invalidateQueries({ queryKey: ['communities', communityId] })
      toast.success(`Communauté « ${comm.name} » mise à jour`)
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de modifier la communauté'))
    },
  })
}

export function useDeleteCommunity() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (id: string) => communitiesApi.delete(id),
    onSuccess: () => {
      navigate('/')
      qc.invalidateQueries({ queryKey: ['communities'] })
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de supprimer la communauté'))
    },
  })
}

export function useJoinCommunity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: JoinCommunityRequest) => communitiesApi.join(data),
    onSuccess: (comm) => {
      qc.invalidateQueries({ queryKey: ['communities'] })
      toast.success(`Vous avez rejoint « ${comm.name} »`)
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, "Code d'invitation invalide"))
    },
  })
}

export function useLeaveImpact(communityId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['communities', communityId, 'leave-impact'],
    queryFn: () => communitiesApi.leaveImpact(communityId),
    enabled: enabled && !!communityId,
  })
}

export function useLeaveCommunity() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (communityId: string) => communitiesApi.leave(communityId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['communities'] })
      navigate('/')
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de quitter la communauté'))
    },
  })
}

export function useRemoveMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ communityId, userId }: { communityId: string; userId: string }) =>
      communitiesApi.removeMember(communityId, userId),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['communities', vars.communityId] })
      toast.success('Membre retiré')
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de retirer ce membre'))
    },
  })
}

export function usePromoteMember(communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => communitiesApi.promoteMember(communityId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['communities', communityId] })
      toast.success('Membre promu admin')
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de promouvoir ce membre'))
    },
  })
}

export function useDemoteMember(communityId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => communitiesApi.demoteMember(communityId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['communities', communityId] })
      toast.success('Admin rétrogradé membre')
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Impossible de rétrograder cet admin'))
    },
  })
}
