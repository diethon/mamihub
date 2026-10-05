import { api, jsonBody } from './client';
interface Message { message: string }
export const authApi = {
  changePassword: (currentPassword: string, newPassword: string) => api<Message>('/auth/change-password', jsonBody({ currentPassword, newPassword }, 'PATCH')),
  verifyEmail: (email: string, code: string) => api<Message>('/auth/verify-email', jsonBody({ email, code })),
  resendVerification: (email: string) => api<Message>('/auth/resend-verification', jsonBody({ email })),
  forgotPassword: (email: string) => api<Message>('/auth/forgot-password', jsonBody({ email })),
  resetPassword: (token: string, password: string) => api<Message>('/auth/reset-password', jsonBody({ token, password })),
  logout: (token: string) => api<Message>('/auth/logout', jsonBody({ token })),
};
