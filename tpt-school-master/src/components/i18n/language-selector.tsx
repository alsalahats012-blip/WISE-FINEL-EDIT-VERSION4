'use client'

import { useLocale } from './locale-provider'

export default function LanguageSelector({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useLocale()

  return (
    <label className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <span className="sr-only">{t('Language')}</span>
      <select
        aria-label={t('Language')}
        value={locale}
        onChange={(event) => setLocale(event.target.value === 'ar' ? 'ar' : 'en')}
        className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
      >
        <option value="ar">العربية</option>
        <option value="en">English</option>
      </select>
    </label>
  )
}
