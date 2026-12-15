export type NavItem = { to: string; label: string; icon: string; end?: boolean }

// Emoji icons are placeholders until we pick an icon set
export const NAV: NavItem[] = [
  { to: '/', label: 'Học', icon: '📚', end: true },
  { to: '/decks', label: 'Deck', icon: '🗂️' },
  { to: '/stats', label: 'Thống kê', icon: '📊' },
  { to: '/settings', label: 'Cài đặt', icon: '⚙️' },
]
