import { useEffect, useEffectEvent, useRef, useState } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { Directory, File, Paths } from "expo-file-system"
import { Song } from "../data"
import { pickFolder } from "../library/scan"
import { readEmbeddedLyrics, readPicture } from "../library/tags"
import { readLyricsFile } from "./local"
import { lyricsHaveJapanese, romanise, translateTitle } from "./romaji"
import { sleep } from "./http"
import { compactPicture, isCompact } from "./compact"
import { lookup, saveCover } from "./lookup"
import { alignJapanese, japaneseSegments, looksLikeRomaji, mergeJapanese } from "./japanese"
import { estimateTimes, findJapanesePlain, splitLyrics, tidyLyrics } from "./lrclib"
import { findJapaneseText } from "./netease"
import { readThumbnails, saveThumbnail, SNAPTUBE_HINT } from "./snaptube"
import { Entry, InfoStore } from "./store"
import { isSnaptubeFile, LYRICS_V, LyricsSource, reviewLyrics, SOURCES_V, Review, wanted } from "./lyricsPolicy"
import { Platform } from "react-native"
// Files whose tags the app can read (ID3 in MP3, atoms in MP4, Vorbis comments in Ogg and FLAC)
const TAGGED = /\.(?:mp3|m4a|m4b|mp4|opus|ogg|oga|flac)$/i

const SNAPTUBE_KEY = "retro-beats:snaptube-folder"
const ROMAJI_KEY = "retro-beats:romaji"

export type AuditRow = Review & { id: number; name: string }
export type AuditReport = { total: number; ok: number; none: number; plain: number; estimated: number; suspect: AuditRow[]; /** songs worth looking up again: doubtful, untimed or with guessed times */ redo: number[]; at: number }

export type LyricsState = "off" | "loading" | "found" | "none" | "error"

/** After this many songs in a row fail to reach the server, a bulk run waits a minute; after a few such waits it stops and says so. */
const MAX_FAILS_IN_A_ROW = 3
const PAUSE_MS = 60_000
const MAX_PAUSES = 3

/**
 * Looks up lyrics, names and cover for the song that is playing, and for the whole library on request.
 * Results go to the store, which saves them; the player reads them back as part of each song.
 */
