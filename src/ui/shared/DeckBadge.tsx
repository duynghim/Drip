import { createElement } from 'react'
import { deckIcon } from './deckIcons'
import { DECK_COLORS, type DeckColor } from './deckColors'

/** Rounded square tinted with the deck's colour. Same shape everywhere a deck is listed. */
export function DeckBadge({ color, icon, size = 'md' }: { color: number; icon?: string; size?: 'md' | 'lg' }) {
  const c = DECK_COLORS[color as DeckColor] ?? DECK_COLORS[1]
  const box = size === 'lg' ? 'size-14' : 'size-12'
  return (
    <span aria-hidden="true" className={`flex ${box} shrink-0 items-center justify-center rounded-2xl ${c.soft} ${c.text}`}>
      {createElement(deckIcon(icon), { size: size === 'lg' ? 28 : 24 })}
    </span>
  )
}
