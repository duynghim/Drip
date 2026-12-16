import { createBrowserRouter } from 'react-router'
import { AppShell } from './ui/AppShell'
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
      { path: 'study/folder/:folderId', lazy: async () => ({ Component: (await import('./ui/study/StudyPage')).StudyFolderPage }) },
      // Deck management pulls in markdown, highlighting and CSV parsing: load it only when opened
      { path: 'decks', lazy: async () => ({ Component: (await import('./ui/decks/DecksPage')).DecksPage }) },
      { path: 'decks/:deckId', lazy: async () => ({ Component: (await import('./ui/decks/DeckPage')).DeckPage }) },
      { path: 'decks/:deckId/settings', lazy: async () => ({ Component: (await import('./ui/decks/DeckSettingsPage')).DeckSettingsPage }) },
      { path: 'decks/folder/:folderId', lazy: async () => ({ Component: (await import('./ui/decks/FolderPage')).FolderPage }) },
      { path: 'stats', lazy: async () => ({ Component: (await import('./ui/stats/StatsPage')).StatsPage }) },
      { path: 'activity', lazy: async () => ({ Component: (await import('./ui/stats/ActivityPage')).ActivityPage }) },
      { path: 'settings', lazy: async () => ({ Component: (await import('./ui/settings/SettingsPage')).SettingsPage }) },
    ],
  },
])
