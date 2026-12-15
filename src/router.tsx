import { createBrowserRouter } from 'react-router'
import { AppShell } from './ui/AppShell'
import { StatsPage } from './ui/shared/placeholders'
import { StudyHome } from './ui/study/StudyHome'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppShell,
    // Shown while a lazy route loads on the very first navigation
    HydrateFallback: () => <div className="flex min-h-dvh items-center justify-center text-4xl">💧</div>,
    children: [
      { index: true, Component: StudyHome },
      { path: 'study/:deckId', lazy: async () => ({ Component: (await import('./ui/study/StudyPage')).StudyPage }) },
      // Deck management pulls in markdown, highlighting and CSV parsing: load it only when opened
      { path: 'decks', lazy: async () => ({ Component: (await import('./ui/decks/DecksPage')).DecksPage }) },
      { path: 'decks/:deckId', lazy: async () => ({ Component: (await import('./ui/decks/DeckPage')).DeckPage }) },
      { path: 'stats', Component: StatsPage },
      { path: 'settings', lazy: async () => ({ Component: (await import('./ui/settings/SettingsPage')).SettingsPage }) },
    ],
  },
])
