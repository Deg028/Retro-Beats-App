import { createContext, ReactNode, useContext, useEffect, useState } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useCoverTone } from "../useCoverTone"
import { DEFAULT_THEME, getTheme, resolveTheme, Theme } from "./themes"

export const THEME_KEY = "retro-beats:theme"
// The prototype stored a player design; map it to the closest theme once
const LEGACY_KEY = "retro-beats:design"
const LEGACY: Record<string, string> = { retro: "arcade", flat: "cinta", material: "pixel" }

type ThemeState = { theme: Theme; themeId: string; setThemeId: (id: string) => void; /** The saved theme has been read */ ready: boolean }

const ThemeCtx = createContext<ThemeState | null>(null)

/** `cover` is the open song's saved cover: a theme that follows covers takes its colours from it. */
export function ThemeProvider({ songId, cover, children }: { songId: number | null; cover?: string; children: ReactNode }) {
  const [themeId, setId] = useState(DEFAULT_THEME)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(THEME_KEY), AsyncStorage.getItem(LEGACY_KEY)])
      .then(([saved, legacy]) => {
        const id = saved ?? (legacy ? LEGACY[legacy] : null)
        if (id) setId(getTheme(id).id)
      })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const setThemeId = (id: string) => {
    setId(id)
    AsyncStorage.setItem(THEME_KEY, id).catch(() => {})
  }

  const base = getTheme(themeId)
  const tone = useCoverTone(cover, base.dynamic, base.c.bg)
  const theme = resolveTheme(base, songId, tone)
  return <ThemeCtx.Provider value={{ theme, themeId, setThemeId, ready }}>{children}</ThemeCtx.Provider>
}

function useThemeState() {
  const ctx = useContext(ThemeCtx)
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider")
  return ctx
}

export const useTheme = () => useThemeState().theme
export const useThemeControl = () => useThemeState()
