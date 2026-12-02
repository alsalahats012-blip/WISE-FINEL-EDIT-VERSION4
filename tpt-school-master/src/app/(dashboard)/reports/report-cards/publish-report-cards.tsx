'use client'

import { useState, useTransition } from 'react'
import { useLocale } from '@/components/i18n/locale-provider'
import { Button } from '@/components/ui/button'
import { publishReportCardsAction } from './actions'
import { Sparkles, Send } from 'lucide-react'

type Props = {
  termId: string
  aiEnabled: boolean
  aiMode: string
}

export default function PublishReportCards({ termId, aiEnabled, aiMode }: Props) {
  const { t } = useLocale()
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function handlePublish() {
    setResult(null)
    setError(null)
    startTransition(async () => {
      const res = await publishReportCardsAction(termId)
      if (res.success) {
        const aiNote = res.generated > 0
          ? ` ${t('AI generated {count} comments.').replace('{count}', String(res.generated))}`
          : ''
        setResult(`${t('Report cards published and parent emails sent.')}${aiNote}`)
      } else {
        setError(res.error ?? 'Publish failed.')
      }
    })
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 flex items-center justify-between gap-4 shadow-sm">
      <div>
        <p className="text-sm font-medium text-slate-800">{t('Publish report cards for this term')}</p>
        <p className="text-xs text-slate-500 mt-0.5">
          {t('Marks all report cards as published and notifies parents.')}
          {aiEnabled && aiMode === 'auto' && ` ${t('AI will generate comments for students with none.')}`}
        </p>
        {result && <p className="text-xs text-emerald-600 mt-1 font-medium">{t(result)}</p>}
        {error && <p className="text-xs text-red-600 mt-1 font-medium">{t(error)}</p>}
      </div>
      <Button
        onClick={handlePublish}
        disabled={isPending}
        className="gap-1.5 shrink-0"
      >
        {aiEnabled && aiMode === 'auto'
          ? <Sparkles className="w-4 h-4" />
          : <Send className="w-4 h-4" />
        }
        {isPending ? t('Publishing...') : t('Publish All')}
      </Button>
    </div>
  )
}
