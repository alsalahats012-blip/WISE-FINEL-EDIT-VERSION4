'use server'

import { signIn } from '@/lib/auth'
import { checkLoginRateLimit, recordLoginAttempt } from '@/lib/rate-limit'
import { normalizeEmail } from '@/lib/identity.mjs'
import { headers } from 'next/headers'

export async function loginAction(
  email: string,
  password: string,
  requestedRole: string,
): Promise<{ success: boolean; error?: string }> {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail || !password || !requestedRole) {
    return { success: false, error: 'Invalid email, password, or portal.' }
  }

  try {
    const headersList = await headers()
    const ip =
      headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      headersList.get('x-real-ip') ??
      'unknown'

    let rateCheck
    try {
      rateCheck = await checkLoginRateLimit(normalizedEmail, ip)
    } catch {
      console.error('[auth] Login rate-limit verification failed.')
      return { success: false, error: 'Unable to sign in temporarily. Please try again.' }
    }

    if (!rateCheck.allowed) {
      return { success: false, error: rateCheck.error }
    }

    const result = await signIn(normalizedEmail, password, requestedRole)
    await recordLoginAttempt(normalizedEmail, ip, result.success)
    return result
  } catch {
    console.error('[auth] Login request failed.')
    return { success: false, error: 'Unable to sign in temporarily. Please try again.' }
  }
}
