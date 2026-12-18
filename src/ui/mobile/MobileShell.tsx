import { motion } from 'motion/react'
import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'

export function MobileShell() {
  return (
    <div className="min-h-dvh max-w-full overflow-x-clip pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <Outlet />
      {/* Floating capsule dock: sits above the content instead of a full-width bar */}
      <nav className="fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-full bg-card/95 p-1.5 shadow-[var(--shadow-cloud)] ring-1 ring-line backdrop-blur">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className="relative isolate flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium">
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-brand-700"
                        transition={{ type: 'spring', bounce: 0.3, duration: 0.45 }}
                      />
                    )}
                    <item.icon className={isActive ? 'text-white' : 'text-ink-soft'} size={22} strokeWidth={isActive ? 2.25 : 2} aria-hidden="true" />
                    <span className={isActive ? 'text-white' : 'text-ink-soft'}>{item.label}</span>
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
