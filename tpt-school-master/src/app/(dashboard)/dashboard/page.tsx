import { requireSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { getTranslator } from '@/lib/locale-server'
import {
  GraduationCap,
  Users,
  ClipboardCheck,
  DollarSign,
  BookOpen,
  Award,
  CalendarCheck,
  FileWarning,
  AlertTriangle,
  ArrowUpLeft,
} from 'lucide-react'

async function getAdminStats() {
  const [totalStudents, totalStaff, todayAttendance, outstandingFees] = await Promise.all([
    db.student.count({ where: { enrollmentStatus: 'active' } }),
    db.staff.count(),
    db.attendance.count({
      where: {
        date: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lt: new Date(new Date().setHours(23, 59, 59, 999)),
        },
        status: 'present',
      },
    }),
    db.feeInvoice.count({ where: { status: 'unpaid' } }),
  ])
  return { totalStudents, totalStaff, todayAttendance, outstandingFees }
}

async function getTeacherStats(userId: string) {
  const staff = await db.staff.findUnique({ where: { userId } })
  if (!staff) return { myClasses: 0, myStudents: 0, todayAttendance: 0, pendingGrades: 0 }

  const [myClasses, pendingGrades] = await Promise.all([
    db.classTeacher.count({ where: { staffId: staff.id } }),
    db.grade.count({ where: { gradedAt: null, gradebook: { class: { teachers: { some: { staffId: staff.id } } } } } }),
  ])

  return {
    myClasses,
    myStudents: 0, // placeholder
    todayAttendance: 0, // placeholder
    pendingGrades,
  }
}

type RiskFlag = 'attendance' | 'behaviour' | 'grades'
type AtRiskStudent = { id: string; name: string; yearLevel: number | null; flags: RiskFlag[] }

async function getAtRiskStudents(studentIdFilter?: string[]): Promise<AtRiskStudent[]> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const students = await db.student.findMany({
    where: {
      enrollmentStatus: 'active',
      ...(studentIdFilter ? { id: { in: studentIdFilter } } : {}),
    },
    select: {
      id: true,
      studentId: true,
      yearLevel: true,
      user: { select: { name: true } },
      attendance: {
        where: { date: { gte: thirtyDaysAgo } },
        select: { status: true },
      },
      behaviourIncidents: {
        where: { date: { gte: thirtyDaysAgo } },
        select: { id: true },
        take: 1,
      },
      grades: {
        where: { score: { not: null } },
        orderBy: { gradedAt: 'desc' },
        take: 3,
        select: { score: true },
      },
    },
  })

  const atRisk: AtRiskStudent[] = []
  for (const s of students) {
    const flags: RiskFlag[] = []
    const total = s.attendance.length
    if (total >= 5) {
      const present = s.attendance.filter(a => a.status === 'present').length
      if (present / total < 0.8) flags.push('attendance')
    }
    if (s.behaviourIncidents.length > 0) flags.push('behaviour')
    const scores = s.grades.map(g => g.score as number)
    if (scores.length === 3 && scores[2] > scores[1] && scores[1] > scores[0]) flags.push('grades')
    if (flags.length >= 2) atRisk.push({ id: s.id, name: s.user?.name ?? s.studentId, yearLevel: s.yearLevel, flags })
  }
  atRisk.sort((a, b) => b.flags.length - a.flags.length || a.name.localeCompare(b.name))
  return atRisk.slice(0, 10)
}

const FLAG_LABELS: Record<RiskFlag, { label: string; className: string }> = {
  attendance: { label: 'Recent attendance concern', className: 'bg-orange-100 text-orange-800' },
  behaviour:  { label: 'Recent behaviour concern', className: 'bg-red-100 text-red-800' },
  grades:     { label: 'Declining grades', className: 'bg-amber-100 text-amber-800' },
}

