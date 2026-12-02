
'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Menu, LogOut } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import SidebarNav from './sidebar'
import { signOutAction } from '@/app/(dashboard)/actions'
import LanguageSelector from '@/components/i18n/language-selector'
import { useLocale } from '@/components/i18n/locale-provider'

type HeaderProps = {
  schoolName: string
  user: {
    name: string
    email: string
    role: string
    avatar: string | null
  }
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function getRoleLabel(role: string) {
  const labels: Record<string, string> = {
    admin: 'Admin',
    teacher: 'Teacher',
    parent: 'Parent',
    student: 'Student',
  }
  return labels[role] ?? role
}

function getPageLabel(pathname: string) {
  const section = `/${pathname.split('/')[1]}`
  const labels: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/students': 'Students',
    '/staff': 'Staff',
    '/classes': 'Classes',
    '/timetable': 'Timetable',
    '/calendar': 'Academic Calendar',
    '/attendance': 'Attendance',
    '/workload': 'Workload',
    '/grades': 'Grades',
    '/reports': 'Reports',
    '/behaviour': 'Behaviour',
    '/communication': 'Communication',
    '/finance': 'Finance',
    '/enrollment-requests': 'Enrollment Requests',
    '/settings': 'Settings',
    '/portal': 'Services',
    '/assignments': 'Assignments',
  }
  return labels[section] ?? 'Services'
}

export default function DashboardHeader({ schoolName, user }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname()
  const { t, direction } = useLocale()
  const pageLabel = t(getPageLabel(pathname))

  return (
    <>
      <header dir={direction} className="sticky top-0 z-40 flex h-[76px] items-center gap-3 border-b border-border bg-card/95 px-3 shadow-sm backdrop-blur md:gap-5 md:px-6">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="flex-shrink-0 lg:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label={t('Open menu')}
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Platform logo and name */}
        <div className="flex min-w-0 items-center gap-2">
          <Image
            src="/wise-logo.jpg"
            alt="WISE Logo"
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 flex-shrink-0 object-contain"
          />
          <span className="hidden truncate text-sm font-bold text-foreground sm:block">
            WISE
          </span>
        </div>

        <div className={`min-w-0 border-border ${direction === 'rtl' ? 'border-r pr-3 text-right md:pr-5' : 'border-l pl-3 text-left md:pl-5'}`}>
          <p className="truncate text-sm font-bold text-foreground md:text-base">{pageLabel}</p>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">{schoolName}</p>
        </div>

        <div className="flex-1" />
        <LanguageSelector />

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex h-11 max-w-[min(48vw,260px)] cursor-pointer items-center gap-2 rounded-xl px-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Avatar className="h-9 w-9 flex-shrink-0">
              {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className={`hidden min-w-0 sm:block ${direction === 'rtl' ? 'text-right' : 'text-left'}`}>
              <p className="truncate text-sm font-semibold leading-none text-foreground">{user.name}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{t(getRoleLabel(user.role))}</p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p dir="ltr" className="mt-0.5 text-left text-xs font-normal text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => signOutAction()}
              className="cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {t('Log out')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Mobile sidebar sheet */}
      <Sheet open={mobileOpen} onOpenChange={(open) => setMobileOpen(open)}>
        <SheetContent dir={direction} side={direction === 'rtl' ? 'right' : 'left'} className="flex w-72 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetHeader className="border-b border-sidebar-border px-4 py-4">
            <SheetTitle className={`flex items-center gap-3 text-sidebar-foreground ${direction === 'rtl' ? 'text-right' : 'text-left'}`}>
              <Image
                src="/wise-logo.jpg"
                alt="WISE Logo"
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 flex-shrink-0 rounded-lg bg-white p-1 object-contain"
              />
              <span className="text-sm font-bold leading-tight">
                {schoolName}
              </span>
            </SheetTitle>
          </SheetHeader>
          <SidebarNav role={user.role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}
