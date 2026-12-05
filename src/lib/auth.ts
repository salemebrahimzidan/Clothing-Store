import type { AuthError, Session, User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// Customer accounts use Supabase Auth with the public key only. New accounts
// always get the "customer" role from the database trigger, so signing up here
// can never grant admin access.

export type CustomerDetails = {
  full_name?: string
  phone?: string
  phone2?: string
  city?: string
  district?: string
  address?: string
  lat?: number
  lng?: number
}

type AuthState = { ready: boolean; session: Session | null }

const listeners = new Set<() => void>()
let state: AuthState = { ready: false, session: null }

function emit(next: AuthState) {
  state = next
  listeners.forEach((listener) => listener())
}

void supabase.auth.getSession().then(({ data }) => {
  emit({ ready: true, session: data.session })
  void enforceBlock(data.session)
})
supabase.auth.onAuthStateChange((_event, session) => {
  emit({ ready: true, session })
  // Supabase holds a lock while this callback runs: query after it returns.
  setTimeout(() => void enforceBlock(session), 0)
})
// Re-check when the shopper comes back to the tab, so a block applies
// without waiting for the session to expire.
window.addEventListener('focus', () => void enforceBlock(state.session))

// A customer the store blocked is signed out and sent to the sign-in page,
// which explains why. Signing in again is refused by Supabase (auth ban).
let checking = false
async function enforceBlock(session: Session | null) {
  if (!session || checking) return
  checking = true
  try {
    const { data } = await supabase.from('profiles').select('blocked').eq('id', session.user.id).maybeSingle()
    if (data?.blocked) {
      await supabase.auth.signOut({ scope: 'local' })
      window.location.replace('/account/login?blocked=1')
    }
  } finally {
    checking = false
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAuth() {
  const current = useSyncExternalStore(subscribe, () => state)
  const user: User | null = current.session?.user ?? null
  return {
    ready: current.ready,
    user,
    details: (user?.user_metadata ?? {}) as CustomerDetails,
  }
}

export type AuthErrorCode = 'invalid' | 'notConfirmed' | 'blocked' | 'exists' | 'weak' | 'rate' | 'generic'

function errorCode(error: AuthError): AuthErrorCode {
  const message = error.message.toLowerCase()
  if (error.code === 'invalid_credentials' || message.includes('invalid login')) return 'invalid'
  if (error.code === 'user_banned' || message.includes('banned')) return 'blocked'
  if (error.code === 'email_not_confirmed' || message.includes('not confirmed')) return 'notConfirmed'
  if (error.code === 'user_already_exists' || error.code === 'email_exists' || message.includes('already registered')) return 'exists'
  if (error.code === 'weak_password' || message.includes('password')) return 'weak'
  if (error.status === 429 || message.includes('rate limit')) return 'rate'
  return 'generic'
}

// True when this email belongs to a customer the store blocked. The database
// answers yes/no only; a failed check counts as "not blocked".
async function isEmailBlocked(email: string) {
  const { data, error } = await supabase.rpc('is_email_blocked', { p_email: email.trim() })
  return !error && data === true
}

export async function signIn(email: string, password: string): Promise<AuthErrorCode | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (!error) return null
  const code = errorCode(error)
  // A blocked email shows the blocked notice even with a wrong password.
  if (code !== 'blocked' && code !== 'rate' && (await isEmailBlocked(email))) return 'blocked'
  return code
}

/**
 * Returns "confirm" when the account waits for email activation, "done" when
 * it is signed in straight away, or an error code. One email = one account:
 * Supabase refuses duplicates, and when email confirmation hides that (it
 * returns a user with no identities) we report it as "exists" too.
 */
export async function signUp(
  fullName: string,
  email: string,
  password: string,
): Promise<{ result: 'confirm' | 'done' } | { error: AuthErrorCode }> {
  // Registering again with a blocked email is refused with the blocked notice.
  if (await isEmailBlocked(email)) return { error: 'blocked' }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: `${window.location.origin}/account`,
    },
  })
  if (error) return { error: errorCode(error) }
  if (data.user && (data.user.identities?.length ?? 0) === 0) return { error: 'exists' }
  return { result: data.session ? 'done' : 'confirm' }
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function saveDetails(details: CustomerDetails) {
  const { error } = await supabase.auth.updateUser({ data: details })
  return !error
}
