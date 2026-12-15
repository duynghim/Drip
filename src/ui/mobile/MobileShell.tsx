import { motion } from 'motion/react'
import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'

export function MobileShell() {
  return (
    <div className="min-h-dvh pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className="relative isolate flex min-h-16 flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-x-4 inset-y-1.5 -z-10 rounded-2xl bg-brand-50"
                        transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }}
                      />
                    )}
                    <item.icon className={isActive ? 'text-link' : 'text-ink-soft'} size={24} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                    <span className={isActive ? 'text-link' : 'text-ink-soft'}>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