function AtRiskWidget({ students, t }: { students: AtRiskStudent[]; t: (text: string) => string }) {
  if (students.length === 0) return null
  return (
    <div>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
        <AlertTriangle className="h-5 w-5 text-amber-600" />
        {t('Students needing follow-up')}
      </h2>
      <Card className="border-border/80 shadow-sm">
        <CardContent className="p-0">
          <div className="divide-y divide-border/70">
            {students.map(s => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/60 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    href={`/students/${s.id}`}
                    className="truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                  >
                    {s.name}
                  </Link>
                  {s.yearLevel != null && (
                    <span className="shrink-0 text-xs text-muted-foreground">{t('Year ')}{s.yearLevel}</span>
                  )}
                </div>
                <div className="ml-3 flex shrink-0 flex-wrap justify-end gap-1.5">
                  {s.flags.map(f => (
                    <span key={f} className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${FLAG_LABELS[f].className}`}>
                      {FLAG_LABELS[f].label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

type StatCardProps = {
  title: string
  value: string | number
  description: string
  icon: React.ComponentType<{ className?: string }>
  color?: string
  locale?: string
}

function StatCard({ title, value, description, icon: Icon, color = 'bg-primary/10 text-primary', locale = 'ar' }: StatCardProps) {
  const displayValue = typeof value === 'number' ? new Intl.NumberFormat(locale).format(value) : value

  return (
    <Card className="border-border/80 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground">{title}</CardTitle>
        <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${color}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold tracking-tight text-foreground">{displayValue}</div>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

function WelcomeBanner({
  greeting,
  name,
  schoolName,
  role,
}: {
  greeting: string
  name: string
  schoolName: string
  role: string
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#d6bb78]/20 bg-gradient-to-l from-[#172b45] via-[#203957] to-[#304c6c] p-6 text-white shadow-xl shadow-slate-900/10 md:p-8">
      <div aria-hidden="true" className="absolute -left-12 -top-20 h-56 w-56 rounded-full border border-[#d6bb78]/20" />
      <div aria-hidden="true" className="absolute -left-3 -top-11 h-40 w-40 rounded-full border border-[#d6bb78]/10" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-[#e2cf9d]">
            <span className="h-px w-7 bg-[#c4a65a]" />
            {greeting}
          </p>
          <h1 className="text-2xl font-bold leading-tight md:text-3xl">{name}</h1>
          <p className="mt-2 text-sm text-white/75 md:text-base">{schoolName}</p>
          <span className="mt-4 inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
            {role}
          </span>
        </div>
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center self-start rounded-2xl border border-[#d6bb78]/30 bg-[#d6bb78]/10 text-[#e6d39e] sm:self-center">
          <GraduationCap className="h-8 w-8" />
        </div>
      </div>
    </section>
  )
}

export default async function DashboardPage() {
  const user = await requireSession()
  const { locale, t } = await getTranslator()
  const settings = await db.schoolSettings.findFirst()
  const schoolName = settings?.name ?? 'WISE School Management System'

  const now = new Date()
  const greeting =
    now.getHours() < 12 ? 'Good morning' :
    now.getHours() < 17 ? 'Good afternoon' :
    'Good evening'

  if (user.role === 'admin') {
    const [stats, atRiskStudents] = await Promise.all([getAdminStats(), getAtRiskStudents()])
    return (
      <div className="mx-auto max-w-[1440px] space-y-8">
        <WelcomeBanner greeting={t(greeting)} name={user.name} schoolName={schoolName} role={t('School Administration')} />

        {!settings?.setupComplete && (
          <section className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{t('Complete school setup')}</h2>
              <p className="text-sm">{t('Add school details and an academic year to enable school workflows.')}</p>
            </div>
            <Link href="/setup" className={buttonVariants({ variant: 'outline' })}>
              {t('Configure school')}
            </Link>
          </section>
        )}

        {/* Stats */}
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-foreground">{t('School overview')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('An overview of key indicators')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title={t('Total students')}
              value={stats.totalStudents}
              description={t('Currently enrolled students')}
              icon={GraduationCap}
              color="bg-primary/10 text-primary"
              locale={locale}
            />
            <StatCard
              title={t('Staff members')}
              value={stats.totalStaff}
              description={t('Total school staff')}
              icon={Users}
              color="bg-violet-100 text-violet-700"
              locale={locale}
            />
            <StatCard
              title={t('Today’s attendance')}
              value={stats.todayAttendance}
              description={t('Students present today')}
              icon={ClipboardCheck}
              color="bg-emerald-100 text-emerald-700"
              locale={locale}
            />
            <StatCard
              title={t('Outstanding fees')}
              value={stats.outstandingFees}
              description={t('Unpaid invoices')}
              icon={DollarSign}
              color="bg-amber-100 text-amber-700"
              locale={locale}
            />
          </div>
        </div>

        {/* At-risk widget */}
        <AtRiskWidget students={atRiskStudents} t={t} />

        {/* Quick links */}
        <div>
          <h2 className="mb-4 text-lg font-bold text-foreground">{t('Quick access')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Add student', href: '/students/new', icon: GraduationCap },
              { label: 'Mark attendance', href: '/attendance', icon: ClipboardCheck },
              { label: 'View reports', href: '/reports', icon: Award },
              { label: 'Manage staff', href: '/staff', icon: Users },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 text-right transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="flex-1 text-sm font-semibold text-foreground">{t(item.label)}</span>
                <ArrowUpLeft className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (user.role === 'teacher') {
    const staff = await db.staff.findUnique({ where: { userId: user.id } })
    const [stats, myStudentIds] = await Promise.all([
      getTeacherStats(user.id),
      staff
        ? db.classEnrolment
            .findMany({
              where: { status: 'active', class: { teachers: { some: { staffId: staff.id } } } },
              select: { studentId: true },
            })
            .then(es => [...new Set(es.map(e => e.studentId))])
        : Promise.resolve([] as string[]),
    ])
    const atRiskStudents = await getAtRiskStudents(myStudentIds)
    return (
      <div className="mx-auto max-w-[1440px] space-y-8">
        <WelcomeBanner greeting={greeting} name={user.name} schoolName={schoolName} role="الهيئة التدريسية" />

        <div>
          <h2 className="mb-4 text-lg font-bold text-foreground">ملخص مهامي الأكاديمية</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="مساقاتي"
              value={stats.myClasses}
              description="المساقات المسندة إليك"
              icon={BookOpen}
              color="bg-violet-100 text-violet-700"
            />
            <StatCard
              title="الطلاب"
              value={stats.myStudents}
              description="في مساقاتك"
              icon={GraduationCap}
              color="bg-primary/10 text-primary"
            />
            <StatCard
              title="الحضور اليوم"
              value={stats.todayAttendance}
              description="تم تسجيلهم كحاضرين"
              icon={CalendarCheck}
              color="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="علامات بانتظار الرصد"
              value={stats.pendingGrades}
              description="تحتاج إلى استكمال التقييم"
              icon={FileWarning}
              color="bg-amber-100 text-amber-700"
            />
          </div>
        </div>

        <AtRiskWidget students={atRiskStudents} t={t} />
      </div>
    )
  }

  if (user.role === 'parent') {
    return (
      <div className="mx-auto max-w-[1440px] space-y-8">
        <WelcomeBanner greeting={greeting} name={user.name} schoolName={schoolName} role="بوابة ولي الأمر" />

        <div>
          <h2 className="mb-4 text-lg font-bold text-foreground">متابعة الأبناء</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="الأبناء المسجلون"
              value="—"
              description="التسجيلات الفعالة"
              icon={GraduationCap}
              color="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="معدل الحضور"
              value="—"
              description="لهذا الفصل الدراسي"
              icon={CalendarCheck}
              color="bg-primary/10 text-primary"
            />
            <StatCard
              title="أحدث العلامات"
              value="—"
              description="أحدث النتائج المرصودة"
              icon={Award}
              color="bg-violet-100 text-violet-700"
            />
            <StatCard
              title="الإعلانات"
              value="—"
              description="الإعلانات غير المقروءة"
              icon={BookOpen}
              color="bg-amber-100 text-amber-700"
            />
          </div>
        </div>
      </div>
    )
  }

  // Student
  return (
    <div className="mx-auto max-w-[1440px] space-y-8">
      <WelcomeBanner greeting={greeting} name={user.name} schoolName={schoolName} role="بوابة الطالب" />

      <div>
        <h2 className="mb-4 text-lg font-bold text-foreground">ملخصك الأكاديمي</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="مساقاتي"
            value="—"
            description="لهذا الفصل الدراسي"
            icon={BookOpen}
            color="bg-primary/10 text-primary"
          />
          <StatCard
            title="الحضور"
            value="—"
            description="لهذا الفصل الدراسي"
            icon={CalendarCheck}
            color="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="أحدث علامة"
            value="—"
            description="أحدث نتيجة مرصودة"
            icon={Award}
            color="bg-violet-100 text-violet-700"
          />
          <StatCard
            title="الإعلانات"
            value="—"
            description="غير المقروءة"
            icon={BookOpen}
            color="bg-amber-100 text-amber-700"
          />
        </div>
      </div>
    </div>
  )
}
