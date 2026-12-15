/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    include: ['src/**/*.test.ts'],
    // Pin the time zone so day-boundary tests behave the same on every machine
    env: { TZ: 'Asia/Ho_Chi_Minh' },
  },
})
