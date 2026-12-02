'use server'

import { randomInt } from 'node:crypto'
import { db } from '@/lib/db'
import { requireRole } from '@/lib/auth'
import { getAssignedStudentIds, hasClassScope } from '@/lib/authorization'
import { revalidatePath } from 'next/cache'
import { checkTruancyAction } from '@/app/(dashboard)/behaviour/actions'

export interface AttendanceRecord {
  studentId: string
  status: string
  notes?: string
}

export async function saveAttendanceAction(
  classId: string,
  records: AttendanceRecord[]
) {
  const session = await requireRole(['admin', 'teacher'])
  // Validate attendance records before writing to the database.
  if (
    !Array.isArray(records) ||
    records.length === 0 ||
    records.length > 200
  ) {
    return { error: 'Invalid attendance records' }
  }

  const validStatuses = ['present', 'absent', 'late', 'excused']

  if (
    records.some(
      (record) =>
        !record ||
        typeof record.studentId !== 'string' ||
        !validStatuses.includes(record.status) ||
        (record.notes !== undefined &&
          (typeof record.notes !== 'string' || record.notes.length > 1000))
    )
  ) {
    return { error: 'Invalid attendance data' }
  }

  const studentIds = records.map((record) => record.studentId)

  if (new Set(studentIds).size !== studentIds.length) {
    return { error: 'Duplicate student records' }
  }

  // Teachers must be assigned to the requested class.
  if (!(await hasClassScope(session, classId))) {
    return { error: 'You are not assigned to this class' }
  }

  // Every student must have an active enrolment in the class.
  const enrolledCount = await db.classEnrolment.count({
    where: {
      classId,
      studentId: { in: studentIds },
      status: 'active',
    },
  })

  if (enrolledCount !== studentIds.length) {
    return { error: 'One or more students are not enrolled in this class' }
  }
  // Find the current term
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const term = await db.term.findFirst({
    where: {
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
    },
    orderBy: { startDate: 'desc' },
  })

  if (!term) {
    return { error: 'No active term found for today' }
  }

  try {
    // Upsert each attendance record
    await Promise.all(
      records.map((record) =>
        db.attendance.upsert({
          where: { studentId_date: { studentId: record.studentId, date: today } },
          create: {
            studentId: record.studentId,
            termId: term.id,
            date: today,
            status: record.status,
            notes: record.notes || null,
            markedById: session.id,
            markedAt: new Date(),
          },
          update: {
            status: record.status,
            notes: record.notes || null,
            markedById: session.id,
            markedAt: new Date(),
          },
        })
      )
    )

    // Run truancy checks for all students in the roll (fire-and-forget, don't block save)
    const absentStudents = records.filter(r => r.status === 'absent').map(r => r.studentId)
    if (absentStudents.length > 0) {
      await Promise.all(absentStudents.map(sid => checkTruancyAction(sid, term.id)))
    }

    revalidatePath(`/attendance/roll/${classId}`)
    revalidatePath('/attendance')
    revalidatePath('/behaviour')
    return { success: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to save attendance'
    return { error: msg }
  }
}

export async function generateAttendanceCodeAction(
  classId: string,
  termId: string,
  windowMins = 5,
) {
  const session = await requireRole(['admin', 'teacher'])
  // Only assigned teachers can generate attendance codes.
  if (session.role !== 'admin' && !(await hasClassScope(session, classId))) {
    return { error: 'You are not assigned to this class' }
  }
  if (!Number.isInteger(windowMins) || windowMins < 1 || windowMins > 30) {
    return { error: 'Attendance window must be between 1 and 30 minutes' }
  }
  const [classExists, termExists] = await Promise.all([
    db.class.findUnique({ where: { id: classId }, select: { id: true } }),
    db.term.findUnique({ where: { id: termId }, select: { id: true } }),
  ])
  if (!classExists || !termExists) return { error: 'Class or term not found' }

  const code = randomInt(0, 1_000_000).toString().padStart(6, '0')
  const now = new Date()
  const date = new Date(now)
  date.setHours(0, 0, 0, 0)
  const expiresAt = new Date(now.getTime() + windowMins * 60 * 1000)

  const record = await db.attendanceCode.create({
    data: { code, classId, date, termId, createdById: session.id, windowMins, expiresAt },
  })

  return { code: record.code, expiresAt: record.expiresAt.toISOString() }
}

export interface AttendanceFilters {
  studentId?: string
  classId?: string
  startDate?: string
  endDate?: string
}

export async function getAttendanceReport(filters: AttendanceFilters) {
  const session = await requireRole(['admin', 'teacher'])

  const startDate = filters.startDate ? new Date(filters.startDate) : undefined
  const endDate = filters.endDate ? new Date(filters.endDate) : undefined
  if (endDate) endDate.setHours(23, 59, 59, 999)

  // Teachers are restricted to active students in their assigned classes.
  let studentIds: string[] | undefined
  if (session.role === 'teacher') {
    const assignedStudentIds = await getAssignedStudentIds(session.id)
    studentIds = assignedStudentIds
    if (filters.classId) {
      if (!(await hasClassScope(session, filters.classId))) return []
      const enrolments = await db.classEnrolment.findMany({
        where: { classId: filters.classId, status: 'active', studentId: { in: assignedStudentIds } },
        select: { studentId: true },
      })
      studentIds = enrolments.map(({ studentId }) => studentId)
    }
  } else if (filters.classId) {
    const enrolments = await db.classEnrolment.findMany({
      where: { classId: filters.classId, status: 'active' },
      select: { studentId: true },
    })
    studentIds = enrolments.map((e: { studentId: string }) => e.studentId)
  }

  const records = await db.attendance.findMany({
    where: {
      ...(filters.studentId
        ? { studentId: studentIds
            ? { in: studentIds.includes(filters.studentId) ? [filters.studentId] : [] }
            : filters.studentId }
        : studentIds
          ? { studentId: { in: studentIds } }
          : {}),
      ...(startDate || endDate
        ? {
            date: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    },
    include: {
      student: { include: { user: { select: { id: true, name: true, email: true } } } },
      term: true,
    },
    orderBy: [{ date: 'desc' }, { student: { user: { name: 'asc' } } }],
  })

  return records
}
