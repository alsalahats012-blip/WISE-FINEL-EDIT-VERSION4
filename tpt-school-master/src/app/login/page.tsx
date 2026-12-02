
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import LoginForm from './login-form'
import { getTranslator } from '@/lib/locale-server'

export const metadata = {
  title: 'Sign In | WISE School Management System',
}

export default async function LoginPage() {
  const session = await getSession()
  const { locale, t } = await getTranslator()

  if (session) redirect('/dashboard')

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-md">
        {/* University Logo and Platform Name */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-5">
            <Image
              src="/wise-logo.jpg"
              alt={t('WISE School Management System')}
              width={140}
              height={140}
              priority
              unoptimized
              className="w-32 h-32 object-contain"
            />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 tracking-tight leading-tight">
            {t('WISE School Management System')}
          </h1>

          <p className="mt-3 text-slate-500 text-sm">
            {t('Sign in to your account')}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          <LoginForm />
        </div>

        {/* Footer */}
        <p className="text-center mt-6 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} WISE School Management System.
          {t('All rights reserved.')}
        </p>
      </div>
    </div>
  )
}
