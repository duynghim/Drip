import { BarChart3, Layers, Settings, Sparkles, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }

export const NAV: NavItem[] = [
  { to: '/', label: 'Học', icon: Sparkles, end: true },
  { to: '/decks', label: 'Bộ thẻ', icon: Layers },
  { to: '/stats', label: 'Thống kê', icon: BarChart3 },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
]
