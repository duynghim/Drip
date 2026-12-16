// Full class names so Tailwind's scanner can see them. Never build these with template strings.
export const DECK_COLORS = {
1: { bg: 'bg-deck-1', soft: 'bg-deck-1/15', text: 'text-deck-1', name: 'Xanh dương' },
2: { bg: 'bg-deck-2', soft: 'bg-deck-2/15', text: 'text-deck-2', name: 'Xanh biển' },
3: { bg: 'bg-deck-3', soft: 'bg-deck-3/15', text: 'text-deck-3', name: 'Tím' },
4: { bg: 'bg-deck-4', soft: 'bg-deck-4/15', text: 'text-deck-4', name: 'Xanh lá' },
5: { bg: 'bg-deck-5', soft: 'bg-deck-5/15', text: 'text-deck-5', name: 'Cam' },
6: { bg: 'bg-deck-6', soft: 'bg-deck-6/15', text: 'text-deck-6', name: 'Hồng' },
7: { bg: 'bg-deck-7', soft: 'bg-deck-7/15', text: 'text-deck-7', name: 'Xanh ngọc' },
} as const

export type DeckColor = keyof typeof DECK_COLORS
export const DECK_COLOR_KEYS = Object.keys(DECK_COLORS).map(Number) as DeckColor[]