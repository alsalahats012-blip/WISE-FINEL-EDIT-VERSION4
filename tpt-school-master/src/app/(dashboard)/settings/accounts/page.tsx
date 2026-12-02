import { requireRole } from '@/lib/auth'
import { db } from '@/lib/db'
import { createAccountAction } from './actions'
import { getTranslator } from '@/lib/locale-server'

type SearchParams = Promise<{ created?: string; error?: string }>

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
}

const ERROR_MESSAGES: Record<string, string> = {
  invalid: 'Enter a valid name and email address.',
  password: 'Password must be between 12 and 128 characters.',
  role: 'Select a valid account role.',
  student: 'The selected Student record is no longer available to link.',
  duplicate: 'That email or profile identifier is already in use.',
  failed: 'The account could not be created. Please try again.',
}

export default async function AccountManagementPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  await requireRole(['admin'])
  const { t } = await getTranslator()
  const [{ created, error }, unlinkedStudents, users] = await Promise.all([
    searchParams,
    db.student.findMany({
      where: { userId: null },
      select: { id: true, studentId: true, yearLevel: true },
      orderBy: { studentId: 'asc' },
    }),
    db.user.findMany({
      select: { id: true, name: true, email: true, role: true, active: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ])

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">{t('Login Accounts')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t('Create role-linked accounts. Credentials are hashed before storage and are never displayed after submission.')}
        </p>
      </header>

      {created && ROLE_LABELS[created] && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {t(ROLE_LABELS[created])}{t(' account created.')}
        </p>
      )}
      {error && ERROR_MESSAGES[error] && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {t(ERROR_MESSAGES[error])}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">{t('Create account')}</h2>
        <form action={createAccountAction} className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            {t('Full name')}
            <input name="name" required maxLength={120} autoComplete="name" className="rounded-md border px-3 py-2" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('Email')}
            <input name="email" type="email" required maxLength={254} autoComplete="email" className="rounded-md border px-3 py-2" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('Initial password')}
            <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className="rounded-md border px-3 py-2" />
            <span className="font-normal text-slate-500">{t('At least 12 characters. It will not be shown again.')}</span>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('Portal role')}
            <select name="role" required defaultValue="teacher" className="rounded-md border px-3 py-2">
              <option value="admin">{t('Admin')}</option>
              <option value="teacher">{t('Teacher')}</option>
              <option value="student">{t('Student')}</option>
              <option value="parent">{t('Parent')}</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            {t('Link to existing unlinked Student (optional; for Student accounts)')}
            <select name="existingStudentId" defaultValue="" className="rounded-md border px-3 py-2">
              <option value="">{t('Create a new Student record')}</option>
              {unlinkedStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.studentId}{student.yearLevel ? ` — Year ${student.yearLevel}` : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              {t('Create account')}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold">{t('Accounts')}</h2>
        </div>
        {users.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">{t('No accounts have been created.')}</p>
        ) : (
          <ul className="divide-y">
            {users.map((user) => (
              <li key={user.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{user.name}</p>
                  <p className="truncate text-sm text-slate-500">{user.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">
                  {t(ROLE_LABELS[user.role] ?? 'Unknown')}{!user.active ? ` · ${t('Disabled')}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
