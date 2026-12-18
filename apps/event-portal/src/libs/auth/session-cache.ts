/**
 * Better Auth session cookie cache (signed session_data cookie).
 * Reduces DB hits on get-session while keeping token invalidation on sign-out.
 */
export const PORTAL_BETTER_AUTH_COOKIE_CACHE = {
  enabled: true,
  /** seconds — matches Better Auth default when omitted */
  maxAge: 300,
} as const;