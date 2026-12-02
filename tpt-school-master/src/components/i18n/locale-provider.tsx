'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LOCALE_COOKIE, normalizeLocale, translate, type Locale } from '@/lib/i18n'

type LocaleContextValue = {
  locale: Locale
  direction: 'ltr' | 'rtl'
  setLocale: (locale: Locale) => void
  t: (text: string) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: React.ReactNode
}) {
  const [locale, setCurrentLocale] = useState(initialLocale)
  const router = useRouter()

  const setLocale = useCallback((nextLocale: Locale) => {
    const value = normalizeLocale(nextLocale)
    document.cookie = `${LOCALE_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`
    setCurrentLocale(value)
    document.documentElement.lang = value
    document.documentElement.dir = value === 'ar' ? 'rtl' : 'ltr'
    router.refresh()
  }, [router])

  const value = useMemo<LocaleContextValue>(() => ({
    locale,
    direction: locale === 'ar' ? 'rtl' : 'ltr',
    setLocale,
    t: (text) => translate(locale, text),
  }), [locale, setLocale])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('useLocale must be used within LocaleProvider')
  return context
}