export function useSongInfo(store: InfoStore, current: Song | null) {
  const [busy, setBusy] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null)
  const [bulkError, setBulkError] = useState<string | null>(null)
  const inflight = useRef(new Set<number>())
  const stopRequested = useRef(false)
  // Bulk runs last minutes: they must read the entries as they are now, not as they were when the run began
  const entriesRef = useRef(store.entries)
  useEffect(() => {
    entriesRef.current = store.entries
  })

  /** Looks up what is missing for one song. Returns false if the servers could not be reached. */
  const run = async (song: Song, force = false): Promise<boolean> => {
    const entry = entriesRef.current[song.id]
    const want = wanted(song, entry, force)
    if ((!want.lyrics && !want.cover) || inflight.current.has(song.id)) return true
    inflight.current.add(song.id)
    setBusy(song.id)
    let error: string | undefined
    try {
      const found = await lookup(song, want)
      error = found.error
      // A SnapTube lyrics file beside the song fills in where the internet had nothing, or only untimed words
      let lyrics = found.lyrics
      let source: LyricsSource = "web"
      if (want.lyrics && song.lyricsUri && !lyrics?.synced) {
        const local = await readLyricsFile(song.lyricsUri)
        if (local && (local.synced || !lyrics)) {
          lyrics = local
          source = isSnaptubeFile(song.lyricsUri) ? "snaptube" : "file"
        }
      }
      // The sung words only, before deciding anything: headings like "[Chorus]" are neither lyrics nor worth timing
      if (lyrics) lyrics = tidyLyrics(lyrics)
      const now = Date.now()
      if (want.lyrics && lyrics !== undefined) {
        const looked = { lyricsAt: now, lyricsFor: song.duration, syncTriedAt: now, lyricsV: LYRICS_V, srcV: SOURCES_V }
        if (lyrics) {
          // `canReplace` (lyricsPolicy.ts) decides whether this may take the place of what is saved: timed lyrics never lose to untimed ones
          const saved = await store.applyLyrics(song.id, lyrics, source, looked, force)
          if (!saved) store.patch(song.id, { syncTriedAt: now, lyricsV: LYRICS_V })
        } else if (!entry?.lyrics) {
          store.saveLyrics(song.id, null)
          store.patch(song.id, { lyrics: false, lyricsSynced: false, ...looked })
        } else store.patch(song.id, { lyricsAt: now, lyricsFor: song.duration, syncTriedAt: now, lyricsV: LYRICS_V, srcV: SOURCES_V })
      }
      // No timed lyrics again (the second time in a row): the plain lines are spread over the song so the lyrics still
      // follow it roughly, and the person corrects them with the adjustment. They only ever fill in untimed words
      if (want.lyrics && lyrics !== undefined && !found.error) {
        if (lyrics?.synced) store.patch(song.id, { syncFails: 0 })
        else {
          const plain = lyrics?.plain ?? song.plain
          if (plain) {
            const fails = (entry?.syncFails ?? 0) + 1
            store.patch(song.id, { syncFails: fails })
            const estimate = fails >= 2 && song.duration > 0 ? estimateTimes(plain, song.duration) : []
            if (estimate.length) await store.applyLyrics(song.id, { synced: estimate, plain, duration: song.duration, estimated: true }, "estimated")
          }
        }
      }
      if (want.cover && found.release !== undefined) {
        let cover: string | null = null
        if (found.release?.coverUrl) {
          try {
            cover = await saveCover(song.id, found.release.coverUrl)
          } catch (e) {
            error = e instanceof Error ? e.message : String(e)
          }
        }
        // A cover that exists but failed to download is not "no cover": leave it unmarked so it is tried again
        if (cover || !found.release?.coverUrl) store.patch(song.id, { cover, album: found.release?.album ?? null, coverAt: now, srcV: SOURCES_V })
      }
      if (found.fix && !entry?.edited) store.patch(song.id, found.fix)
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    } finally {
      inflight.current.delete(song.id)
      setBusy((b) => (b === song.id ? null : b))
      setErrors((prev) => {
        const { [song.id]: _old, ...rest } = prev
        return error ? { ...rest, [song.id]: error } : rest
      })
    }
    return !error
  }

  /** The person's own title and artist, which the databases never replace; the lyrics and cover are searched again with them. */
  const editSong = (song: Song, names: { artist: string; title: string }) => {
    const artist = names.artist.trim() || song.artist
    const title = names.title.trim() || song.title
    store.patch(song.id, { artist, title, edited: true, cover: undefined, coverAt: undefined, ...(entriesRef.current[song.id]?.manualLyrics ? null : { lyricsAt: undefined, lyricsSynced: undefined }) })
    // The entry above is only visible to the next look-up once it has been applied
    setTimeout(() => run({ ...song, artist, title }), 0)
  }

  /**
   * Lyrics the person found on the internet and pasted. Text with [mm:ss.xx] times is saved as timed lyrics,
   * anything else as plain words.
   */
  const importLyrics = (song: Song, text: string) => {
    const { synced, plain } = splitLyrics(text)
    if (!synced && !plain) return false
    // The person's own lyrics win over everything; the timed ones they had are kept for «Restaurar la letra anterior»
    void store.applyLyrics(song.id, { synced, plain: plain || null, duration: song.duration || undefined }, "manual", { lyricsAt: Date.now(), lyricsFor: song.duration, syncTriedAt: Date.now(), lyricsV: LYRICS_V, offset: 0 })
    return true
  }

  /** Lyrics saved inside the MP3 (many downloads carry them) are read once, so they show with no search at all. */
  const importEmbeddedLyrics = async (songs: Song[]) => {
    // The browser version has no files of its own to read (the PC preview plays sample songs)
    if (Platform.OS === "web") return

    const found: Record<number, Partial<Entry>> = {}
    const now = Date.now()
    for (const song of songs) {
      const e = entriesRef.current[song.id]
      if (!song.uri || !TAGGED.test(song.file ?? "") || e?.embeddedLyricsAt || e?.lyrics || e?.manualLyrics) continue
      const text = await readEmbeddedLyrics(song.uri)
      const { synced, plain } = splitLyrics(text ?? "")
      // A few words in the tag are a note, not the lyrics
      if (text && (synced || plain.replace(/\s+/g, "").length >= 40)) {
        store.saveLyrics(song.id, { synced, plain: plain || null })
        // lyricsFor stays empty: once the song plays and its length is known, the internet is asked for timed lyrics too
        found[song.id] = { lyrics: true, lyricsAt: now, lyricsSynced: !!synced, embeddedLyricsAt: now, lyricsSource: "embedded" }
      } else found[song.id] = { embeddedLyricsAt: now }
    }
    if (Object.keys(found).length) store.patchMany(found)
  }

  const id = current?.id
  const lengthKnown = !!current && current.duration > 0
  const loadCurrent = useEffectEvent(() => current && store.loadLyrics(current.id))
  const runCurrent = useEffectEvent(() => current && run(current))
  useEffect(() => {
    if (store.hydrated) loadCurrent()
  }, [id, store.hydrated])
  // Starts once the song's length is known, so the lyrics found are the ones for this recording
  useEffect(() => {
    if (store.hydrated && store.enabled && lengthKnown) runCurrent()
  }, [id, lengthKnown, store.hydrated, store.enabled])

  const lyricsState = (song: Song | null): LyricsState => {
    if (!song) return "none"
    if (song.lyrics || song.plain) return "found"
    if (!store.enabled) return "off"
    if (busy === song.id) return "loading"
    if (errors[song.id]) return "error"
    return store.entries[song.id]?.lyricsAt ? "none" : "loading"
  }

  const enrichAll = async (songs: Song[]) => {
    if (bulk) return
    stopRequested.current = false
    setBulkError(null)
    const todo = songs.filter((s) => {
      const w = wanted(s, entriesRef.current[s.id])
      return w.lyrics || w.cover
    })
    setBulk({ done: 0, total: todo.length })
    let fails = 0
    let pauses = 0
    for (let i = 0; i < todo.length && !stopRequested.current; i++) {
      fails = (await run(todo[i])) ? 0 : fails + 1
      setBulk({ done: i + 1, total: todo.length })
      if (fails < MAX_FAILS_IN_A_ROW) continue
      // Servers that are busy or limit how fast they are asked recover in a minute: wait, then go on with the
      // songs that failed. Only a connection that stays down stops the run
      if (++pauses > MAX_PAUSES) {
        setBulkError("Se detuvo porque no hay conexión con los servidores. Vuelve a intentarlo cuando tengas internet.")
        break
      }
      fails = 0
      i -= MAX_FAILS_IN_A_ROW
      await sleep(PAUSE_MS)
    }
    setBulk(null)
  }

  /** Lyrics files saved beside songs are read once, so they show without playing the song first. */
  const importLyricsFiles = async (songs: Song[]) => {
    // The browser version has no files of its own to read (the PC preview plays sample songs)
    if (Platform.OS === "web") return

    for (const song of songs) {
      const uri = song.lyricsUri
      if (!uri) continue
      const entry = entriesRef.current[song.id]
      // SnapTube saves its own `_private.lrc` (plain words, or YouTube's automatic captions) beside many songs. It is not the
      // person's file: it only fills in a song that has nothing, and never blocks the search for timed lyrics
      if (isSnaptubeFile(uri)) {
        // An earlier build saved these as the person's own lyrics, which replaced the timed ones found online and stopped every search: undo that
        if (entry?.lyricsFile === uri && entry.manualLyrics && entry.lyricsSource !== "manual") {
          store.patch(song.id, { manualLyrics: false, lyricsSource: "snaptube", lyricsFor: undefined, syncTriedAt: undefined })
        }
        if (entry?.lyricsFile === uri || entry?.lyrics || entry?.manualLyrics) {
          if (entry?.lyricsFile !== uri) store.patch(song.id, { lyricsFile: uri })
          continue
        }
        const local = await readLyricsFile(uri)
        if (local) {
          store.saveLyrics(song.id, local)
          store.patch(song.id, { lyrics: true, lyricsAt: Date.now(), lyricsFor: song.duration, lyricsSynced: !!local.synced, lyricsV: LYRICS_V, lyricsSource: "snaptube", lyricsFile: uri })
        } else store.patch(song.id, { lyricsFile: uri })
        continue
      }
      if (entry?.lyricsFile === uri) continue
      // A file with another name was made for this very recording (by hand, or aligned to it on a PC with Whisper): it replaces lyrics found online
      const local = await readLyricsFile(uri)
      if (!local) continue
      await store.applyLyrics(song.id, local, "file", { lyricsAt: Date.now(), lyricsFor: song.duration, lyricsV: LYRICS_V, offset: 0, lyricsFile: uri })
    }
  }

  // Romanised reading of Japanese lyrics, shown under each line. On by itself: the person turns it off with the «Romaji» chip
  // and that choice is kept (only a saved "0" means off)
  const [romajiOn, setRomajiOnState] = useState(true)
  const [romajiBusy, setRomajiBusy] = useState<number | null>(null)
  const [romajiError, setRomajiError] = useState<string | null>(null)
  // Songs whose reading could not be fetched; they are not tried again until the person asks
  const [romajiFailed, setRomajiFailed] = useState<number[]>([])
  useEffect(() => {
    AsyncStorage.getItem(ROMAJI_KEY)
      .then((v) => v === "0" && setRomajiOnState(false))
      .catch(() => {})
  }, [])
  const setRomajiOn = (on: boolean) => {
    setRomajiOnState(on)
    setRomajiError(null)
    if (on) setRomajiFailed([])
    AsyncStorage.setItem(ROMAJI_KEY, on ? "1" : "0").catch(() => {})
  }
  const fillRomaji = async (song: Song) => {
    // Timed lyrics are read line by line; lyrics with no times (plain words) are read the same way, line by line of the text
    const plainLines = song.lyrics ? null : song.plain?.split(/\r?\n/)
    if (!song.lyrics && !plainLines) return
    setRomajiBusy(song.id)
    setRomajiError(null)
    try {
      if (song.lyrics) store.patchLyrics(song.id, { romaji: await romanise(song.lyrics) })
      else store.patchLyrics(song.id, { plainRomaji: await romanise(plainLines!.map((text, t) => ({ t, text }))) })
    } catch (e) {
      setRomajiFailed((f) => [...f, song.id])
      const message = e instanceof Error ? e.message : "No se pudo convertir la letra"
      // A refusal from Google's reading service is usually passing: say so instead of only the code
      setRomajiError(/respondió (409|429|503)/.test(message) ? `Google no quiso convertir la letra ahora (${message.replace(/\D/g, "")}). Prueba de nuevo en unos minutos` : message)
    } finally {
      setRomajiBusy((b) => (b === song.id ? null : b))
    }
  }
  const startRomaji = useEffectEvent(() => current && fillRomaji(current))
  const wantsRomaji =
    romajiOn &&
    store.enabled &&
    !!current &&
    !romajiFailed.includes(current.id) &&
    (current.lyrics ? !current.romaji && lyricsHaveJapanese(current.lyrics) : !!current.plain && !current.plainRomaji && lyricsHaveJapanese([{ t: 0, text: current.plain }]))
  // A moment's wait, so skipping through songs does not send a request for each one
  useEffect(() => {
    if (!wantsRomaji) return
    const timer = setTimeout(startRomaji, 400)
    return () => clearTimeout(timer)
  }, [wantsRomaji, id, current?.lyrics, current?.plain])

  // Lyrics that are only the romanised reading get their Japanese lines (see `japanese.ts`)
  const [japaneseBusy, setJapaneseBusy] = useState<number | null>(null)
  const [japaneseMessage, setJapaneseMessage] = useState<string | null>(null)
  const addJapanese = async (song: Song): Promise<string> => {
    const stored = await store.readStored(song.id)
    const lines = stored?.synced
    if (!stored || !lines?.length) return "Esta canción no tiene una letra con tiempos."
    if (!looksLikeRomaji(lines.map((l) => l.text))) {
      store.patch(song.id, { jaTriedAt: Date.now() })
      return "Esta letra no está solo en romaji."
    }
    // The Japanese parts of the file name, and the title the app shows (the person may have written it in English)
    const segments = japaneseSegments(song.file)
    setJapaneseBusy(song.id)
    try {
      // LRCLIB first (it answers from any network); NetEase lists Japanese songs by their Japanese title but did not answer
      // sensibly from the phone's mobile data, so it is only the second try
      let ja: Awaited<ReturnType<typeof findJapaneseText>> = await findJapanesePlain([...segments, song.title, ...(await Promise.all(segments.slice(0, 2).map(translateTitle))).filter(Boolean)], song.duration).catch(() => "offline" as const)
      if (!ja || ja === "offline") {
        const other = segments.length ? await findJapaneseText(segments, song.duration) : null
        if (other && other !== "offline") ja = other
        else if (ja === "offline" && other === "offline") ja = "offline"
        else ja = null
      }
      if (ja === "offline") return "No pude conectar con el servicio de letras. Prueba de nuevo en unos minutos."
      if (!ja) return "No encontré la letra en japonés de esta canción."
      store.patch(song.id, { jaTriedAt: Date.now() })
      // Same lines, or the same times; failing that, the Japanese is read out and each line goes where it sounds alike
      let merged = mergeJapanese(lines, ja.lines, song.duration, ja.duration)
      if (!merged) {
        const readings = await romanise(ja.lines).catch(() => null)
        if (readings) merged = alignJapanese(lines, ja.lines.map((l) => l.text), readings)
      }
      if (merged) {
        // The person's times and reading stay; the Japanese goes on top. Their previous lyrics are kept for «Restaurar»
        const synced = merged.synced
        const ok = await store.applyLyrics(song.id, { synced, plain: synced.map((l) => l.text).join("\n"), romaji: merged.romaji, duration: stored.duration }, "manual")
        return ok ? "Listo: la letra ahora está en japonés con su romaji." : "No se pudo guardar la letra."
      }
      // Not the same lines, but the same recording: the Japanese lyrics come with their own times and the reading is made here
      if (Math.abs(ja.duration - song.duration) <= 4) {
        const ok = await store.applyLyrics(song.id, { synced: ja.lines, plain: ja.lines.map((l) => l.text).join("\n"), duration: ja.duration }, "manual", { offset: 0 })
        return ok ? "Puse la letra en japonés con sus tiempos; el romaji se genera solo. La anterior se guardó para «Restaurar la letra anterior»." : "No se pudo guardar la letra."
      }
      return "Encontré la letra en japonés, pero no tiene las mismas líneas que la tuya y no pude juntarlas."
    } finally {
      setJapaneseBusy((b) => (b === song.id ? null : b))
    }
  }
  const runJapanese = async (song: Song) => setJapaneseMessage(await addJapanese(song).catch(() => "No se pudo buscar la letra en japonés."))
  // Songs the automatic search already tried in this session: it never repeats on its own (the button does)
  const triedByItself = useRef(new Set<number>())
  const startJapanese = useEffectEvent(() => {
    if (!current || triedByItself.current.has(current.id)) return
    triedByItself.current.add(current.id)
    void runJapanese(current)
  })
  const triedJapanese = store.entries[id ?? -1]?.jaTriedAt
  // Only worked out for a song not yet tried (a few dozen short regex tests)
  const romajiOnly = !triedJapanese && !!current?.lyrics?.length && looksLikeRomaji(current.lyrics.map((l) => l.text))
  // By itself, when the open song's lyrics have no Japanese in them (`addJapanese` checks they are romaji); a song where
  // nothing was found is tried once per session, and the person can ask from «Datos» at any time
  const wantsJapanese =
    store.enabled &&
    romajiOnly
  useEffect(() => {
    if (!wantsJapanese) return
    const timer = setTimeout(startJapanese, 1200)
    return () => clearTimeout(timer)
  }, [wantsJapanese, id])

  /**
   * Covers saved on the phone that are gone (the app's data was moved or cleaned) are forgotten, so they are found
   * again instead of showing a broken picture.
   */
  const forgetMissingFiles = () => {
    // The browser version has no files of its own to read (the PC preview plays sample songs)
    if (Platform.OS === "web") return

    const fix: Record<number, Partial<Entry>> = {}
    for (const [key, e] of Object.entries(entriesRef.current)) {
      const gone = (uri?: string | null) => typeof uri === "string" && uri.startsWith("file:") && !new File(uri).exists
      const f: Partial<Entry> = {}
      if (gone(e.cover)) Object.assign(f, { cover: undefined, coverAt: undefined })
      if (gone(e.thumb)) f.thumb = undefined
      if (gone(e.embedded)) Object.assign(f, { embedded: undefined, embeddedAt: undefined })
      if (Object.keys(f).length) fix[Number(key)] = f
    }
    if (Object.keys(fix).length) store.patchMany(fix)
  }

  /**
   * Covers saved by earlier versions as full-size JPEG or PNG are turned into smaller WebP files, a few at a time
   * so the phone stays quick. The saved addresses follow.
   */
  const compactSaved = async () => {
    const fields = ["cover", "thumb", "embedded"] as const
    for (const [key, e] of Object.entries(entriesRef.current)) {
      const f: Partial<Entry> = {}
      for (const field of fields) {
        const uri = e[field]
        if (typeof uri === "string" && uri.startsWith("file:") && !isCompact(uri)) {
          const next = await compactPicture(uri)
          if (next !== uri) f[field] = next
        }
      }
      if (Object.keys(f).length) store.patch(Number(key), f)
    }
  }

  /** Copies the picture saved inside each MP3 that has no cover yet, so it shows without asking the internet. */
  const importEmbedded = async (songs: Song[]) => {
    // The browser version has no files of its own to read (the PC preview plays sample songs)
    if (Platform.OS === "web") return

    const dir = new Directory(Paths.document, "covers")
    const found: Record<number, Partial<Entry>> = {}
    for (const song of songs) {
      const e = entriesRef.current[song.id]
      if (!song.uri || !TAGGED.test(song.file ?? "") || e?.embeddedAt || typeof e?.cover === "string" || typeof e?.thumb === "string") continue
      let embedded: string | null = null
      const picture = await readPicture(song.uri)
      if (picture) {
        try {
          dir.create({ intermediates: true, idempotent: true })
          // "-video" marks a wide picture, which is shown whole over a blurred copy (see Art)
          const file = new File(dir, `${song.id}-tag${picture.wide ? "-video" : ""}.${picture.ext}`)
          await file.write(picture.data)
          embedded = await compactPicture(file.uri)
        } catch {
          // Could not be saved: the song keeps its pixel art and the internet search goes on
        }
      }
      found[song.id] = { embedded, embeddedAt: Date.now() }
    }
    if (Object.keys(found).length) store.patchMany(found)
  }

  const [thumbs, setThumbs] = useState<{ done: number; total: number } | null>(null)
  // Set at once, unlike `thumbs`, so the folder being picked and the automatic run never overlap
  const thumbsRun = useRef<Promise<void> | null>(null)
  const [thumbsMessage, setThumbsMessage] = useState<string | null>(null)
  const [snaptube, setSnaptube] = useState<string | null>(null)
  // Whether the saved folder has been read yet, so the "connect" notice does not flash before it is known
  const [snaptubeKnown, setSnaptubeKnown] = useState(false)
  useEffect(() => {
    AsyncStorage.getItem(SNAPTUBE_KEY)
      .then((v) => v && setSnaptube(v))
      .catch(() => {})
      .finally(() => setSnaptubeKnown(true))
  }, [])

  /**
   * Gives each downloaded song the thumbnail of its video, taken from the downloader's own history.
   * `ask` opens the folder picker; without it the folder chosen before is used.
   */
  const importThumbnails = (songs: Song[], ask: boolean): Promise<void> => {
    // A second call while one is running waits for that one instead of starting another
    thumbsRun.current ??= importNow(songs, ask).finally(() => {
      thumbsRun.current = null
    })
    return thumbsRun.current
  }
  const importNow = async (songs: Song[], ask: boolean) => {
    setThumbsMessage(null)
    try {
      let folder = snaptube
      if (ask || !folder) {
        folder = await pickFolder(SNAPTUBE_HINT)
        if (!folder) return
        setSnaptube(folder)
        AsyncStorage.setItem(SNAPTUBE_KEY, folder).catch(() => {})
      }
      const list = await readThumbnails(folder)
      const todo = songs.filter((s) => s.file && list.has(s.file) && !entriesRef.current[s.id]?.thumb)
      setThumbs({ done: 0, total: todo.length })
      const found: Record<number, { thumb: string }> = {}
      let done = 0
      let next = 0
      // A few downloads at a time: quick, and kind to the connection
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          while (next < todo.length) {
            const song = todo[next++]
            try {
              found[song.id] = { thumb: await saveThumbnail(song.id, list.get(song.file!)!) }
            } catch {
              // that one stays with the pixel art
            }
            setThumbs({ done: ++done, total: todo.length })
          }
        }),
      )
      store.patchMany(found)
      const n = Object.keys(found).length
      setThumbsMessage(n ? `Listo: ${n} miniaturas de SnapTube guardadas.` : todo.length ? "No se pudo descargar ninguna miniatura. Revisa la conexión." : "No hay canciones nuevas con miniatura en SnapTube.")
    } catch (e) {
      setThumbsMessage(e instanceof Error ? e.message : "No se pudo leer SnapTube")
    } finally {
      setThumbs(null)
    }
  }

  /** Reads every saved lyric and says which can be trusted to follow its song (see `reviewLyrics`). */
  const auditLyrics = async (songs: Song[]): Promise<AuditReport> => {
    const rows: AuditRow[] = []
    const hidden: Record<number, Partial<Entry>> = {}
    for (const song of songs) {
      const entry = store.entries[song.id]
      const raw = entry?.lyrics ? await store.readStored(song.id) : null
      const stored = raw && tidyLyrics(raw)
      // YouTube's captions of an instrumental come out empty: the song has no lyrics, and may be looked up again later
      if (stored && !stored.synced?.length && !stored.plain) hidden[song.id] = { lyrics: false }
      const review = reviewLyrics(entry, stored, song.duration, entry?.lyricsSource)
      rows.push({ id: song.id, name: `${song.artist} - ${song.title}`, ...review })
    }
    if (Object.keys(hidden).length) store.patchMany(hidden)
    const count = (v: Review["verdict"]) => rows.filter((r) => r.verdict === v).length
    return { total: rows.length, ok: count("ok"), none: count("none"), plain: count("plain"), estimated: count("estimated"), suspect: rows.filter((r) => r.verdict === "suspect"), redo: rows.filter((r) => r.verdict === "suspect" || r.verdict === "plain" || r.verdict === "estimated").map((r) => r.id), at: Date.now() }
  }

  /** Makes the songs with doubtful lyrics be looked up again on the next run (the person's own lyrics are left alone). */
  const recheckLyrics = (ids: number[]) => {
    const parts: Record<number, Partial<Entry>> = {}
    for (const id of ids) if (!store.entries[id]?.manualLyrics) parts[id] = { lyricsFor: undefined, syncTriedAt: undefined, lyricsAt: undefined, srcV: undefined }
    store.patchMany(parts)
  }

  const entries = Object.values(store.entries)
  return {
    enabled: store.enabled,
    setEnabled: store.setEnabled,
    lyricsState,
    error: id !== undefined ? errors[id] : undefined,
    editSong,
    importLyrics,
    importEmbeddedLyrics,
    retry: () => current && run(current),
    /** Looks for timed lyrics again right now, for a song that only has plain words */
    retrySynced: () => current && run(current, true),
    searching: id !== undefined && busy === id,
    /** Lyrics that are only romaji get their Japanese lines: runs by itself for the open song, and the person can ask for it */
    japaneseBusy,
    japaneseMessage,
    addJapanese: runJapanese,
    romajiOn,
    setRomajiOn,
    romajiBusy,
    romajiError,
    retryRomaji: () => {
      setRomajiFailed([])
      setRomajiError(null)
      if (current) fillRomaji(current)
    },
    bulk,
    bulkError,
    enrichAll,
    importLyricsFiles,
    /** A copy of the timed lyrics this song had before they were replaced exists */
    hasPreviousLyrics: (id: number) => !!store.entries[id]?.hasPrev,
    restorePreviousLyrics: (id: number) => store.restorePrevious(id),
    auditLyrics,
    recheckLyrics,
    importEmbedded,
    forgetMissingFiles,
    compactSaved,
    importThumbnails,
    thumbs,
    thumbsMessage,
    snaptubeLinked: !!snaptube,
    snaptubeKnown,
    withThumb: entries.filter((e) => typeof e.thumb === "string").length,
    setLyricsOffset: (id: number, seconds: number) => store.patch(id, { offset: Math.round(seconds * 10) / 10 }),
    stopBulk: () => {
      stopRequested.current = true
    },
    // Any picture counts: official, saved inside the file, or the video thumbnail
    withCover: entries.filter((e) => [e.cover, e.embedded, e.thumb].some((c) => typeof c === "string")).length,
    withLyrics: entries.filter((e) => e.lyrics).length,
  }
}

export type SongInfo = ReturnType<typeof useSongInfo>
