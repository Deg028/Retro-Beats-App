import { ReactNode } from "react"
import { StyleSheet, useWindowDimensions, View } from "react-native"
import Svg, { Polygon } from "react-native-svg"
import { useTheme } from "../themes/ThemeContext"
import { Theme } from "../themes/themes"
import { Equalizer } from "./Pixel"
import { IconButton, Press, T } from "./ui"

/** The second colour of a sleeve, cut diagonally into its right side. It fills whatever box it is put in. */
export function SleeveCut({ color }: { color: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
      <Polygon points="66,0 100,0 100,100 80,100" fill={color} />
    </Svg>
  )
}

// How wide a digit is, as a share of the font size, so the big figure fills its place without spilling over
const DIGIT: Record<string, number> = {
  PressStart2P_400Regular: 1,
  PixelifySans_700Bold: 0.6,
  PermanentMarker_400Regular: 0.62,
  DMSerifDisplay_400Regular: 0.58,
  Fraunces_600SemiBold: 0.62,
  Outfit_600SemiBold: 0.58,
  VT323_400Regular: 0.5,
  Jersey10_400Regular: 0.44,
}

/** The font size that makes `text` in the theme's display face fill `room` dp, never over `max`. */
export function fitDisplay(theme: Theme, text: string, room: number, max: number) {
  const k = DIGIT[theme.type.display.family ?? ""] ?? 0.6
  return Math.floor(Math.min(max, room / Math.max(1, text.length * k)))
}

/** Letter spacing for a big figure: tightened, except in monospaced pixel faces whose squares would overlap. */
export function figureSpacing(theme: Theme) {
  return (DIGIT[theme.type.display.family ?? ""] ?? 0.6) >= 0.9 ? 0 : -2
}

/** Colours of a button printed on the sleeve: the ground's colour on dark themes, the sleeve's ink on light ones. */
export function sleeveButton(theme: Theme) {
  // When the sleeve's corner is the ground's own colour (Funda), a dark button would vanish into it
  const inverse = !theme.dark || theme.c.field2 === theme.c.bg
  return inverse ? { bg: theme.c.onField, fg: theme.c.field } : { bg: theme.c.bg, fg: theme.c.text }
}

/**
 * The block of colour that opens Inicio, like the cover of one volume of a compilation: the section's name, the
 * number of songs printed huge, a line of figures and the Mix button. While searching it folds to the search box.
 */
export function SleeveHeader({
  title,
  count,
  line,
  playing,
  searching,
  onMenu,
  onSearch,
  onMix,
  mixDisabled,
  search,
}: {
  title: string
  count: number
  line: string
  playing: boolean
  searching: boolean
  onMenu: () => void
  onSearch: () => void
  onMix: () => void
  mixDisabled: boolean
  /** The search box, shown in place of the title and the figure */
  search?: ReactNode
}) {
  const theme = useTheme()
  const { width } = useWindowDimensions()
  const ink = theme.c.onField
  const figure = String(count)
  const button = sleeveButton(theme)
  return (
    <View style={[styles.sleeve, { backgroundColor: theme.c.field, minHeight: searching ? 0 : 232 }]}>
      {theme.c.field2 && !searching && <SleeveCut color={theme.c.field2} />}
      <View style={styles.top}>
        <IconButton icon="menu" onPress={onMenu} label={`Sección: ${title}. Abrir menú`} color={ink} boxed={false} />
        <View style={styles.topRight}>
          {!searching && <Equalizer playing={playing} bars={5} height={20} color={ink} />}
          <IconButton icon={searching ? "close" : "search"} onPress={onSearch} label={searching ? "Cerrar la búsqueda" : "Buscar canción"} color={ink} boxed={false} />
        </View>
      </View>
      {searching ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{search}</View>
      ) : (
        <>
          <T
            variant="display"
            color={ink}
            numberOfLines={1}
            accessible={false}
            style={[styles.figure, { letterSpacing: figureSpacing(theme), fontSize: fitDisplay(theme, figure, width * 0.6, 140), lineHeight: fitDisplay(theme, figure, width * 0.6, 140) * 0.92 }]}
          >
            {figure}
          </T>
          <View style={styles.bottom}>
            <View style={{ flex: 1, gap: 6 }}>
              <T variant="display" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: fitDisplay(theme, title, width * 0.56, 44), lineHeight: fitDisplay(theme, title, width * 0.56, 44) * 1.1 }}>
                {title}
              </T>
              <T variant="caption" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                {line}
              </T>
            </View>
            <Press
              onPress={onMix}
              disabled={mixDisabled}
              accessibilityRole="button"
              accessibilityLabel="Mix: reproducir todo al azar"
              radius={theme.radius.lg}
              style={[styles.mix, { backgroundColor: button.bg, borderRadius: theme.radius.lg, opacity: mixDisabled ? 0.5 : 1 }]}
            >
              <T variant="label" color={button.fg} maxFontSizeMultiplier={1.2}>
                Mix
              </T>
            </Press>
          </View>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  sleeve: { overflow: "hidden", marginBottom: 8 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4, paddingTop: 4 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  figure: { position: "absolute", right: 14, top: 46, textAlign: "right" },
  bottom: { flexDirection: "row", alignItems: "flex-end", gap: 12, paddingHorizontal: 16, paddingBottom: 16, marginTop: "auto" },
  mix: { minHeight: 48, minWidth: 72, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
})
