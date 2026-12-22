import { useCallback, useEffect, useState } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"

const KEY = "retro-beats:order"

/** `list` with the item at `from` taken out and put back at `to` */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list]
  const [item] = out.splice(from, 1)
  out.splice(to, 0, item)
  return out
}

/**
 * The order the person gave the songs of «Agregadas» by dragging them, saved on the phone. Until they move one, the
 * list keeps its own order (newest first). Songs added after the last move go on top, newest first, as before.
 */
export function useSongOrder() {
  const [order, setOrder] = useState<number[]>([])
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setOrder(JSON.parse(raw) as number[]))
      .catch(() => {})
  }, [])

  /** The songs in the person's order; `songs` comes newest first */
  const arrange = useCallback(
    <S extends { id: number }>(songs: S[]): S[] => {
      if (!order.length) return songs
      const at = new Map(order.map((id, i) => [id, i]))
      const fresh = songs.filter((s) => !at.has(s.id))
      const placed = songs.filter((s) => at.has(s.id)).sort((a, b) => at.get(a.id)! - at.get(b.id)!)
      return [...fresh, ...placed]
    },
    [order],
  )

  /** Saves the list as it is now shown, after a song was carried from `from` to `to` */
  const move = useCallback((shown: { id: number }[], from: number, to: number) => {
    const next = moved(shown, from, to).map((s) => s.id)
    setOrder(next)
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
  }, [])

  return { arrange, move, custom: order.length > 0 }
}
