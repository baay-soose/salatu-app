import { apiClient } from './client'
import type { LoginRequest, RegisterRequest, TokenPair, User } from './types'

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<TokenPair>('/auth/login', data).then((r) => r.data),

  register: (data: RegisterRequest) =>
    apiClient.post<User>('/auth/register', data).then((r) => r.data),

  refresh: (refreshToken: string) =>
    apiClient
      .post<TokenPair>('/auth/refresh', { refresh_token: refreshToken })
      .then((r) => r.data),

  me: () => apiClient.get<User>('/auth/me').then((r) => r.data),

  verifyEmail: (token: string) =>
    apiClient
      .post<TokenPair>(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.data),

  resendVerification: (email: string) =>
    apiClient
      .post<{ message: string }>('/auth/resend-verification', { email })
      .then((r) => r.data),
}
