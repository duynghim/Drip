import { defineConfig } from 'vitest/config'

// Security rules tests and reminder (Admin SDK) tests against the Firestore emulator. Run through `npm run test:rules`.
export default defineConfig({
  test: {
    include: ['src/**/*.emu.ts', 'reminder/**/*.emu.ts'],
    // All files share one emulator and each clears it: they must not run at the same time
    fileParallelism: false,
    env: { TZ: 'Asia/Ho_Chi_Minh' },
  },
})
