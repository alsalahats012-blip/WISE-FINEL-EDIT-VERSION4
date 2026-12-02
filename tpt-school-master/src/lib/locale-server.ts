import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LOCALE_COOKIE, normalizeLocale, translate, type Locale } from './i18n'

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies()
  return normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value ?? DEFAULT_LOCALE)
}

export async function getTranslator() {
  const locale = await getLocale()
  return {
    locale,
    t: (text: string) => translate(locale, text),
  }
}
