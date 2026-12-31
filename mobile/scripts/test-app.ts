/**
 * Checks of the app's own rules other than lyrics: putting songs in order by dragging (Agregadas, playlists, the
 * queue), searching, and the artist names read from tags. Run with `npm run test:app`; `npm test` runs these and the
 * lyric tests, and EAS runs `npm test` before a build, so a change that breaks them stops the build.
 */
import { contrast, mix, saturation, toneFromPalette } from "../src/color"
import { cleanArtist, parseName } from "../src/library/names"
import { arrangeOrder, nextUp, orderAfterMove } from "../src/queue"
import { arrangeByOrder, moved, reorderedIds, rowAt, slotFor } from "../src/reorder"
import { findIn, searchKey, searchWords } from "../src/search"

declare const process: { exitCode?: number }
const same = (actual: unknown, expected: unknown) => {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  if (a !== e) throw new Error(`se esperaba ${e} y salió ${a}`)
}
let passed = 0
const test = (name: string, fn: () => void) => {
  try {
    fn()
    passed++
  } catch (e) {
    console.error(`FALLA: ${name}\n`, e instanceof Error ? e.message : e)
    process.exitCode = 1
  }
}

const ids = (list: { id: number }[]) => list.map((s) => s.id)
const songs = (...n: number[]) => n.map((id) => ({ id }))

test("mover una fila la saca de su lugar y la pone en el nuevo, hacia arriba y hacia abajo", () => {
  same(moved(["a", "b", "c", "d"], 3, 0), ["d", "a", "b", "c"])
  same(moved(["a", "b", "c", "d"], 0, 2), ["b", "c", "a", "d"])
  same(moved(["a", "b", "c"], 1, 1), ["a", "b", "c"])
})

test("Agregadas: sin orden propio queda igual; con orden, las nuevas van arriba y las que ya no están se ignoran", () => {
  same(ids(arrangeByOrder(songs(5, 4, 3), [])), [5, 4, 3])
  // The person put 3 first; 9 was added later, 7 is no longer on the phone
  same(ids(arrangeByOrder(songs(9, 5, 4, 3), [3, 7, 5, 4])), [9, 3, 5, 4])
})

test("en una lista, el orden arrastrado se guarda y las canciones que no se mostraban quedan al final", () => {
  same(reorderedIds([1, 2, 3, 4], [3, 1, 2]), [3, 1, 2, 4])
  same(reorderedIds([1, 2], [2, 1]), [2, 1])
})

test("la fila bajo el dedo y el lugar sobre el que va se calculan con el alto de fila", () => {
  // Padding 16, header 100, rows of 68
  same(rowAt(16 + 100 + 5, 16, 100, 68, 10), 0)
  same(rowAt(16 + 100 + 68 * 3 + 67, 16, 100, 68, 10), 3)
  same(rowAt(50, 16, 100, 68, 10), -1)
  same(rowAt(16 + 100 + 68 * 10, 16, 100, 68, 10), -1)
  // The lifted row's top half-way past the next slot goes there; far above or below it stays in the list
  same(slotFor(16 + 100 + 68 * 2 + 35, 16, 100, 68, 10), 3)
  same(slotFor(-500, 16, 100, 68, 10), 0)
  same(slotFor(99999, 16, 100, 68, 10), 9)
})

test("la cola: lo que viene después, con y sin «repetir todo»", () => {
  same(nextUp([1, 2, 3, 4, 5], 3, "off"), [4, 5])
  same(nextUp([1, 2, 3, 4, 5], 3, "all"), [4, 5, 1, 2])
  same(nextUp([1, 2, 3], null, "off"), [1, 2, 3])
})

test("mover una canción de la cola cambia solo lo que viene, y la cola sigue siendo la misma lista", () => {
  const order = [1, 2, 3, 4, 5]
  const off = orderAfterMove(order, 3, "off", 1, 0)
  same(off, [1, 2, 3, 5, 4])
  same(nextUp(off, 3, "off"), [5, 4])
  const all = orderAfterMove(order, 3, "all", 3, 0)
  same(nextUp(all, 3, "all"), [2, 4, 5, 1])
  same([...all].sort(), [1, 2, 3, 4, 5])
  // A queue kept in the person's order: songs removed are left out, new ones go at the end
  same(arrangeOrder([1, 2, 3, 4, 6], [3, 5, 1, 2, 4], new Set([2])), [3, 1, 4, 6])
})

test("búsqueda: las palabras se buscan en cualquier orden y sin mayúsculas ni signos", () => {
  same(searchWords("  ¡Noche,  NEÓN! "), ["noche", "neon"])
  const index = [
    { song: 1, key: searchKey("Noche de Neón Los Hermanos Luna") },
    { song: 2, key: searchKey("Marea Baja Estrella Fugaz") },
  ]
  same(findIn(index, "luna noche"), [1])
  same(findIn(index, "neón marea"), [])
  same(findIn(index, ""), null)
})

test("artistas de las etiquetas: canales y descripciones no son artistas", () => {
  same(cleanArtist("Kasane Teto - Topic"), "Kasane Teto")
  same(cleanArtist("RADWIMPSVEVO"), "RADWIMPS")
  same(cleanArtist("Creepy Nuts Official"), "Creepy Nuts")
  same(cleanArtist("Anime Lyrics"), "")
  same(cleanArtist("Various Artists"), "")
  same(cleanArtist("www.descargas.com"), "")
  same(cleanArtist("Epic Orchestral Cover"), "")
  same(cleanArtist("🔥🔥"), "")
})

test("nombres de archivo: «Artista - Título» y el resto como título", () => {
  const top = parseName("Ken Blast - The Top.mp3")
  same([top.artist, top.title], ["Ken Blast", "The Top"])
  const cover = parseName("Initial D - Deja Vu (Epic Orchestral Cover).mp3")
  same(cover.title.includes("Deja Vu"), true)
})

test("Dinámico: los tonos salen de la carátula y siempre se leen", () => {
  const bg = "#0f1115"
  same(mix("#000000", "#ffffff", 0.5), "#808080")
  same(Math.round(contrast("#000000", "#ffffff")), 21)
  same(saturation("#808080"), 0)
  // A blue cover gives a blue accent that reads on the dark ground, and a lyrics card whose words read at 7:1
  const blue = toneFromPalette(["#1e3a8a", "#2563eb", "#93c5fd"], bg)!
  same(contrast(blue.accent, bg) >= 4.5, true)
  same(contrast(blue.onAccent, blue.accent) >= 4.5, true)
  same(contrast(blue.lyricsText, blue.lyricsBg) >= 7, true)
  const [r, , b] = [parseInt(blue.accent.slice(1, 3), 16), 0, parseInt(blue.accent.slice(5, 7), 16)]
  same(b > r, true)
  // A grey cover gives nothing: the theme keeps its own tones
  same(toneFromPalette(["#777777", "#333333", undefined], bg), null)
})

console.log(`${passed} pruebas de la app correctas`)
