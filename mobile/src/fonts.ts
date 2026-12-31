import AsyncStorage from "@react-native-async-storage/async-storage"
import { loadAsync } from "expo-font"
import { useEffect, useState } from "react"
import { THEME_KEY } from "./themes/ThemeContext"
import { DEFAULT_THEME, getTheme } from "./themes/themes"

/**
 * The typefaces of the themes, kept in the app itself (assets/fonts, with their licences) and only in the weights
 * a theme uses: the font packages bring every weight and italic of a family, about 10 MB, of which 1.8 MB are used.
 */
const FONTS: Record<string, number> = {
  BarlowCondensed_500Medium: require("../assets/fonts/BarlowCondensed_500Medium.ttf"),
  BarlowCondensed_600SemiBold: require("../assets/fonts/BarlowCondensed_600SemiBold.ttf"),
  Barlow_400Regular: require("../assets/fonts/Barlow_400Regular.ttf"),
  BebasNeue_400Regular: require("../assets/fonts/BebasNeue_400Regular.ttf"),
  DMSerifDisplay_400Regular: require("../assets/fonts/DMSerifDisplay_400Regular.ttf"),
  DotGothic16_400Regular: require("../assets/fonts/DotGothic16_400Regular.ttf"),
  Exo2_400Regular: require("../assets/fonts/Exo2_400Regular.ttf"),
  Exo2_600SemiBold: require("../assets/fonts/Exo2_600SemiBold.ttf"),
  Fraunces_400Regular: require("../assets/fonts/Fraunces_400Regular.ttf"),
  Fraunces_600SemiBold: require("../assets/fonts/Fraunces_600SemiBold.ttf"),
  Jersey10_400Regular: require("../assets/fonts/Jersey10_400Regular.ttf"),
  Orbitron_600SemiBold: require("../assets/fonts/Orbitron_600SemiBold.ttf"),
  Orbitron_800ExtraBold: require("../assets/fonts/Orbitron_800ExtraBold.ttf"),
  Outfit_400Regular: require("../assets/fonts/Outfit_400Regular.ttf"),
  Outfit_500Medium: require("../assets/fonts/Outfit_500Medium.ttf"),
  Outfit_600SemiBold: require("../assets/fonts/Outfit_600SemiBold.ttf"),
  PermanentMarker_400Regular: require("../assets/fonts/PermanentMarker_400Regular.ttf"),
  PixelifySans_700Bold: require("../assets/fonts/PixelifySans_700Bold.ttf"),
  PressStart2P_400Regular: require("../assets/fonts/PressStart2P_400Regular.ttf"),
  ShareTechMono_400Regular: require("../assets/fonts/ShareTechMono_400Regular.ttf"),
  Silkscreen_400Regular: require("../assets/fonts/Silkscreen_400Regular.ttf"),
  SpaceGrotesk_500Medium: require("../assets/fonts/SpaceGrotesk_500Medium.ttf"),
  SpaceMono_400Regular: require("../assets/fonts/SpaceMono_400Regular.ttf"),
  SpaceMono_700Bold: require("../assets/fonts/SpaceMono_700Bold.ttf"),
  VT323_400Regular: require("../assets/fonts/VT323_400Regular.ttf"),
}

const familiesOf = (id: string) => [...new Set(Object.values(getTheme(id).type).map((t) => t.family).filter((f): f is string => !!f))]

/**
 * Whether the app can be drawn: true once the saved theme's own typefaces are loaded (two to four files), so the
 * opening shows at once. The typefaces of the other themes load right after, while the opening plays, for the
 * Temas screen and a change of theme.
 */
export function useThemeFonts() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    AsyncStorage.getItem(THEME_KEY)
      .catch(() => null)
      .then((id) => {
        const first = Object.fromEntries(familiesOf(id ?? DEFAULT_THEME).filter((f) => FONTS[f]).map((f) => [f, FONTS[f]]))
        return loadAsync(first)
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true)
        loadAsync(FONTS).catch(() => {})
      })
    return () => {
      alive = false
    }
  }, [])
  return ready
}
