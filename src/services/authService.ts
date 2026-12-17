import { API_BASE_URL } from './api'

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  connected: boolean
  endpoint: string
  message: string
}

/**
 * Placeholder login handler prepared for future Java Spring Boot backend integration
 * (e.g., POST `${API_BASE_URL}/auth/login`).
 * Does not perform fake authentication or check hardcoded credentials.
 */
export async function submitLoginPlaceholder(
  payload: LoginRequest
): Promise<LoginResponse> {
  const endpoint = `${API_BASE_URL}/auth/login`
  if (!payload.email.trim() || !payload.password) {
    return {
      connected: false,
      endpoint,
      message: 'Email and password are required before submitting.',
    }
  }

  return {
    connected: false,
    endpoint,
    message: `Placeholder handler triggered for ${payload.email.trim()}. Backend authentication (${endpoint}) is not connected in this frontend-only phase.`,
  }
}
