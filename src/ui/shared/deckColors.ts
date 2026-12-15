// Full class names so Tailwind's scanner can see them. Never build these with template strings.
export const DECK_COLORS = {
1: { bg: 'bg-deck-1', text: 'text-deck-1' },
2: { bg: 'bg-deck-2', text: 'text-deck-2' },
3: { bg: 'bg-deck-3', text: 'text-deck-3' },
4: { bg: 'bg-deck-4', text: 'text-deck-4' },
5: { bg: 'bg-deck-5', text: 'text-deck-5' },
6: { bg: 'bg-deck-6', text: 'text-deck-6' },
7: { bg: 'bg-deck-7', text: 'text-deck-7' },
} as const

export type DeckColor = keyof typeof DECK_COLORS
export const DECK_COLOR_KEYS = Object.keys(DECK_COLORS).map(Number) as DeckColor[]