// Full class names so Tailwind's scanner can see them. Never build these with template strings.
export const DECK_COLORS = {
1: { bg: 'bg-deck-1', soft: 'bg-deck-1/15', text: 'text-deck-1', tile: 'from-deck-1/15', name: 'Blue' },
2: { bg: 'bg-deck-2', soft: 'bg-deck-2/15', text: 'text-deck-2', tile: 'from-deck-2/15', name: 'Ocean' },
3: { bg: 'bg-deck-3', soft: 'bg-deck-3/15', text: 'text-deck-3', tile: 'from-deck-3/15', name: 'Purple' },
4: { bg: 'bg-deck-4', soft: 'bg-deck-4/15', text: 'text-deck-4', tile: 'from-deck-4/15', name: 'Green' },
5: { bg: 'bg-deck-5', soft: 'bg-deck-5/15', text: 'text-deck-5', tile: 'from-deck-5/15', name: 'Orange' },
6: { bg: 'bg-deck-6', soft: 'bg-deck-6/15', text: 'text-deck-6', tile: 'from-deck-6/15', name: 'Rose' },
7: { bg: 'bg-deck-7', soft: 'bg-deck-7/15', text: 'text-deck-7', tile: 'from-deck-7/15', name: 'Teal' },
} as const

export type DeckColor = keyof typeof DECK_COLORS
export const DECK_COLOR_KEYS = Object.keys(DECK_COLORS).map(Number) as DeckColor[]