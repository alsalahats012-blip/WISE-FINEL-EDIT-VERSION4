import { requireRole } from '@/lib/auth'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import StaffImportClient from './staff-import-client'
import { getTranslator } from '@/lib/locale-server'

export default async function StaffImportPage() {
  await requireRole(['admin'])
  const { t } = await getTranslator()
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link
          href="/staff"
          className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          {t('Back to Staff')}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{t('Import Staff')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {t('Upload a CSV file to bulk-create staff accounts.')}
        </p>
      </div>
      <StaffImportClient />
    </div>
  )
}
