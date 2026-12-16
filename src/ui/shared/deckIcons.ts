import { BookOpen, Briefcase, Code, Dumbbell, Globe, GraduationCap, Heart, Landmark, Languages, Layers, Music, Palette, Plane, Stethoscope, Utensils, type LucideIcon } from 'lucide-react'

// Stored on the deck as the key. Unknown or missing keys fall back to DEFAULT_DECK_ICON.
export const DECK_ICONS = {
  layers: Layers,
  book: BookOpen,
  languages: Languages,
  globe: Globe,
  graduation: GraduationCap,
  code: Code,
  briefcase: Briefcase,
  stethoscope: Stethoscope,
  landmark: Landmark,
  music: Music,
  palette: Palette,
  dumbbell: Dumbbell,
  utensils: Utensils,
  plane: Plane,
  heart: Heart,
} as const satisfies Record<string, LucideIcon>

export type DeckIconKey = keyof typeof DECK_ICONS
export const DEFAULT_DECK_ICON: DeckIconKey = 'layers'
export const DECK_ICON_KEYS = Object.keys(DECK_ICONS) as DeckIconKey[]

export function deckIcon(key: string | undefined): LucideIcon {
  return (key && key in DECK_ICONS ? DECK_ICONS[key as DeckIconKey] : DECK_ICONS[DEFAULT_DECK_ICON])
}
