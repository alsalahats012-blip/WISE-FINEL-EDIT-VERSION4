'use client'

import { useState, useTransition } from 'react'
import { useLocale } from '@/components/i18n/locale-provider'
import { updateIncidentAction, createSuspensionAction } from '../actions'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

type Props = {
  incident: {
    id: string
    studentId: string
    description: string
    location: string | null
    severity: string
    witnesses: string | null
    actionTaken: string | null
    parentNotified: boolean
    followUpRequired: boolean
    followUpNotes: string | null
  }
  canSuspend: boolean
}

export default function IncidentDetailClient({ incident, canSuspend }: Props) {
  const { t } = useLocale()
  const [editing, setEditing] = useState(false)
  const [showSuspension, setShowSuspension] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Edit form state
  const [severity, setSeverity] = useState(incident.severity)
  const [location, setLocation] = useState(incident.location ?? '')

  function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    formData.set('severity', severity)
    formData.set('location', location)
    startTransition(async () => {
      const result = await updateIncidentAction(incident.id, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        setSuccessMsg('Incident updated.')
        setEditing(false)
      }
    })
  }

  function handleSuspension(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    formData.set('studentId', incident.studentId)
    startTransition(async () => {
      const result = await createSuspensionAction(incident.id, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        setSuccessMsg('Suspension recorded.')
        setShowSuspension(false)
      }
    })
  }

  return (
    <div className="space-y-4">
      {successMsg && (
        <div className="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {t(successMsg)}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => { setEditing(true); setSuccessMsg(null) }}>
          {t('Edit Incident')}
        </Button>
        {canSuspend && (
          <Button variant="destructive" size="sm" onClick={() => { setShowSuspension(true); setSuccessMsg(null) }}>
            {t('Add Suspension')}
          </Button>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Edit Incident')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 mt-2">
            {error && (
              <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{t(error)}</div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('Severity')}</Label>
                <Select value={severity} onValueChange={(v) => { if (v !== null) setSeverity(v) }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minor">{t('Minor')}</SelectItem>
                    <SelectItem value="moderate">{t('Moderate')}</SelectItem>
                    <SelectItem value="major">{t('Major')}</SelectItem>
                    <SelectItem value="critical">{t('Critical')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('Location')}</Label>
                <Select value={location} onValueChange={(v) => setLocation(v ?? '')}>
                  <SelectTrigger><SelectValue placeholder={t('Select...')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">{t('Not specified')}</SelectItem>
                    <SelectItem value="classroom">{t('Classroom')}</SelectItem>
                    <SelectItem value="playground">{t('Playground')}</SelectItem>
                    <SelectItem value="online">{t('Online')}</SelectItem>
                    <SelectItem value="other">{t('Other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">{t('Description')} *</Label>
              <Textarea id="description" name="description" defaultValue={incident.description} rows={4} required />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="witnesses">{t('Witnesses')}</Label>
              <Input id="witnesses" name="witnesses" defaultValue={incident.witnesses ?? ''} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="actionTaken">{t('Action taken')}</Label>
              <Textarea id="actionTaken" name="actionTaken" defaultValue={incident.actionTaken ?? ''} rows={2} />
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" name="parentNotified" defaultChecked={incident.parentNotified} className="h-4 w-4 rounded border-slate-300" />
                {t('Parent notified')}
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" name="followUpRequired" defaultChecked={incident.followUpRequired} className="h-4 w-4 rounded border-slate-300" />
                {t('Follow-up required')}
              </label>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="followUpNotes">{t('Follow-up notes')}</Label>
              <Textarea id="followUpNotes" name="followUpNotes" defaultValue={incident.followUpNotes ?? ''} rows={2} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>{t('Cancel')}</Button>
              <Button type="submit" disabled={isPending}>{isPending ? t('Saving...') : t('Save Changes')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Suspension Dialog */}
      <Dialog open={showSuspension} onOpenChange={setShowSuspension}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Add Suspension')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSuspension} className="space-y-4 mt-2">
            {error && (
              <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{t(error)}</div>
            )}

            <div className="space-y-1.5">
              <Label>{t('Suspension Type')} *</Label>
              <Select name="type" defaultValue="out-of-school">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="out-of-school">{t('Out of school')}</SelectItem>
                  <SelectItem value="in-school">{t('In school')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="suspStartDate">{t('Start Date')} *</Label>
                <Input id="suspStartDate" name="startDate" type="date" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="suspEndDate">{t('End Date')} *</Label>
                <Input id="suspEndDate" name="endDate" type="date" required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="suspReason">{t('Reason')} *</Label>
              <Textarea id="suspReason" name="reason" rows={3} required />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="returnConditions">{t('Return conditions')}</Label>
              <Textarea id="returnConditions" name="returnConditions" rows={2} placeholder={t('What must happen before the student returns...')} />
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" name="parentNotified" className="h-4 w-4 rounded border-slate-300" />
              {t('Parent/guardian notified')}
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowSuspension(false)}>{t('Cancel')}</Button>
              <Button type="submit" variant="destructive" disabled={isPending}>{isPending ? t('Saving...') : t('Record Suspension')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
