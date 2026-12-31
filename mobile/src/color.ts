/**
 * Pure colour maths, kept out of React so the tests can run it: mixing, contrast and the tones a dark theme takes
 * from a cover's palette (Dinámico).
 */

type RGB = [number, number, number]

export function parseHex(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const toHex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")

/** `a` moved towards `b` by `t` (0 keeps `a`, 1 gives `b`). */
export function mix(a: string, b: string, t: number) {
  const x = parseHex(a)
  const y = parseHex(b)
  if (!x || !y) return a
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t])
}

function luminance(hex: string) {
  const c = parseHex(hex)
  if (!c) return 0
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two colours (1 to 21). */
export function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (l1 + 0.05) / (l2 + 0.05)
}

/** `color` pushed towards `towards` in small steps until it reaches `ratio` against `against` (or gives up at `towards`). */
export function untilContrast(color: string, against: string, ratio: number, towards: string) {
  let out = color
  for (let i = 1; i <= 20 && contrast(out, against) < ratio; i++) out = mix(color, towards, i / 20)
  return out
}

/** How colourful a colour is (0 grey to 1 pure hue), to skip the near-grey picks of a palette. */
export function saturation(hex: string) {
  const c = parseHex(hex)
  if (!c) return 0
  const max = Math.max(...c)
  const min = Math.min(...c)
  return max === 0 ? 0 : (max - min) / max
}

export type Tone = { accent: string; onAccent: string; tonal: string; lyricsBg: string; lyricsText: string; lyricsDim: string }

/**
 * The tones of a dark theme drawn from a cover's palette: the most colourful of its picks as the accent (made light
 * enough to read on `bg`), a dark tint of the cover behind it and a deep shade for the lyrics card, each checked for
 * contrast. Null when the palette is all grey, so the theme keeps its own colours.
 */
export function toneFromPalette(picks: (string | undefined)[], bg: string): Tone | null {
  const colours = picks.filter((p): p is string => !!p && !!parseHex(p))
  const lively = colours.filter((c) => saturation(c) > 0.25).sort((a, b) => saturation(b) - saturation(a))
  const hue = lively[0]
  if (!hue) return null
  const accent = untilContrast(hue, bg, 4.5, "#ffffff")
  const onAccent = untilContrast(mix(hue, "#000000", 0.75), accent, 4.5, "#000000")
  const lyricsBg = untilContrast(mix(hue, "#000000", 0.55), "#ffffff", 7, "#000000")
  const lyricsText = untilContrast(mix(hue, "#ffffff", 0.85), lyricsBg, 7, "#ffffff")
  return {
    accent,
    onAccent,
    tonal: mix(bg, hue, 0.14),
    lyricsBg,
    lyricsText,
    lyricsDim: untilContrast(mix(lyricsText, lyricsBg, 0.4), lyricsBg, 3, lyricsText),
  }
}
