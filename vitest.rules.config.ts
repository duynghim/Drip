import { defineConfig } from 'vitest/config'

// Security rules tests against the Firestore emulator. Run through `npm run test:rules`.
export default defineConfig({
  test: {
    include: ['src/**/*.emu.ts'],
    env: { TZ: 'Asia/Ho_Chi_Minh' },
  },
})
