'use client'

import { useEffect, useState, type ComponentType } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/admin/actions/auth'
import { LogoInline } from '@/components/brand/logo'
import { Initials } from '@/components/admin/ui'
import { ToastProvider } from '@/components/admin/toast'
import {
  IconBag,
  IconBox,
  IconExternal,
  IconFile,
  IconGift,
  IconGrid,
  IconHome,
  IconInbox,
  IconLayers,
  IconLogout,
  IconMail,
  IconMenu,
  IconSettings,
  IconSparkle,
  IconUser,
  IconUsers,
  IconClose,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils'

type Role = 'admin' | 'staff'
type Item = { href: string; label: string; icon: ComponentType<{ size?: number; className?: string }>; roles?: Role[]; badge?: number }

export function AdminShell({
  user,
  counts,
  children,
}: {
  user: { name: string; email: string; role: Role }
  counts: { messages: number; pendingOrders: number }
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])

  const groups: { label: string; items: Item[] }[] = [
    { label: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: IconGrid }] },
    {
      label: 'Catalogue',
      items: [
        { href: '/admin/products', label: 'Products', icon: IconBox },
        { href: '/admin/categories', label: 'Categories', icon: IconLayers },
      ],
    },
    {
      label: 'Content',
      items: [
        { href: '/admin/content', label: 'Homepage', icon: IconHome },
        { href: '/admin/pages', label: 'Pages & FAQ', icon: IconFile },
        { href: '/admin/journal', label: 'Journal', icon: IconSparkle },
      ],
    },
    {
      label: 'Customers',
      items: [
        { href: '/admin/orders', label: 'Orders', icon: IconBag, roles: ['admin'], badge: counts.pendingOrders },
        { href: '/admin/discounts', label: 'Discount codes', icon: IconGift, roles: ['admin'] },
        { href: '/admin/messages', label: 'Messages', icon: IconInbox, badge: counts.messages },
        { href: '/admin/subscribers', label: 'Subscribers', icon: IconMail, roles: ['admin'] },
      ],
    },
    {
      label: 'Atelier',
      items: [
        { href: '/admin/team', label: 'Team', icon: IconUsers, roles: ['admin'] },
        { href: '/admin/settings', label: 'Settings', icon: IconSettings, roles: ['admin'] },
      ],
    },
  ]

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`))

  return (
    <ToastProvider>
      <div className="min-h-svh bg-pearl text-body lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside
          className={cn(
            'surface-silver fixed inset-y-0 left-0 z-50 w-[16.5rem] transition-transform duration-500 ease-[var(--ease-expo)] lg:sticky lg:top-0 lg:h-svh lg:translate-x-0',
            open ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div className="pointer-events-none absolute -top-24 -left-24 size-64 rounded-full bg-plum-300/25 blur-3xl" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[1.5px] bg-[linear-gradient(180deg,#eceaff_0%,#887cec_28%,#33229a_55%,#8c7fec_80%,#eceaff_100%)]" />
          <div className="relative flex h-full flex-col px-3 py-5">
            <div className="flex items-center justify-between px-2">
              <Link href="/admin" aria-label="Dashboard">
                <LogoInline tone="ink" className="text-[1.2rem]" />
              </Link>
              <button type="button" className="icon-btn size-9 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
                <IconClose size={16} />
              </button>
            </div>
            <p className="micro mt-2 px-2 text-silver-600">Atelier Console</p>

            <nav className="no-scrollbar mt-7 flex-1 space-y-6 overflow-y-auto" aria-label="Admin">
              {groups.map((group) => {
                const items = group.items.filter((i) => !i.roles || i.roles.includes(user.role))
                if (!items.length) return null
                return (
                  <div key={group.label}>
                    <p className="eyebrow px-3 text-[0.58rem] text-silver-600">{group.label}</p>
                    <ul className="mt-2 space-y-0.5">
                      {items.map(({ href, label, icon: Icon, badge }) => {
                        const active = isActive(href)
                        return (
                          <li key={href}>
                            <Link
                              href={href}
                              className={cn(
                                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.86rem] transition-all duration-300',
                                active ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.05),0_10px_24px_-14px_rgba(72,40,120,0.45)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:bg-white/70 hover:text-body',
                              )}
                            >
                              <Icon size={18} className={cn('transition-colors', active ? 'text-plum-700' : 'text-silver-600 group-hover:text-silver-800')} />
                              {label}
                              {badge ? (
                                <span className="ml-auto rounded-full bg-plum-100 px-2 py-0.5 text-[0.62rem] tabular-nums text-plum-800">{badge}</span>
                              ) : null}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </nav>

            <div className="mt-4 space-y-1 border-t border-body/[0.08] pt-4">
              <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[0.84rem] text-silver-700 hover:bg-white/70 hover:text-body">
                <IconExternal size={17} /> View storefront
              </a>
              <Link
                href="/admin/account"
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 transition',
                  isActive('/admin/account') ? 'bg-white ring-1 ring-plum-300/60' : 'hover:bg-white/70',
                )}
              >
                <Initials name={user.name} className="size-8" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.84rem]">{user.name}</span>
                  <span className="micro block text-silver-600 capitalize">{user.role}</span>
                </span>
                <IconUser size={15} className="text-silver-600" />
              </Link>
              <form action={logout}>
                <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[0.84rem] text-silver-700 hover:bg-white/70 hover:text-body">
                  <IconLogout size={17} /> Sign out
                </button>
              </form>
            </div>
          </div>
        </aside>

        {open && <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-body/20 backdrop-blur-sm lg:hidden" />}

        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-plum-200/80 bg-pearl/85 px-4 backdrop-blur-xl lg:hidden">
            <button type="button" onClick={() => setOpen(true)} className="icon-btn hover:bg-body/[0.08]" aria-label="Open menu">
              <IconMenu size={22} />
            </button>
            <LogoInline tone="ink" className="text-[1.15rem]" />
            <Initials name={user.name} className="size-9" />
          </header>
          <main className="mx-auto max-w-[1400px] px-4 py-7 md:px-8 md:py-10">{children}</main>
        </div>
      </div>
    </ToastProvider>
  )
}
