import { useEffect, useMemo, useState } from "react"

/**
 * The form a title is searched in: lower case, accents off («Última» is found by «ultima»), punctuation turned into
 * spaces. Unlike `normalize` (names.ts, made for matching database results), letters of every script stay, so
 * Japanese titles can be searched in Japanese.
 */
export const searchKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s\-_.,;:!?¡¿'"`´()[\]{}<>【】「」『』（）［］〔〕・･/\\|~～&+*#@%^=$€。、！？：；]+/g, " ")
    .trim()

/** The words of what was typed, ready to be looked for in a `searchKey` */
export const searchWords = (typed: string) => searchKey(typed).split(" ").filter(Boolean)

/**
 * Each song's title and artist in search form, worked out once per list instead of on every key pressed: the index
 * the search reads from.
 */
export function useSearchIndex<S extends { id: number; title: string; artist: string }>(songs: readonly S[]) {
  return useMemo(() => songs.map((song) => ({ song, key: searchKey(`${song.title} ${song.artist}`) })), [songs])
}

/** The songs of the index that hold every typed word, or null when nothing is typed */
export function findIn<S>(index: readonly { song: S; key: string }[], typed: string): S[] | null {
  const words = searchWords(typed)
  if (!words.length) return null
  const out: S[] = []
  for (const row of index) if (words.every((w) => row.key.includes(w))) out.push(row.song)
  return out
}

/**
 * `value` once it has stopped changing for `ms`: the search box shows each key at once, while the list behind it is
 * filtered only when the typing pauses. Clearing the box is passed on at once.
 */
export function useDebounced<T>(value: T, ms = 180): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    if (value === "" || value === null) {
      setSettled(value)
      return
    }
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}
