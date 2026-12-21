import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'
import { motion } from 'motion/react'
import { DripMark } from '../shared/DripMark'

export function DesktopShell() {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col gap-1 border-r-2 border-line bg-card p-4">
        <div className="mb-6 flex items-center gap-3 px-3 text-2xl font-bold">
          <DripMark size={36} /> Drip
        </div>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="relative isolate flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-extrabold uppercase tracking-wide"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="side-pill"
                    className="absolute inset-0 -z-10 rounded-2xl border-2 border-brand-300 bg-brand-100/70"
                    transition={{ type: 'spring', bounce: 0.15, duration: 0.3 }}
                  />
                )}
                <item.icon className={isActive ? 'text-link' : 'text-ink-soft'} size={20} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                <span className={isActive ? 'text-link' : 'text-ink-soft'}>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  )
}
