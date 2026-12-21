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

function buzz(style: 'Light' | 'Medium' | 'Heavy', webPattern: number | number[]): void {
  if (isNative) {
    void import('@capacitor/haptics')
      .then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle[style] }))
      .catch(() => {})
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(webPattern)
  }
}

/** Right answer: a firm single tap. */
export const success = () => buzz('Medium', 25)
/** Wrong answer: a double stutter. */
export function failure(): void {
  buzz('Heavy', [40, 40, 60])
  if (isNative) setTimeout(() => buzz('Heavy', 0), 110)
}
/** Session complete. */
export function celebrate(): void {
  buzz('Heavy', [30, 40, 30, 40, 90])
  if (isNative) {
    setTimeout(() => buzz('Medium', 0), 90)
    setTimeout(() => buzz('Heavy', 0), 190)
  }
}
