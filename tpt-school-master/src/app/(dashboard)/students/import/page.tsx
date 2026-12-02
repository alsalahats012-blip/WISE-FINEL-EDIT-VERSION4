import { requireRole } from '@/lib/auth'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import StudentImportClient from './student-import-client'
import { getTranslator } from '@/lib/locale-server'

export default async function StudentImportPage() {
  await requireRole(['admin'])
  const { t } = await getTranslator()
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link
          href="/students"
          className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          {t('Back to Students')}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{t('Import Students')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {t('Upload a CSV file to bulk-create student accounts.')}
        </p>
      </div>
      <StudentImportClient />
    </div>
  )
}
