'use client'

import { useState, useTransition } from 'react'
import { useLocale } from '@/components/i18n/locale-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Combobox } from '@/components/ui/combobox'
import { Wand2, Trash2, AlertCircle, CheckCircle2, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  createRequirementAction,
  deleteRequirementAction,
  generateScheduleAction,
  applyGeneratedScheduleAction,
  type ProposedSlot,
} from './actions'

const DAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']

type ClassOption = { id: string; name: string; code: string }
type RoomOption = { id: string; name: string; code: string }
type StaffOption = { id: string; user: { name: string } }

type Requirement = {
  id: string
  classId: string
  staffId: string | null
  preferredRoomId: string | null
  periodsPerWeek: number
  label: string | null
  class: { name: string; code: string }
  staff: { user: { name: string } } | null
  preferredRoom: { code: string } | null
}

type Props = {
  requirements: Requirement[]
  classes: ClassOption[]
  rooms: RoomOption[]
  staff: StaffOption[]
}

export default function ScheduleGenerator({ requirements: initialRequirements, classes, rooms, staff }: Props) {
  const { t } = useLocale()
  const [requirements, setRequirements] = useState(initialRequirements)
  const [proposedSlots, setProposedSlots] = useState<ProposedSlot[] | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [clearExisting, setClearExisting] = useState(false)
  const [applyResult, setApplyResult] = useState<{ created: number; errors: string[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Add-form state
  const [addClassId, setAddClassId] = useState('')
  const [addStaffId, setAddStaffId] = useState('')
  const [addRoomId, setAddRoomId] = useState('')
  const [addPeriods, setAddPeriods] = useState('5')
  const [addLabel, setAddLabel] = useState('')

  const [isPending, startTransition] = useTransition()

  function handleAddRequirement() {
    if (!addClassId || !addPeriods) return
    setError(null)
    startTransition(async () => {
      const result = await createRequirementAction({
        classId: addClassId,
        staffId: addStaffId || null,
        preferredRoomId: addRoomId || null,
        periodsPerWeek: parseInt(addPeriods, 10),
        label: addLabel || null,
      })
      if ('error' in result) {
        setError(result.error ?? null)
        return
      }
      // Optimistic update with fetched data lookup
      const cls = classes.find((c) => c.id === addClassId)
      const staffMember = staff.find((s) => s.id === addStaffId) ?? null
      const room = rooms.find((r) => r.id === addRoomId) ?? null
      setRequirements((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          classId: addClassId,
          staffId: addStaffId || null,
          preferredRoomId: addRoomId || null,
          periodsPerWeek: parseInt(addPeriods, 10),
          label: addLabel || null,
          class: cls ?? { name: '', code: '' },
          staff: staffMember ? { user: staffMember.user } : null,
          preferredRoom: room ? { code: room.code } : null,
        },
      ])
      setAddClassId('')
      setAddStaffId('')
      setAddRoomId('')
      setAddPeriods('5')
      setAddLabel('')
      setProposedSlots(null)
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteRequirementAction(id)
      if ('error' in result) { setError(result.error ?? null); return }
      setRequirements((prev) => prev.filter((r) => r.id !== id))
      setProposedSlots(null)
    })
  }

  function handleGenerate() {
    setError(null)
    setApplyResult(null)
    startTransition(async () => {
      const result = await generateScheduleAction()
      setProposedSlots(result.slots)
      setWarnings(result.warnings)
    })
  }

  function handleApply() {
    if (!proposedSlots) return
    setError(null)
    startTransition(async () => {
      const result = await applyGeneratedScheduleAction(proposedSlots, clearExisting)
      setApplyResult(result)
      if (result.errors.length === 0) setProposedSlots(null)
    })
  }

  const classOptions = classes.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))
  const staffOptions = [
    { value: '', label: t('No staff assigned') },
    ...staff.map((s) => ({ value: s.id, label: s.user.name })),
  ]
  const roomOptions = [
    { value: '', label: t('No preferred room') },
    ...rooms.map((r) => ({ value: r.id, label: `${r.code} — ${r.name}` })),
  ]

  return (
    <div className="space-y-6">
      {/* Requirements table */}
      <div className="rounded-lg border bg-white">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="font-semibold text-sm">{t('Scheduling Requirements')}</h3>
          <span className="text-xs text-muted-foreground">{t('{count} requirements').replace('{count}', String(requirements.length))}</span>
        </div>

        {requirements.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            {t('No requirements yet. Add one below to get started.')}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-xs text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">{t('Class')}</th>
                <th className="px-4 py-2 text-left font-medium">{t('Staff')}</th>
                <th className="px-4 py-2 text-left font-medium">{t('Preferred Room')}</th>
                <th className="px-4 py-2 text-left font-medium">{t('Periods/wk')}</th>
                <th className="px-4 py-2 text-left font-medium">{t('Label')}</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {requirements.map((req) => (
                <tr key={req.id} className="border-b last:border-0">
                  <td className="px-4 py-2">
                    <span className="font-medium">{req.class.code}</span>
                    <span className="ml-1 text-muted-foreground">{req.class.name}</span>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{req.staff?.user.name ?? '—'}</td>
                  <td className="px-4 py-2 text-muted-foreground">{req.preferredRoom?.code ?? '—'}</td>
                  <td className="px-4 py-2">
                    <Badge variant="secondary">{req.periodsPerWeek}</Badge>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{req.label ?? '—'}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => handleDelete(req.id)}
                      disabled={isPending}
                      className="text-muted-foreground hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Add row form */}
        <div className="border-t bg-slate-50/60 px-4 py-3">
          <p className="mb-3 text-xs font-medium text-muted-foreground uppercase tracking-wide">{t('Add Requirement')}</p>
          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex flex-col gap-1 min-w-[200px]">
              <Label className="text-xs">{t('Class')} *</Label>
              <Combobox
                options={classOptions}
                value={addClassId}
                onValueChange={(v) => setAddClassId(v ?? '')}
                placeholder={t('Select class')}
                searchPlaceholder={t('Search classes...')}
                emptyText={t('No classes found')}
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[160px]">
              <Label className="text-xs">{t('Staff')}</Label>
              <Combobox
                options={staffOptions}
                value={addStaffId}
                onValueChange={(v) => setAddStaffId(v ?? '')}
                placeholder={t('No staff')}
                searchPlaceholder={t('Search staff...')}
                emptyText={t('No staff found')}
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[140px]">
              <Label className="text-xs">{t('Preferred Room')}</Label>
              <Combobox
                options={roomOptions}
                value={addRoomId}
                onValueChange={(v) => setAddRoomId(v ?? '')}
                placeholder={t('No room')}
                searchPlaceholder={t('Search rooms...')}
                emptyText={t('No rooms found')}
              />
            </div>
            <div className="flex flex-col gap-1 w-24">
              <Label className="text-xs">{t('Periods/wk')} *</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={addPeriods}
                onChange={(e) => setAddPeriods(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[140px]">
              <Label className="text-xs">{t('Label (optional)')}</Label>
              <Input
                value={addLabel}
                onChange={(e) => setAddLabel(e.target.value)}
                placeholder={t('e.g. Math Year 10')}
                className="h-8"
              />
            </div>
            <Button
              onClick={handleAddRequirement}
              disabled={!addClassId || !addPeriods || isPending}
              size="sm"
              className="h-8"
            >
              <Plus className="size-4 mr-1" />
              {t('Add')}
            </Button>
          </div>
          {error && (
            <p className="mt-2 text-sm text-destructive flex items-center gap-1">
              <AlertCircle className="size-4" /> {t(error)}
            </p>
          )}
        </div>
      </div>

      {/* Generate button */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleGenerate}
          disabled={requirements.length === 0 || isPending}
        >
          <Wand2 className="size-4 mr-2" />
          {t('Generate Schedule')}
        </Button>
        {proposedSlots && (
          <span className="text-sm text-muted-foreground">
            {t('{count} slots proposed').replace('{count}', String(proposedSlots.length))}
          </span>
        )}
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-1">
          <p className="text-sm font-medium text-amber-800 flex items-center gap-1">
            <AlertCircle className="size-4" /> {t('{count} warnings').replace('{count}', String(warnings.length))}
          </p>
          {warnings.map((w, i) => (
            <p key={i} className="text-xs text-amber-700 pl-5">{t(w)}</p>
          ))}
        </div>
      )}

      {/* Preview table */}
      {proposedSlots && proposedSlots.length > 0 && (
        <div className="rounded-lg border bg-white">
          <div className="border-b px-4 py-3">
            <h3 className="font-semibold text-sm">{t('Proposed Schedule Preview')}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{t('Review before applying. This is a preview only — nothing has been saved yet.')}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50 text-xs text-muted-foreground">
                  <th className="px-4 py-2 text-left font-medium">{t('Day')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Period')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Time')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Class')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Staff')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Room')}</th>
                  <th className="px-4 py-2 text-left font-medium">{t('Notes')}</th>
                </tr>
              </thead>
              <tbody>
                {[...proposedSlots]
                  .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period)
                  .map((slot, i) => {
                    const cls = classes.find((c) => c.id === slot.classId)
                    const staffMember = slot.staffId ? staff.find((s) => s.id === slot.staffId) : null
                    const room = slot.roomId ? rooms.find((r) => r.id === slot.roomId) : null
                    return (
                      <tr key={i} className={cn('border-b last:border-0', slot.warning && 'bg-amber-50/50')}>
                        <td className="px-4 py-2 font-medium">{t(DAY_NAMES[slot.dayOfWeek])}</td>
                        <td className="px-4 py-2">{t('Period')} {slot.period}</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">{slot.startTime}–{slot.endTime}</td>
                        <td className="px-4 py-2">
                          {cls ? <><span className="font-medium">{cls.code}</span> <span className="text-muted-foreground">{cls.name}</span></> : slot.classId}
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">{staffMember?.user.name ?? '—'}</td>
                        <td className="px-4 py-2 text-muted-foreground">{room?.code ?? '—'}</td>
                        <td className="px-4 py-2">
                          {slot.warning && (
                            <span className="text-xs text-amber-700 flex items-center gap-1">
                              <AlertCircle className="size-3" /> {t(slot.warning)}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

          {/* Apply section */}
          <div className="border-t px-4 py-3 flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={clearExisting}
                onChange={(e) => setClearExisting(e.target.checked)}
                className="rounded"
              />
              {t('Clear existing timetable slots first')}
            </label>
            <Button onClick={handleApply} disabled={isPending}>
              {t('Apply Schedule')}
            </Button>
          </div>
        </div>
      )}

      {proposedSlots && proposedSlots.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('No slots could be generated. Check that your requirements don’t have too many conflicts.')}</p>
      )}

      {/* Apply result */}
      {applyResult && (
        <div className={cn(
          'rounded-lg border p-4 space-y-1',
          applyResult.errors.length === 0 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50',
        )}>
          <p className={cn('text-sm font-medium flex items-center gap-1', applyResult.errors.length === 0 ? 'text-green-800' : 'text-amber-800')}>
            {applyResult.errors.length === 0 ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
            {t('{count} slots applied successfully').replace('{count}', String(applyResult.created))}
            {applyResult.errors.length > 0 && `, ${t('{count} errors').replace('{count}', String(applyResult.errors.length))}`}
          </p>
          {applyResult.errors.map((e, i) => (
            <p key={i} className="text-xs text-amber-700 pl-5">{e}</p>
          ))}
        </div>
      )}
    </div>
  )
}
