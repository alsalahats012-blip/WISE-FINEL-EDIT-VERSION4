import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { hasClassScope } from '@/lib/authorization'
import { checkTruancyAction } from '@/app/(dashboard)/behaviour/actions'

type QueuedRecord = {
  id: string
  studentId: string
  classId: string
  termId: string
  date: string
  status: string
  notes?: string
}

const MAX_PAYLOAD_BYTES = 1_000_000

async function readBoundedJson(req: NextRequest): Promise<unknown | undefined> {
  const contentLength = Number(req.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > MAX_PAYLOAD_BYTES) return undefined

  const reader = req.body?.getReader()
  if (!reader) return undefined

  const chunks: Uint8Array[] = []
  let totalBytes = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    totalBytes += value.byteLength
    if (totalBytes > MAX_PAYLOAD_BYTES) {
      await reader.cancel()
      return undefined
    }
    chunks.push(value)
  }

  const body = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return JSON.parse(new TextDecoder().decode(body))
}

function isQueuedRecord(value: unknown): value is QueuedRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return typeof record.id === 'string' &&
    record.id.length <= 100 &&
    typeof record.studentId === 'string' &&
    typeof record.classId === 'string' &&
    typeof record.termId === 'string' &&
    typeof record.date === 'string' &&
    Number.isFinite(new Date(record.date).getTime()) &&
    ['present', 'absent', 'late', 'excused'].includes(String(record.status)) &&
    (record.notes === undefined || (typeof record.notes === 'string' && record.notes.length <= 1000))
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if (!origin || origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
  }

  const session = await getSession()
  if (!session || !['admin', 'teacher'].includes(session.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  let records: QueuedRecord[]
  try {
    const payload = await readBoundedJson(req)
    if (payload === undefined) return NextResponse.json({ error: 'Payload too large' }, { status: 413 })
    if (!Array.isArray(payload) || !payload.every(isQueuedRecord)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }
    records = payload
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }
  // Validate the queued attendance records.
  if (records.length === 0 || records.length > 200) {
    return NextResponse.json(
      { error: 'Invalid number of records' },
      { status: 400 }
    )
  }

  for (const record of records) {
    if (!(await hasClassScope(session, record.classId))) {
      return NextResponse.json(
        { error: 'Not authorized for this class' },
        { status: 403 }
      )
    }

    if (new Set(records.map(({ id }) => id)).size !== records.length) {
      return NextResponse.json({ error: 'Duplicate queue record IDs' }, { status: 400 })
    }
  }

  // Verify each student is actively enrolled in the submitted class.
  const enrolments = await db.classEnrolment.findMany({
    where: {
      OR: records.map((record) => ({
        classId: record.classId,
        studentId: record.studentId,
        status: 'active',
      })),
    },
    select: {
      classId: true,
      studentId: true,
    },
  })

  const enrolledPairs = new Set(
    enrolments.map((entry) => `${entry.classId}:${entry.studentId}`)
  )

  if (
    records.some(
      (record) =>
        !enrolledPairs.has(`${record.classId}:${record.studentId}`)
    )
  ) {
    return NextResponse.json(
      { error: 'Student is not enrolled in the submitted class' },
      { status: 403 }
    )
  }
    // Offline attendance policy: today and the previous 6 days.
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const earliestAllowed = new Date(today)
  earliestAllowed.setDate(earliestAllowed.getDate() - 6)

  const termIds = [...new Set(records.map((record) => record.termId))]

  const terms = await db.term.findMany({
    where: {
      id: { in: termIds },
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
    },
  })

  const termMap = new Map(
    terms.map((term) => [term.id, term])
  )

  for (const record of records) {
    const attendanceDate = new Date(record.date)
    attendanceDate.setHours(0, 0, 0, 0)

    if (
      attendanceDate < earliestAllowed ||
      attendanceDate > today
    ) {
      return NextResponse.json(
        { error: 'Attendance date is outside the allowed 7-day window' },
        { status: 400 }
      )
    }

    const term = termMap.get(record.termId)

    if (!term) {
      return NextResponse.json(
        { error: 'Invalid academic term' },
        { status: 400 }
      )
    }

    const termStart = new Date(term.startDate)
    termStart.setHours(0, 0, 0, 0)

    const termEnd = new Date(term.endDate)
    termEnd.setHours(0, 0, 0, 0)

    if (
      attendanceDate < termStart ||
      attendanceDate > termEnd
    ) {
      return NextResponse.json(
        { error: 'Attendance date is outside the academic term' },
        { status: 400 }
      )
    }
  }
    // Reject duplicate attendance records for the same student and day.
  const attendanceKeys = new Set<string>()

  for (const record of records) {
    const attendanceDate = new Date(record.date)
    attendanceDate.setHours(0, 0, 0, 0)

    const key = `${record.studentId}:${attendanceDate.toISOString()}`

    if (attendanceKeys.has(key)) {
      return NextResponse.json(
        { error: 'Duplicate attendance record for the same student and date' },
        { status: 400 }
      )
    }

    attendanceKeys.add(key)
  }
  const results = await Promise.allSettled(
    records.map(async (record) => {
      const date = new Date(record.date)
      date.setHours(0, 0, 0, 0)
      await db.attendance.upsert({
        where: { studentId_date: { studentId: record.studentId, date } },
        create: {
          studentId: record.studentId,
          termId: record.termId,
          date,
          status: record.status,
          notes: record.notes ?? null,
          markedById: session.id,
          markedAt: new Date(),
        },
        update: {
          status: record.status,
          notes: record.notes ?? null,
          markedById: session.id,
          markedAt: new Date(),
        },
      })
      return record.id
    }),
  )

  const saved = results.filter(r => r.status === 'fulfilled').map(r => (r as PromiseFulfilledResult<string>).value)
  const failed = results.filter(r => r.status === 'rejected').length

  // Fire truancy checks for absent students (fire-and-forget)
  const absentStudentIds = records
    .filter(r => r.status === 'absent')
    .map(r => r.studentId)
  if (absentStudentIds.length > 0) {
    const uniqueTermIds = [...new Set(records.map(r => r.termId))]
    Promise.all(
      absentStudentIds.flatMap(sid =>
        uniqueTermIds.map(tid => checkTruancyAction(sid, tid)),
      ),
    ).catch(() => {})
  }

  return NextResponse.json({ saved: saved.length, failed, savedIds: saved })
}
