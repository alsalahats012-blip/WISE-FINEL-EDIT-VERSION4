
import Image from 'next/image'
import { requireSession } from '@/lib/auth'
import DashboardHeader from '@/components/nav/header'
import SidebarNav from '@/components/nav/sidebar'
import { getTranslator } from '@/lib/locale-server'

const platformName = 'WISE School Management System'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireSession()
  const { locale, t } = await getTranslator()
  const direction = locale === 'ar' ? 'rtl' : 'ltr'

  return (
    <div dir={direction} className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:flex w-72 flex-shrink-0 flex-col border-sidebar-border bg-sidebar text-sidebar-foreground ${locale === 'ar' ? 'border-l' : 'border-r'}`}>
        {/* Sidebar header */}
        <div className="flex h-[76px] flex-shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <Image
              src="/wise-logo.jpg"
              alt="WISE Logo"
              width={40}
              height={40}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>

          <div className={`min-w-0 ${locale === 'ar' ? 'text-right' : 'text-left'}`}>
            <p className="text-sm font-bold leading-tight text-sidebar-foreground">
              {platformName}
            </p>
            <p className="mt-1 text-xs text-sidebar-foreground/60">
              {t('School Administration Platform')}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <SidebarNav role={user.role} />

        {/* Sidebar footer */}
        <div className="flex-shrink-0 border-t border-sidebar-border px-5 py-4">
          <p className="text-xs text-sidebar-foreground/55">
            &copy; {new Date().getFullYear()} WISE
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <DashboardHeader
          schoolName={platformName}
          user={{
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
          }}
        />

        <main dir={direction} className="flex-1 overflow-y-auto bg-background p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
