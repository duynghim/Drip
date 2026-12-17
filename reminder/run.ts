// Entry point for the scheduled reminder (GitHub Actions, see .github/workflows/reminder.yml).
// Run locally:  TZ=Asia/Ho_Chi_Minh DRIP_UID=... FIREBASE_SERVICE_ACCOUNT='{...}' npx tsx reminder/run.ts
import { applicationDefault, cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { runReminder } from './core'
import { createFirestoreDeps } from './firestoreDeps'

const REQUIRED_TZ = 'Asia/Ho_Chi_Minh'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

async function main() {
  // Study-day and reminder-time maths use the process time zone (JS Date), so it must be Vietnam's
  // (Node may report the alias Asia/Saigon, so check the UTC+7 offset, not the name; Vietnam has no DST)
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (new Date().getTimezoneOffset() !== -420) throw new Error(`Run with TZ=${REQUIRED_TZ} (process time zone is ${tz})`)

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  const app = initializeApp({
    credential: serviceAccount ? cert(JSON.parse(serviceAccount) as Record<string, string>) : applicationDefault(),
  })

  const deps = createFirestoreDeps(getFirestore(app), getMessaging(app), requireEnv('DRIP_UID'))
  const result = await runReminder(deps, new Date())
  console.log(JSON.stringify(result))
}

main().catch((error: unknown) => {
  console.error('[reminder] failed', error)
  process.exit(1)
})
