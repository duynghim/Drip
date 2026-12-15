import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // Must match the Android app registered in the Firebase console (package name). Changing it later
  // means a new Firebase app + new google-services.json, so decide before the first build.
  appId: 'dev.drip.app',
  appName: 'Drip',
  webDir: 'dist',
  android: {
    // Dev builds are served over http://localhost; keep production on the default https scheme
    allowMixedContent: false,
  },
  plugins: {
    FirebaseAuthentication: {
      // Google sign-in only. We sign in with the native Google account picker, then hand the idToken
      // to the Firebase JS SDK (see authService.ts), so the native Firebase Auth session is skipped.
      skipNativeAuth: true,
      providers: ['google.com'],
    },
    SystemBars: { insetsHandling: 'native' },
  },
}

export default config
