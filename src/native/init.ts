import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import type { createBrowserRouter } from 'react-router'
import { isNative } from './platform'

/**
 * Native-only setup: system bar style and the Android Back button.
 * Loaded lazily so the plain web build never pulls the Capacitor plugins in at startup.
 */
export async function initNative(router: ReturnType<typeof createBrowserRouter>): Promise<void> {
  if (!isNative) return
  const { App } = await import('@capacitor/app')

  // Light app background, so dark icons in the status and navigation bars
  await SystemBars.setStyle({ style: SystemBarsStyle.Light })

  void App.addListener('backButton', () => {
    // 1. An open dialog (native <dialog>) closes first
    const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
    if (dialog) {
      dialog.close()
      return
    }
    // 2. React Router stores the position in the history stack as history.state.idx
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) void router.navigate(-1)
    else if (router.state.location.pathname !== '/') void router.navigate('/', { replace: true })
    else void App.exitApp()
  })
}
