import { requireRole } from '@/lib/auth'
import { db } from '@/lib/db'
import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { UserPlus, Upload, Search } from 'lucide-react'
import { getTranslator } from '@/lib/locale-server'

type SearchParams = Promise<{ q?: string }>

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  casual: 'Casual',
}

export default async function StaffPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole(['admin'])
  const { t } = await getTranslator()

  const { q = '' } = await searchParams

  const staffList = await db.staff.findMany({
    where: q
      ? {
          OR: [
            { user: { name: { contains: q } } },
            { employeeId: { contains: q } },
          ],
        }
      : {},
    include: { user: true },
    orderBy: { user: { name: 'asc' } },
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('Staff')}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {staffList.length} {t(staffList.length === 1 ? 'staff member found' : 'staff members found')}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/staff/import" className={buttonVariants({ variant: 'outline' })}>
            <Upload className="w-4 h-4" />
            {t('Import CSV')}
          </Link>
          <Link href="/staff/new" className={buttonVariants()}>
            <UserPlus className="w-4 h-4" />
            {t('Add Staff')}
          </Link>
        </div>
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-3 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <Input
            name="q"
            defaultValue={q}
            placeholder={t('Search by name…')}
            className="ps-8 w-full"
          />
        </div>
        <Button type="submit" variant="outline">
          {t('Search')}
        </Button>
      </form>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold text-slate-700">{t('Employee ID')}</TableHead>
              <TableHead className="font-semibold text-slate-700">{t('Name')}</TableHead>
              <TableHead className="font-semibold text-slate-700">{t('Job Title')}</TableHead>
              <TableHead className="font-semibold text-slate-700">{t('Department')}</TableHead>
              <TableHead className="font-semibold text-slate-700">{t('Employment Type')}</TableHead>
              <TableHead className="font-semibold text-slate-700">{t('Status')}</TableHead>
              <TableHead className="font-semibold text-slate-700 text-end">{t('Actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                  {t('No staff members found. Try adjusting your search or add a new staff member.')}
                </TableCell>
              </TableRow>
            ) : (
              staffList.map((staff) => {
                const isActive = !staff.dateLeft
                return (
                  <TableRow key={staff.id} className="hover:bg-slate-50/50">
                    <TableCell className="font-mono text-sm text-slate-600">
                      {staff.employeeId}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-900">{staff.user.name}</div>
                      <div className="text-xs text-slate-400">{staff.user.email}</div>
                    </TableCell>
                    <TableCell className="text-slate-700">
                      {staff.jobTitle ?? <span className="text-slate-400">—</span>}
                    </TableCell>
                    <TableCell className="text-slate-700">
                      {staff.department ?? <span className="text-slate-400">—</span>}
                    </TableCell>
                    <TableCell>
                      {EMPLOYMENT_TYPE_LABELS[staff.employmentType]
                        ? t(EMPLOYMENT_TYPE_LABELS[staff.employmentType])
                        : staff.employmentType}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isActive ? 'default' : 'secondary'}>
                        {t(isActive ? 'Active' : 'Left')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/staff/${staff.id}`} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>{t('View')}</Link>
                        <Link href={`/staff/${staff.id}/edit`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{t('Edit')}</Link>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
