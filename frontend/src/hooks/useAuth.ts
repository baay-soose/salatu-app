import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authApi } from '@/api/auth'
import { clearTokens, saveTokens } from '@/api/client'
import { parseApiError } from '@/api/errors'
import type { LoginRequest, RegisterRequest } from '@/api/types'

export function useAuth() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const hasToken = !!localStorage.getItem('access_token')

  const { data: user, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const loginMutation = useMutation({
    mutationFn: (data: LoginRequest) => authApi.login(data),
    onSuccess: (tokens) => {
      saveTokens(tokens)
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      navigate('/')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Email ou mot de passe incorrect'))
    },
  })

  const registerMutation = useMutation({
    mutationFn: (data: RegisterRequest) => authApi.register(data),
    onSuccess: async (_user, vars) => {
      const tokens = await authApi.login({ email: vars.email, password: vars.password })
      saveTokens(tokens)
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      toast.success('Compte créé avec succès !')
      navigate('/')
    },
    onError: (err) => {
      toast.error(parseApiError(err, 'Impossible de créer le compte'))
    },
  })

  const logout = () => {
    clearTokens()
    queryClient.clear()
    navigate('/login')
  }

  return {
    user: user ?? null,
    isAuthenticated: !!user,
    isLoading: hasToken && isLoading,
    login: loginMutation.mutateAsync,
    loginError: loginMutation.error,
    loginPending: loginMutation.isPending,
    register: registerMutation.mutateAsync,
    registerError: registerMutation.error,
    registerPending: registerMutation.isPending,
    logout,
  }
}
