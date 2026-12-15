import { isNative } from '../../native/platform'

// Single place for tactile feedback. Native uses @capacitor/haptics, the browser falls back to the
// Vibration API where it exists (Android Chrome). Fire and forget: never await it in the UI.
export function tap(): void {
  if (isNative) {
    void import('@capacitor/haptics').then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle.Light })).catch(() => {})
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(10)
  }
}
