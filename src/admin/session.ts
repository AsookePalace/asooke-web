// The signed-in admin's session token, kept in this browser until it expires (12 hours) or they sign out.
import { createContext, useContext } from 'react'

const STORAGE_KEY = 'asooke-admin-session'

export type AdminRole = 'admin' | 'viewer'
export type Session = { token: string; email: string; name: string; role: AdminRole; expiresAt: string }
export type Me = { email: string; name: string; role: AdminRole }

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

export function saveSession(session: Session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage blocked (e.g. private mode): the session lasts until the page closes.
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}

export const MeContext = createContext<Me | null>(null)

/** The signed-in person. Viewers can look at everything but not change it. */
export function useMe() {
  const me = useContext(MeContext)
  if (!me) throw new Error('useMe must be used inside the signed-in admin area')
  return { ...me, canWrite: me.role === 'admin' }
}
