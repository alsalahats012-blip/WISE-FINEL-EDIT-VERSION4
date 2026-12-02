import { requireSession } from '@/lib/auth'
import { getMessageRecipients } from '@/lib/authorization'
import ComposeForm from '../../compose-form'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { getTranslator } from '@/lib/locale-server'

export default async function ComposePage() {
  const user = await requireSession()
  const { t } = await getTranslator()

  const users = await getMessageRecipients(user)

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/communication/messages"
          className="inline-flex items-center text-sm text-slate-500 hover:text-slate-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          {t('Back to Messages')}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{t('Compose Message')}</h1>
      </div>
      <ComposeForm users={users} />
    </div>
  )
}
