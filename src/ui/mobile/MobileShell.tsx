import { motion } from 'motion/react'
import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'

export function MobileShell() {
  return (
    <div className="min-h-dvh max-w-full overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className="flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-xs font-medium"
              >
                {({ isActive }) => (
                  <>
                    {/* Material 3 nav bar: the pill wraps only the icon, so a long label never spills out of it */}
                    <span className="relative isolate flex h-8 w-16 items-center justify-center">
                      {isActive && (
                        <motion.span
                          layoutId="tab-pill"
                          className="absolute inset-0 -z-10 rounded-full bg-brand-100"
                          transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }}
                        />
                      )}
                      <item.icon className={isActive ? 'text-link' : 'text-ink-soft'} size={24} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                    </span>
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
