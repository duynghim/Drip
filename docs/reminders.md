# Study reminders (push without Cloud Functions)

Android push goes through FCM. FCM itself is free and works on the Spark plan; only Cloud Functions needs billing.
So the sender is a small script (`reminder/`) that GitHub Actions runs on a schedule:

```
Settings screen -> users/{uid}/meta/settings  (reminderEnabled, reminderTimes)
Android app     -> users/{uid}/devices/{fcmToken}
GitHub Actions  -> reminder/run.ts -> Admin SDK -> counts due cards -> FCM -> phone
                   dedupe: users/{uid}/meta/notify.lastSent = "YYYY-MM-DD#slot" (claimed in a transaction before sending)
```

## One-time setup

1. Deploy rules (new `meta/settings` and `devices` rules): `firebase deploy --only firestore:rules`.
2. Firebase console, Project settings, Service accounts, "Generate new private key". Keep the JSON out of git.
3. Your uid: Firebase console, Authentication, Users, copy "User UID".
4. GitHub repo (must be **private**), Settings, Secrets and variables, Actions, add:
   - `FIREBASE_SERVICE_ACCOUNT`: the whole JSON file content
   - `DRIP_UID`: your uid
5. Android: add `google-services.json` (see `docs/android.md`), install the app, Settings tab, turn on the reminder and allow notifications.
6. Test: GitHub, Actions, "Study reminder", "Run workflow". The log ends with a JSON result, for example
   `{"status":"sent",...}`, or `{"status":"no-slot"}` outside your reminder time. To force a test, set the time to a few
   minutes ago and make sure some card is due.

Run locally: `TZ=Asia/Ho_Chi_Minh DRIP_UID=<uid> FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" npm run reminder`.

## Behaviour worth knowing

- A reminder is only sent when something is due: started cards due today plus new cards still allowed by each deck's daily limit.
- Study before the reminder time and there is nothing to say, so no push.
- Each (day, reminder index) is sent once. A slot is still sent up to 3 hours late, then skipped.
- If no device is registered or every send fails, the slot is released so the next run retries.
- Tokens FCM reports as dead are deleted from `devices`.
- The cron windows in `.github/workflows/reminder.yml` limit cost (about 850 of 2000 free minutes a month). A reminder time
  outside 07:00-09:59 or 19:00-22:59 Vietnam time never fires until you edit the cron lines.
- GitHub's scheduler can start a run several minutes late, sometimes more. Fine for a nudge, not for exact times.
- Android "Force stop" blocks FCM until the app is opened again. Xiaomi, Oppo and Vivo also need Autostart on and battery
  optimisation off for the app.

## Moving to the Java backend later

`reminder/core.ts` is the decision logic behind an interface (`ReminderDeps`) and has no Firebase imports. A Spring Boot
`@Scheduled` job would implement the same steps: settings, `currentSlot`, claim, count, send. Firebase Admin SDK for Java has
the same Firestore and FCM calls as `reminder/firestoreDeps.ts`.
