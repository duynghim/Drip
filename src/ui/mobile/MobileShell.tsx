import { motion } from 'motion/react'
import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'

export function MobileShell() {
  return (
    <div className="min-h-dvh pb-24">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 border-t border-brand-100 bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className="relative isolate flex flex-col items-center gap-1 py-3 text-xs font-medium"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-x-6 inset-y-1.5 -z-10 rounded-btn bg-brand-50"
                        transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }}
                      />
                    )}
                    <item.icon className={isActive ? 'text-brand-700' : 'text-ink-soft'} size={24} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                    <span className={isActive ? 'text-brand-700' : 'text-ink-soft'}>{item.label}</span>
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
