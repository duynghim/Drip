# Drip 💧

Spaced-repetition flashcards (FSRS) for one person: web app for adding cards on a computer, Android app (Capacitor) for studying.
React 19, TypeScript, Vite, Tailwind 4, Firebase (Auth with Google, Firestore), ts-fsrs.

## Develop

```bash
npm install
npm run dev            # against the real Firebase project (.env.local)
npm run emulators      # Auth + Firestore emulators (needs Java), then in another terminal:
npm run dev:emu        # app against the emulators (.env.emulator), nothing touches production
npm test               # unit tests (domain, converters, reminder logic)
npm run test:rules     # Firestore rules + reminder queries against the emulator
npm run lint && npm run build
```

Code, comments and logs are English; only text shown in the UI is Vietnamese.

## Layout

| Path | What |
| --- | --- |
| `src/domain` | Pure logic: scheduler, queue, forecast, streak, stats, CSV, backup, reminder slots. No React, no Firebase. |
| `src/data` | Firestore access (converters are the only Date/Timestamp conversion point), auth service. |
| `src/ui` | Screens: `study`, `decks`, `stats`, `settings`, shells, shared components. |
| `src/native` | Capacitor-only code (push, Back button). |
| `reminder/` | Scheduled push sender (Admin SDK), run by GitHub Actions. |
| `android/` | Capacitor Android project. |
| `docs/` | `android.md`, `reminders.md`, `release.md`. |

## Docs

- [Android build and sign-in](docs/android.md)
- [Study reminders (push without Cloud Functions)](docs/reminders.md)
- [Deploy web and release the APK](docs/release.md)
