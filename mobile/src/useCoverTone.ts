import { requireOptionalNativeModule } from "expo"
import { useEffect, useState } from "react"
import { Platform } from "react-native"
import { Tone, toneFromPalette } from "./color"

type Palette = { dominant?: string; vibrant?: string; lightVibrant?: string; darkVibrant?: string; muted?: string; lightMuted?: string; darkMuted?: string }
type GetColors = (uri: string, config: { fallback: string; cache: boolean; key: string; pixelSpacing?: number }) => Promise<Palette>

// The colour reader is native (Android's Palette); Expo Go and builds made before it have none, and the theme then
// keeps its three fixed tones
const getColors: GetColors | null = (() => {
  if (Platform.OS !== "web" && !requireOptionalNativeModule("ImageColors")) return null
  try {
    // Loaded only when the native part exists: importing it in Expo Go throws
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("react-native-image-colors") as { getColors: GetColors }).getColors
  } catch {
    return null
  }
})()

/**
 * The tones of the open song's cover for a theme that follows covers (Dinámico): read once per cover (the reader keeps
 * its answers), null while reading, for songs without a saved cover or when the reader is missing.
 */
export function useCoverTone(cover: string | undefined, enabled: boolean, bg: string): Tone | null {
  const [found, setFound] = useState<{ cover: string; tone: Tone | null } | null>(null)
  useEffect(() => {
    if (!enabled || !cover || !getColors) return
    let alive = true
    getColors(cover, { fallback: "#000000", cache: true, key: cover, pixelSpacing: 5 })
      .then((p) => alive && setFound({ cover, tone: toneFromPalette([p.vibrant, p.lightVibrant, p.dominant, p.muted, p.darkVibrant], bg) }))
      .catch(() => alive && setFound({ cover, tone: null }))
    return () => {
      alive = false
    }
  }, [cover, enabled, bg])
  return enabled && found && found.cover === cover ? found.tone : null
}
