// Single place for tactile feedback. Web uses the Vibration API where available (Android Chrome);
// the native app swaps this for @capacitor/haptics in Phase 7.
export function tap(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(10)
}
