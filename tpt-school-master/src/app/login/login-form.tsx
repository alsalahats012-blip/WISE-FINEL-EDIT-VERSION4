'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { loginAction } from './actions'
import { useLocale } from '@/components/i18n/locale-provider'
import LanguageSelector from '@/components/i18n/language-selector'

export default function LoginForm() {
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const { t, direction } = useLocale()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    startTransition(async () => {
      const result = await loginAction(email, password, role)
      if (result.success) {
        window.location.href = '/dashboard'
      } else {
        setError(t(result.error ?? 'Sign in failed. Please try again.'))
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} dir={direction} className="space-y-5">
      <div className="flex justify-end"><LanguageSelector /></div>
      <div className="space-y-2">
        <Label htmlFor="portal" className="text-sm font-medium text-slate-700">
          {t('Portal')}
        </Label>
        <select
          id="portal"
          required
          value={role}
          onChange={e => setRole(e.target.value)}
          disabled={isPending}
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="" disabled>{t('Select your portal')}</option>
          <option value="admin">{t('Admin')}</option>
          <option value="teacher">{t('Teacher')}</option>
          <option value="student">{t('Student')}</option>
          <option value="parent">{t('Parent')}</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium text-slate-700">
          {t('Email address')}
        </Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          placeholder={t('you@school.edu')}
          value={email}
          onChange={e => setEmail(e.target.value)}
          disabled={isPending}
          className="h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-medium text-slate-700">
          {t('Password')}
        </Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          value={password}
          onChange={e => setPassword(e.target.value)}
          disabled={isPending}
          className="h-11"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2">
          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      <div className="flex justify-end -mt-1">
        <Link href="/forgot-password" className="text-xs text-slate-500 hover:text-slate-700 hover:underline">
          {t('Forgot password?')}
        </Link>
      </div>

      <Button
        type="submit"
        className="w-full h-11 text-sm font-semibold"
        disabled={isPending}
      >
        {isPending ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {t('Signing in…')}
          </span>
        ) : t('Sign in')}
      </Button>
    </form>
  )
}
