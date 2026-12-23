import { useCallback, useEffect, useState } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { arrangeByOrder, moved } from "./reorder"

export { moved }

const KEY = "retro-beats:order"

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
  const arrange = useCallback(<S extends { id: number }>(songs: S[]): S[] => arrangeByOrder(songs, order), [order])

  /** Saves the list as it is now shown, after a song was carried from `from` to `to` */
  const move = useCallback((shown: { id: number }[], from: number, to: number) => {
    const next = moved(shown, from, to).map((s) => s.id)
    setOrder(next)
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
  }, [])

  return { arrange, move, custom: order.length > 0 }
}
