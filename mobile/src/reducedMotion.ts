import { useSyncExternalStore } from "react"
import { AccessibilityInfo } from "react-native"

/**
 * Whether the phone asks for less movement (Android: Accesibilidad › Quitar animaciones). Openings then cut to their
 * end, titles stop sliding, discs and reels stand still and screens change without gliding.
 */
let reduce = false
const listeners = new Set<() => void>()
const set = (value: boolean) => {
  if (value === reduce) return
  reduce = value
  listeners.forEach((l) => l())
}
AccessibilityInfo.isReduceMotionEnabled()
  .then(set)
  .catch(() => {})
AccessibilityInfo.addEventListener("reduceMotionChanged", set)

/** For code outside React (animation helpers): the setting as last read. */
export const reduceMotion = () => reduce

/** The setting, redrawing the component when the person changes it. */
export function useReducedMotion() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => reduce,
  )
}
