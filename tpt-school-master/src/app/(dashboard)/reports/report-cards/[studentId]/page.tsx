import { requireRole } from '@/lib/auth'
import { hasStudentScope } from '@/lib/authorization'
import { db } from '@/lib/db'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import ReportCardEditor from './report-card-editor'
import { getTranslator } from '@/lib/locale-server'

type PageProps = {
  params: Promise<{ studentId: string }>
  searchParams: Promise<{ termId?: string }>
}

export default async function ReportCardEditorPage({ params, searchParams }: PageProps) {
  const session = await requireRole(['admin', 'teacher'])
  const { t } = await getTranslator()

  const { studentId } = await params
  if (!(await hasStudentScope(session, studentId))) {
    return <div className="p-8 text-slate-500">{t('Student not found.')}</div>
  }
  const sp = await searchParams
  const termId = sp.termId

  const [student, terms, settings] = await Promise.all([
    db.student.findUnique({
      where: { id: studentId },
      include: { user: { select: { name: true, email: true } } },
    }),
    db.term.findMany({
      include: { academicYear: true },
      orderBy: [{ academicYear: { year: 'desc' } }, { termNumber: 'asc' }],
    }),
    db.schoolSettings.findFirst({ select: { aiProvider: true, aiReportMode: true } }),
  ])

  if (!student) {
    return <div className="p-8 text-slate-500">{t('Student not found.')}</div>
  }

  const existingCard = termId
    ? await db.reportCard.findUnique({ where: { studentId_termId: { studentId, termId } } })
    : null

  const aiEnabled = !!settings?.aiProvider && settings.aiProvider !== 'none'

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link
          href="/reports/report-cards"
          className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          {t('Back to Report Cards')}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{student.user?.name ?? student.studentId}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('Edit report card comments')}</p>
      </div>

      <ReportCardEditor
        studentId={studentId}
        studentName={student.user?.name ?? student.studentId}
        terms={terms.map(t => ({ id: t.id, label: `${t.academicYear.year} — ${t.name}` }))}
        selectedTermId={termId ?? null}
        initialComments={existingCard?.comments ?? ''}
        initialTeacherNotes={existingCard?.teacherNotes ?? ''}
        initialPrincipalNotes={existingCard?.principalNotes ?? ''}
        aiEnabled={aiEnabled}
      />
    </div>
  )
}
