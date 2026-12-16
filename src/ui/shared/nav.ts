import { BarChart3, Layers, Settings, Sparkles, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }

export const NAV: NavItem[] = [
  { to: '/', label: 'Study', icon: Sparkles, end: true },
  { to: '/decks', label: 'Decks', icon: Layers },
  { to: '/stats', label: 'Stats', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]
