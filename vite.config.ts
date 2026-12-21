/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Deps of the lazy deck pages: pre-bundle them at startup, otherwise the dev server discovers them
  // on first navigation and reloads the page (losing whatever you were typing)
  optimizeDeps: {
    include: ['react-markdown', 'remark-gfm', 'remark-breaks', 'papaparse', 'highlight.js/lib/core'],
  },
  build: {
    rolldownOptions: {
      // lottie-web's expression engine uses eval, but we render the light player (no expressions)
      // and the bundle does not contain that code; only the analysis pass sees it.
      onwarn(warning, defaultHandler) {
        if (warning.code === 'EVAL' && warning.id?.includes('lottie-web')) return
        defaultHandler(warning)
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'reminder/**/*.test.ts'],
    // Pin the time zone so day-boundary tests behave the same on every machine
    env: { TZ: 'Asia/Ho_Chi_Minh' },
  },
})
