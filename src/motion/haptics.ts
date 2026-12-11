/** Light haptic tick where the platform has one (Android browsers); a no-op elsewhere. */
export function buzz(ms = 5) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms)
}
