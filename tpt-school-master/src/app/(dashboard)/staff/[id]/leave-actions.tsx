'use client'

import { useState, useTransition } from 'react'
import { useLocale } from '@/components/i18n/locale-provider'
import { Button } from '@/components/ui/button'
import { updateLeaveStatusAction } from '../actions'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'

type Props = {
  leaveId: string
  approverName: string
}

export function LeaveApproveButton({ leaveId }: Props) {
  const { t } = useLocale()
  const [isPending, startTransition] = useTransition()
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {t('Approved')}
      </span>
    )
  }

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await updateLeaveStatusAction(leaveId, 'approved')
          if (result.success) setDone(true)
        })
      }}
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />}
      {t('Approve')}
    </Button>
  )
}

export function LeaveDeclineButton({ leaveId }: Props) {
  const { t } = useLocale()
  const [isPending, startTransition] = useTransition()
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-500 font-medium">
        <XCircle className="w-3.5 h-3.5" />
        {t('Declined')}
      </span>
    )
  }

  return (
    <Button
      size="sm"
      variant="destructive"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await updateLeaveStatusAction(leaveId, 'declined')
          if (result.success) setDone(true)
        })
      }}
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
      {t('Decline')}
    </Button>
  )
}
