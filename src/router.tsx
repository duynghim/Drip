import { createBrowserRouter } from 'react-router'
import { AppShell } from './ui/AppShell'
import { DecksPage, StatsPage } from './ui/shared/placeholders'
import { StudyPage } from './ui/shared/StudyPage'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppShell,
    children: [
      { index: true, Component: StudyPage },
      { path: 'decks', Component: DecksPage },
      { path: 'stats', Component: StatsPage },
    ],
  },
])
