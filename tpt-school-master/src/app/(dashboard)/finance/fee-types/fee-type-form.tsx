'use client'

import { useState, useTransition } from 'react'
import { createFeeTypeAction, updateFeeTypeAction } from '../actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLocale } from '@/components/i18n/locale-provider'

type FeeType = {
  id: string
  name: string
  description: string | null
  amount: number
  frequency: string
  yearLevel: number | null
  active: boolean
}

type Props = {
  feeType?: FeeType
  onSuccess?: () => void
  currencySymbol: string
}

const YEAR_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]

export default function FeeTypeForm({ feeType, onSuccess, currencySymbol }: Props) {
  const { t } = useLocale()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [frequency, setFrequency] = useState(feeType?.frequency ?? 'annual')
  const [yearLevel, setYearLevel] = useState(feeType?.yearLevel?.toString() ?? '')
  const [active, setActive] = useState(feeType?.active ?? true)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    const formData = new FormData(e.currentTarget)
    formData.set('active', active ? 'true' : 'false')
    if (yearLevel) formData.set('yearLevel', yearLevel)
    else formData.delete('yearLevel')

    startTransition(async () => {
      const result = feeType
        ? await updateFeeTypeAction(feeType.id, formData)
        : await createFeeTypeAction(formData)

      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
        onSuccess?.()
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(feeType ? 'Edit Fee Type' : 'Add Fee Type')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {t(error)}
            </div>
          )}
          {success && (
            <div className="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
              {t(feeType ? 'Fee type updated successfully.' : 'Fee type created successfully.')}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">{t('Name')} *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={feeType?.name}
                placeholder={t('e.g. Tuition Fee')}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="amount">{t('Amount')} ({currencySymbol}) *</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0"
                defaultValue={feeType?.amount}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">{t('Description')}</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={feeType?.description ?? ''}
              rows={2}
              placeholder={t('Optional description...')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t('Frequency')} *</Label>
              <Select value={frequency} onValueChange={(v) => { if (v !== null) setFrequency(v) }} name="frequency">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="annual">{t('Annual')}</SelectItem>
                  <SelectItem value="term">{t('Per Term')}</SelectItem>
                  <SelectItem value="once-off">{t('Once-off')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('Year Level')} ({t('optional')})</Label>
              <Select value={yearLevel} onValueChange={(v) => setYearLevel(v ?? '')}>
                <SelectTrigger>
                  <SelectValue placeholder={t('All year levels')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('All year levels')}</SelectItem>
                  {YEAR_LEVELS.map(y => (
                    <SelectItem key={y} value={String(y)}>
                      {t('Year ')}{y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="active"
              type="checkbox"
              checked={active}
              onChange={e => setActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <Label htmlFor="active" className="cursor-pointer">{t('Active')}</Label>
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending ? t('Saving...') : feeType ? t('Update Fee Type') : t('Add Fee Type')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
