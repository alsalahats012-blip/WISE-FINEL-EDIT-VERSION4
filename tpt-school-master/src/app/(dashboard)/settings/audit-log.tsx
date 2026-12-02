import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getTranslator } from '@/lib/locale-server'

type Log = {
  id: string
  action: string
  entityType: string
  entityId: string | null
  summary: string
  ipAddress: string | null
  createdAt: Date
  user: { name: string; email: string }
}

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-emerald-100 text-emerald-800',
  UPDATE: 'bg-blue-100 text-blue-800',
  DELETE: 'bg-red-100 text-red-800',
  LOGIN: 'bg-slate-100 text-slate-700',
  EXPORT: 'bg-purple-100 text-purple-800',
}

export default async function AuditLogView({ logs }: { logs: Log[] }) {
  const { t, locale } = await getTranslator()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Audit Log')}</CardTitle>
        <p className="text-sm text-slate-500">{t('Last 100 system events. Records who changed what and when.')}</p>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">{t('No audit events recorded yet.')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 px-3 font-medium text-slate-600">{t('When')}</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-600">{t('User')}</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-600">{t('Action')}</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-600">{t('Summary')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString(locale === 'ar' ? 'ar' : 'en-NZ')}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{log.user.name}</span>
                      <br />
                      <span className="text-xs text-slate-400">{log.user.email}</span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${ACTION_COLORS[log.action] ?? 'bg-slate-100 text-slate-700'}`}>
                        {log.action}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">{log.entityType}</span>
                    </td>
                    <td className="py-2 px-3 text-slate-700 max-w-md truncate">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
