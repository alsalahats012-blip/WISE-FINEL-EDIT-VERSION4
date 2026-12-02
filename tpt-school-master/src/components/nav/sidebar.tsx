'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale } from '@/components/i18n/locale-provider'
import {
  LayoutDashboard,
  Users,
  UserCheck,
  BookOpen,
  Calendar,
  CalendarDays,
  ClipboardList,
  Award,
  BarChart2,
  MessageSquare,
  DollarSign,
  Settings,
  GraduationCap,
  Bell,
  AlertTriangle,
  FileCheck,
  PlusCircle,
  LayoutList,
  BookMarked,
} from 'lucide-react'

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

const NAV_ITEMS: Record<string, NavItem[]> = {
  admin: [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Students', href: '/students', icon: GraduationCap },
    { label: 'Staff', href: '/staff', icon: UserCheck },
    { label: 'Classes', href: '/classes', icon: BookOpen },
    { label: 'Timetable', href: '/timetable', icon: Calendar },
    { label: 'Academic Calendar', href: '/calendar', icon: CalendarDays },
    { label: 'Attendance', href: '/attendance', icon: ClipboardList },
    { label: 'Workload', href: '/workload', icon: LayoutList },
    { label: 'Grades', href: '/grades', icon: Award },
    { label: 'Reports', href: '/reports', icon: BarChart2 },
    { label: 'Behaviour', href: '/behaviour', icon: AlertTriangle },
    { label: 'Communication', href: '/communication', icon: MessageSquare },
    { label: 'Finance', href: '/finance', icon: DollarSign },
    { label: 'Enrollment Requests', href: '/enrollment-requests', icon: FileCheck },
    { label: 'Accounts', href: '/settings/accounts', icon: UserCheck },
    { label: 'Settings', href: '/settings', icon: Settings },
  ],
  teacher: [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'My Classes', href: '/classes', icon: BookOpen },
    { label: 'Workload', href: '/workload', icon: LayoutList },
    { label: 'Timetable', href: '/timetable', icon: Calendar },
    { label: 'Academic Calendar', href: '/calendar', icon: CalendarDays },
    { label: 'Attendance', href: '/attendance', icon: ClipboardList },
    { label: 'Grades', href: '/grades', icon: Award },
    { label: 'Behaviour', href: '/behaviour', icon: AlertTriangle },
    { label: 'Communication', href: '/communication', icon: MessageSquare },
  ],
  parent: [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Children', href: '/children', icon: Users },
    { label: 'Enrollment', href: '/portal/enroll', icon: PlusCircle },
    { label: 'Attendance', href: '/attendance', icon: ClipboardList },
    { label: 'Grades', href: '/grades', icon: Award },
    { label: 'Academic Calendar', href: '/calendar', icon: CalendarDays },
    { label: 'Notices', href: '/notices', icon: Bell },
  ],
  student: [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'My Classes', href: '/classes', icon: BookOpen },
    { label: 'Assignments', href: '/assignments', icon: BookMarked },
    { label: 'Enrollment', href: '/portal/enroll', icon: PlusCircle },
    { label: 'Attendance', href: '/attendance', icon: ClipboardList },
    { label: 'My Grades', href: '/grades', icon: Award },
    { label: 'Academic Calendar', href: '/calendar', icon: CalendarDays },
    { label: 'Notices', href: '/notices', icon: Bell },
  ],
}

function getGroup(role: string, href: string) {
  if (href === '/dashboard') return 'Home'
  if (role === 'admin') {
    return ['/students', '/staff', '/classes', '/timetable', '/calendar', '/attendance', '/workload', '/grades'].includes(href)
      ? 'Academic Affairs'
      : 'Administration & Services'
  }
  if (role === 'teacher') {
    return href === '/communication' ? 'Communication' : 'Academic Affairs'
  }
  return 'Services'
}

type SidebarProps = {
  role: string
  onNavigate?: () => void
}

export default function SidebarNav({ role, onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const { t, direction } = useLocale()
  const items = NAV_ITEMS[role] ?? NAV_ITEMS.student
  const groups = items.reduce<{ label: string; items: NavItem[] }[]>((result, item) => {
    const label = getGroup(role, item.href)
    const group = result.find(entry => entry.label === label)
    if (group) group.items.push(item)
    else result.push({ label, items: [item] })
    return result
  }, [])

  return (
    <nav dir={direction} aria-label={t('Main navigation')} className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {groups.map(group => (
        <section key={group.label} className="space-y-1">
          <h2 className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-sidebar-foreground/45">
            {t(group.label)}
          </h2>
          {group.items.map(item => {
            const Icon = item.icon
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors after:absolute after:inset-y-2 after:start-0 after:w-0.5 after:rounded-full after:content-[''] ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm after:bg-sidebar-primary'
                    : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
                }`}
              >
                <Icon className={`h-[18px] w-[18px] flex-shrink-0 ${isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground/55 group-hover:text-sidebar-foreground'}`} />
                {t(item.label)}
              </Link>
            )
          })}
        </section>
      ))}
    </nav>
  )
}
