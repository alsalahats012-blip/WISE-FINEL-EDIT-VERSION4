'use server'

import { randomBytes } from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { UserRole } from '@/generated/prisma/client'
import { hashPassword, requireRole } from '@/lib/auth'
import { normalizeEmail } from '@/lib/identity.mjs'
import { db } from '@/lib/db'

const ACCOUNT_ROLES = ['admin', 'teacher', 'student', 'parent'] as const satisfies readonly UserRole[]

function newProfileId(prefix: string): string {
  return `${prefix}-${randomBytes(8).toString('hex').toUpperCase()}`
}

export async function createAccountAction(formData: FormData): Promise<void> {
  await requireRole(['admin'])

  const name = String(formData.get('name') ?? '').trim()
  const email = normalizeEmail(String(formData.get('email') ?? ''))
  const password = String(formData.get('password') ?? '')
  const roleValue = String(formData.get('role') ?? '')
  const existingStudentId = String(formData.get('existingStudentId') ?? '').trim()

  const error = (reason: string): never => redirect(`/settings/accounts?error=${reason}`)

  if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error('invalid')
  if (password.length < 12 || password.length > 128) error('password')
  const role = ACCOUNT_ROLES.find((candidate) => candidate === roleValue)
  if (!role) return error('role')

  const passwordHash = await hashPassword(password)
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          active: true,
          mustChangePassword: false,
        },
        select: { id: true },
      })

      if (role === 'teacher') {
        await tx.staff.create({
          data: { userId: user.id, employeeId: newProfileId('EMP') },
        })
      } else if (role === 'student') {
        if (existingStudentId) {
          const linked = await tx.student.updateMany({
            where: { id: existingStudentId, userId: null },
            data: { userId: user.id },
          })
          if (linked.count !== 1) throw new Error('STUDENT_LINK_UNAVAILABLE')
        } else {
          await tx.student.create({
            data: {
              userId: user.id,
              studentId: newProfileId('STU'),
            },
          })
        }
      } else if (role === 'parent') {
        await tx.parent.create({ data: { userId: user.id } })
      }
    })
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'STUDENT_LINK_UNAVAILABLE') error('student')
    if (
      cause &&
      typeof cause === 'object' &&
      'code' in cause &&
      cause.code === 'P2002'
    ) {
      error('duplicate')
    }
    console.error('[accounts] Account provisioning failed.')
    error('failed')
  }

  revalidatePath('/settings/accounts')
  if (role === 'teacher') revalidatePath('/staff')
  if (role === 'student') revalidatePath('/students')
  redirect(`/settings/accounts?created=${role}`)
}
