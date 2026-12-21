import { motion } from 'motion/react'
import { NavLink, Outlet } from 'react-router'
import { NAV } from '../shared/nav'

export function MobileShell() {
  return (
    <div className="min-h-dvh max-w-full overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <Outlet />
      {/* Flat bottom bar with a thick top edge; the active tab is an outlined, tinted tile whose icon pops */}
      <motion.nav layoutRoot className="fixed inset-x-0 bottom-0 z-30 transform-gpu border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl gap-1 p-2" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className="relative isolate flex h-14 flex-col outline-none focus-visible:ring-2 focus-visible:ring-brand-400 items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold uppercase tracking-wide">
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-0 -z-10 rounded-2xl border-2 border-brand-300 bg-brand-100/70"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                      />
                    )}
                    <motion.span animate={isActive ? { scale: [1, 1.35, 1], rotate: [0, -10, 0] } : { scale: 1 }} transition={{ duration: 0.4 }}>
                      <item.icon className={isActive ? 'text-link' : 'text-ink-soft'} size={24} strokeWidth={isActive ? 2.75 : 2.25} aria-hidden="true" />
                    </motion.span>
                    <span className={isActive ? 'text-link' : 'text-ink-soft'}>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </motion.nav>
    </div>
  )
}
