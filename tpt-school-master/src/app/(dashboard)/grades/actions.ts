'use server'

import { db } from '@/lib/db'
import { requireRole } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createGradebookAction(formData: FormData) {
  const user = await requireRole(['admin', 'teacher'])

  const name = formData.get('name') as string
  const classId = formData.get('classId') as string
  const termId = formData.get('termId') as string
  const type = formData.get('type') as string
  const maxScore = formData.get('maxScore') ? Number(formData.get('maxScore')) : 100
  const weight = formData.get('weight') ? Number(formData.get('weight')) : 1
  const dueDateStr = formData.get('dueDate') as string
  const description = formData.get('description') as string
  const documentUrl = (formData.get('documentUrl') as string)?.trim() || null

  if (!name || !classId || !termId) {
    return { error: 'Name, class, and term are required' }
  }

  // Teachers can only create gradebooks for their own classes
  if (user.role === 'teacher') {
    const staff = await db.staff.findUnique({ where: { userId: user.id } })
    if (!staff) return { error: 'Staff profile not found' }
    const isTeacher = await db.classTeacher.findFirst({ where: { classId, staffId: staff.id } })
    if (!isTeacher) return { error: 'You are not a teacher of this class' }
  }

  try {
    const gb = await db.gradebook.create({
      data: {
        name,
        classId,
        termId,
        type: type || 'assessment',
        maxScore,
        weight,
        dueDate: dueDateStr ? new Date(dueDateStr) : null,
        description: description || null,
        documentUrl,
      },
    })

    revalidatePath('/grades')
    redirect(`/grades/${gb.id}`)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to create gradebook'
    return { error: msg }
  }
}

export interface GradeEntry {
  studentId: string
  score?: number | null
  grade?: string | null
  comment?: string | null
}

async function requireGradebookAccess(
  gradebookId: string,
  user: { id: string; role: string },
): Promise<{ allowed: boolean; reason: 'allowed' | 'not_found' | 'forbidden'; classId?: string }> {
  const gradebook = await db.gradebook.findUnique({
    where: { id: gradebookId },
    select: { id: true, classId: true },
  })

  if (!gradebook) return { allowed: false, reason: 'not_found' }
  const allowed = user.role === 'admin' || (user.role === 'teacher' &&
    !!(await db.classTeacher.findFirst({
      where: { classId: gradebook.classId, staff: { userId: user.id } },
      select: { classId: true },
    })))
  return allowed
    ? { allowed: true, reason: 'allowed', classId: gradebook.classId }
    : { allowed: false, reason: 'forbidden' }
}

export async function saveGradesAction(gradebookId: string, grades: GradeEntry[]) {
  const user = await requireRole(['admin', 'teacher'])
  const access = await requireGradebookAccess(gradebookId, user)
  if (!access.allowed) {
    return {
      error: access.reason === 'not_found'
        ? 'Gradebook not found'
        : 'You are not authorized to modify this gradebook',
    }
  }
  if (!access.classId || !Array.isArray(grades) || grades.length === 0 || grades.length > 200 ||
      grades.some((entry) => !entry || typeof entry.studentId !== 'string')) {
    return { error: 'Invalid grade entries' }
  }
  if (new Set(grades.map(({ studentId }) => studentId)).size !== grades.length) {
    return { error: 'Duplicate student grade entries' }
  }

  const gradebook = await db.gradebook.findUnique({
    where: { id: gradebookId },
    select: { maxScore: true },
  })
  if (!gradebook) return { error: 'Gradebook not found' }
  if (grades.some(({ score, grade: gradeValue, comment }) =>
    (score != null && (!Number.isFinite(score) || score < 0 || score > gradebook.maxScore)) ||
    (gradeValue != null && (typeof gradeValue !== 'string' || gradeValue.length > 20)) ||
    (comment != null && (typeof comment !== 'string' || comment.length > 2000))
  )) {
    return { error: 'Invalid grade values' }
  }

  const enrolledCount = await db.classEnrolment.count({
    where: {
      classId: access.classId,
      studentId: { in: grades.map(({ studentId }) => studentId) },
      status: 'active',
    },
  })
  if (enrolledCount !== grades.length) return { error: 'One or more students are not enrolled in this class' }

  try {
    await Promise.all(
      grades.map((entry) =>
        db.grade.upsert({
          where: { gradebookId_studentId: { gradebookId, studentId: entry.studentId } },
          create: {
            gradebookId,
            studentId: entry.studentId,
            score: entry.score ?? null,
            grade: entry.grade || null,
            comment: entry.comment || null,
            gradedAt: entry.score != null ? new Date() : null,
            gradedById: entry.score != null ? user.id : null,
          },
          update: {
            score: entry.score ?? null,
            grade: entry.grade || null,
            comment: entry.comment || null,
            gradedAt: entry.score != null ? new Date() : null,
            gradedById: entry.score != null ? user.id : null,
          },
        })
      )
    )

    revalidatePath(`/grades/${gradebookId}`)
    return { success: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to save grades'
    return { error: msg }
  }
}

export async function updateGradeAction(
  gradeId: string,
  data: { score?: number | null; grade?: string | null; comment?: string | null }
) {
  const user = await requireRole(['admin', 'teacher'])

  const grade = await db.grade.findUnique({
    where: { id: gradeId },
    select: { gradebookId: true, studentId: true },
  })
  if (!grade) return { error: 'Grade not found' }

  const access = await requireGradebookAccess(grade.gradebookId, user)
  if (!access.allowed) {
    return {
      error: access.reason === 'not_found'
        ? 'Gradebook not found'
        : 'You are not authorized to modify this gradebook',
    }
  }

  const gradebook = await db.gradebook.findUnique({
    where: { id: grade.gradebookId },
    select: { classId: true, maxScore: true },
  })
  if (!gradebook) return { error: 'Gradebook not found' }
  if (data.score != null && (!Number.isFinite(data.score) || data.score < 0 || data.score > gradebook.maxScore)) {
    return { error: 'Invalid score' }
  }
  if (data.grade != null && (typeof data.grade !== 'string' || data.grade.length > 20)) {
    return { error: 'Invalid grade' }
  }
  if (data.comment != null && (typeof data.comment !== 'string' || data.comment.length > 2000)) {
    return { error: 'Invalid comment' }
  }
  const enrolment = await db.classEnrolment.findUnique({
    where: { classId_studentId: { classId: gradebook.classId, studentId: grade.studentId } },
    select: { status: true },
  })
  if (!enrolment || enrolment.status !== 'active') return { error: 'Student is not enrolled in this class' }

  try {
    await db.grade.update({
      where: { id: gradeId },
      data: {
        score: data.score ?? null,
        grade: data.grade || null,
        comment: data.comment || null,
        gradedAt: data.score != null ? new Date() : null,
        gradedById: data.score != null ? user.id : null,
      },
    })

    const grade = await db.grade.findUnique({ where: { id: gradeId } })
    if (grade) revalidatePath(`/grades/${grade.gradebookId}`)
    return { success: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to update grade'
    return { error: msg }
  }
}
