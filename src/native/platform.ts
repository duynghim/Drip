import { Capacitor } from '@capacitor/core'

/** True inside the Android app (Capacitor WebView), false in a normal browser. */
export const isNative = Capacitor.isNativePlatform()
