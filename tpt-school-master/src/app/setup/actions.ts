'use server'

import { requireRole } from '@/lib/auth'
import { db } from '@/lib/db'

type SchoolInfo = {
  name: string
  shortName: string
  address: string
  phone: string
  email: string
  schoolType: string
  currentYear: string
}

export async function completeSetupAction(
  schoolInfo: SchoolInfo,
): Promise<{ success: boolean; error?: string }> {
  await requireRole(['admin'])

  if (!schoolInfo.name?.trim()) {
    return { success: false, error: 'School name is required.' }
  }

  const currentYear = Number.parseInt(schoolInfo.currentYear, 10)
  if (!Number.isInteger(currentYear) || currentYear < 2000 || currentYear > 2100) {
    return { success: false, error: 'A valid current year is required.' }
  }

  try {
    const existing = await db.schoolSettings.findFirst()
    if (existing?.setupComplete) {
      return { success: false, error: 'School setup has already been completed.' }
    }

    const data = {
      name: schoolInfo.name.trim(),
      shortName: schoolInfo.shortName?.trim() || null,
      address: schoolInfo.address?.trim() || null,
      phone: schoolInfo.phone?.trim() || null,
      email: schoolInfo.email?.trim().toLowerCase() || null,
      schoolType: schoolInfo.schoolType,
      currentYear,
      setupComplete: true,
    }

    if (existing) {
      await db.schoolSettings.update({ where: { id: existing.id }, data })
    } else {
      await db.schoolSettings.create({ data })
    }

    return { success: true }
  } catch {
    console.error('[setup] School setup save failed.')
    return { success: false, error: 'Unable to save school setup. Please try again.' }
  }
}
