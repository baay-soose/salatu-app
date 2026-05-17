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

  forgotPassword: (email: string) =>
    apiClient
      .post<{ message: string }>('/auth/forgot-password', { email })
      .then((r) => r.data),

  verifyResetToken: (token: string) =>
    apiClient
      .get<{ valid: boolean }>(`/auth/reset-password/verify-token?token=${encodeURIComponent(token)}`)
      .then((r) => r.data),

  resetPassword: (token: string, new_password: string) =>
    apiClient
      .post<TokenPair>('/auth/reset-password', { token, new_password })
      .then((r) => r.data),

  updateProfile: (payload: { full_name?: string }) =>
    apiClient.patch<User>('/auth/me', payload).then((r) => r.data),

  changePassword: (current_password: string, new_password: string) =>
    apiClient
      .post<{ message: string }>('/auth/me/change-password', { current_password, new_password })
      .then((r) => r.data),
}
