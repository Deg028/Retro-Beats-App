import { File, FileMode } from "expo-file-system"
import { decode, FoundTag, findMoov, imageSize, isMp4, parseFlac, parseMp4Moov, parseOgg, Picture } from "./containers"
export { imageSize, type Picture } from "./containers"
import { describesVersion, UNKNOWN_ARTIST } from "./names"

export type Tags = { title: string; artist: string }

/**
 * Names that say nothing about the song: only digits and separators ("1_4945510745191220486"), or the
 * numbered names chat apps give to audio ("AUD-20240101-WA0001"). Their title lives inside the file.
 */
export const isOpaqueName = (title: string) => !/\p{L}/u.test(title) || /^(?:AUD|PTT|VID)[\s_-]*\d{6,8}[\s_-]*WA\d+$/i.test(title.trim())

// How much of the start of a file is read to find the tag; titles come before cover pictures
const HEAD = 128 * 1024

/** The text of an ID3 text frame: an encoding byte, then the text. */
const frameText = (data: Uint8Array) => (data.length > 1 ? decode(data.subarray(1), data[0]) : "")

const synchsafe = (b: Uint8Array, at: number) => ((b[at] & 0x7f) << 21) | ((b[at + 1] & 0x7f) << 14) | ((b[at + 2] & 0x7f) << 7) | (b[at + 3] & 0x7f)

/** The picture inside an APIC (2.3, 2.4) or PIC (2.2) frame: encoding, image type, a description, then the image. */
function framePicture(d: Uint8Array, version: number): Picture | null {
  const encoding = d[0]
  let at = 1
  if (version === 2) at += 3
  else {
    while (at < d.length && d[at] !== 0) at++
    at++
  }
  at++ // picture type
  // The description ends with one zero byte, or two in the UTF-16 encodings
  if (encoding === 1 || encoding === 2) {
    while (at + 1 < d.length && (d[at] !== 0 || d[at + 1] !== 0)) at += 2
    at += 2
  } else {
    while (at < d.length && d[at] !== 0) at++
    at++
  }
  const data = d.subarray(at)
  const size = imageSize(data)
  if (!size || data.length < 1000) return null
  return { data, ext: data[0] === 0x89 ? "png" : "jpg", wide: size.width > size.height * 1.2 }
}

/** The text of a USLT (2.3, 2.4) or ULT (2.2) frame: encoding, language, a description, then the lyrics. */
function frameLyrics(d: Uint8Array): string {
  if (d.length < 6) return ""
  const encoding = d[0]
  let at = 4
  if (encoding === 1 || encoding === 2) {
    while (at + 1 < d.length && (d[at] !== 0 || d[at + 1] !== 0)) at += 2
    at += 2
  } else {
    while (at < d.length && d[at] !== 0) at++
    at++
  }
  return decode(d.subarray(at), encoding)
}

/** Title, artist, front picture and unsynchronised lyrics from the ID3v2 tag at the start of an MP3 (versions 2.2, 2.3 and 2.4). Null when there is none. */
export function parseId3v2(b: Uint8Array): { title?: string; artist?: string; picture?: Picture; lyrics?: string } | null {
  if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return null
  const version = b[3]
  const end = Math.min(b.length, 10 + synchsafe(b, 6))
  const idLength = version === 2 ? 3 : 4
  const headLength = version === 2 ? 6 : 10
  const found: Record<string, string> = {}
  let picture: Picture | undefined
  let lyrics: string | undefined
  let at = 10
  // An extended header comes first in some tags (2.3 and 2.4)
  if (b[5] & 0x40 && version >= 3) at += version === 4 ? synchsafe(b, at) : 4 + ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3])
  while (at + headLength <= end) {
    const id = String.fromCharCode(...b.subarray(at, at + idLength))
    if (!/^[A-Z0-9]+$/.test(id)) break
    const size =
      version === 2 ? (b[at + 3] << 16) | (b[at + 4] << 8) | b[at + 5] : version === 4 ? synchsafe(b, at + 4) : ((b[at + 4] << 24) | (b[at + 5] << 16) | (b[at + 6] << 8) | b[at + 7]) >>> 0
    if (size <= 0 || at + headLength + size > b.length) break
    const data = b.subarray(at + headLength, at + headLength + size)
    if (id === "TIT2" || id === "TT2" || id === "TPE1" || id === "TP1" || id === "TPE2" || id === "TP2") found[id] = frameText(data)
    else if (!picture && (id === "APIC" || id === "PIC")) picture = framePicture(data, version) ?? undefined
    else if (!lyrics && (id === "USLT" || id === "ULT")) lyrics = frameLyrics(data)
    at += headLength + size
  }
  return { title: found.TIT2 ?? found.TT2, artist: found.TPE1 ?? found.TP1 ?? found.TPE2 ?? found.TP2, picture, lyrics }
}

/** The old ID3v1 block: the last 128 bytes of the file, fixed-width Latin-1 fields. */
export function parseId3v1(b: Uint8Array): { title?: string; artist?: string } | null {
  if (b.length < 128 || b[0] !== 0x54 || b[1] !== 0x41 || b[2] !== 0x47) return null
  return { title: decode(b.subarray(3, 33), 0), artist: decode(b.subarray(33, 63), 0) }
}

const clean = (s?: string) => (s && /\p{L}/u.test(s) ? s.replace(/\s+/g, " ").trim() : "")

/**
 * An artist as tagged by video sites: "Name - Topic" and "NameVEVO" are channels named after the artist, and
 * "Name Official" or "Name Music" the same. A tag that is not a name at all (a version description such as "Metal
 * Cover", an emoji line, a channel called "… Lyrics" or "… TV", something too long) gives no artist, so the
 * databases or the file name can find the real one.
 */
export function cleanArtist(s?: string) {
  const name = clean(s)
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/(?<=\p{L})VEVO$/u, "")
    .replace(/\s+(?:official|oficial|officiel|music|musica|música)$/i, "")
    .trim()
  if (/^<?unknown>?$|^(?:various artists?|varios artistas|artista desconocido|desconocido|none|null)$/i.test(name)) return ""
  if (/\b(?:lyrics?|letra|tv|channel|canal|records?\s+channel|nightcore|karaoke|uploader)$/i.test(name)) return ""
  if (/https?:|www\.|\.com\b/i.test(name) || describesVersion(name, true)) return ""
  return name
}

// The whole tag is read: frames can come in any order, and the artist is sometimes saved after a large cover.
// Tags larger than this are only read as far as HEAD
const MAX_TAG = 4 * 1024 * 1024

// An MP4 "moov" atom also holds the tables of the sound, a few megabytes for a long song
const MAX_MOOV = 12 * 1024 * 1024

async function readHead(uri: string, whole: boolean): Promise<FoundTag | null> {
  let handle: ReturnType<File["open"]> | null = null
  try {
    handle = new File(uri).open(FileMode.ReadOnly)
    let head = await handle.readBytes(HEAD)
    // Other formats keep their tags their own way (containers.ts)
    if (isMp4(head)) {
      const h = handle
      const moov = await findMoov(h.size ?? 0, async (at) => {
        h.offset = at
        return h.readBytes(16)
      })
      if (!moov || moov.length > MAX_MOOV) return null
      h.offset = moov.at + 8
      return parseMp4Moov(await h.readBytes(moov.length - 8))
    }
    const ogg = head[0] === 0x4f && head[1] === 0x67 && head[2] === 0x67 && head[3] === 0x53
    const flac = head[0] === 0x66 && head[1] === 0x4c && head[2] === 0x61 && head[3] === 0x43
    if (ogg || flac) {
      // A cover picture makes the comments long: read further when it is wanted
      if (whole && (handle.size ?? 0) > HEAD) {
        handle.offset = 0
        head = await handle.readBytes(Math.min(handle.size ?? MAX_TAG, MAX_TAG))
      }
      return ogg ? parseOgg(head) : parseFlac(head)
    }
    if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33 && head.length >= 10) {
      const size = 10 + synchsafe(head, 6)
      if (size > head.length && size <= MAX_TAG) {
        handle.offset = 0
        head = await handle.readBytes(size)
      }
    }
    let tag = parseId3v2(head)
    if (!whole && !clean(tag?.title) && handle.size && handle.size > 128) {
      handle.offset = handle.size - 128
      tag = parseId3v1(await handle.readBytes(128)) ?? tag
    }
    return tag
  } finally {
    try {
      handle?.close()
    } catch {
      // Already closed
    }
  }
}

/** Reads the title and artist saved inside an audio file, or null when it has no usable title. */
export async function readTags(uri: string): Promise<Tags | null> {
  try {
    const tag = await readHead(uri, false)
    const title = clean(tag?.title)
    if (!title) return null
    return { title, artist: cleanArtist(tag?.artist) || UNKNOWN_ARTIST }
  } catch {
    return null
  }
}

/** The cover picture saved inside an MP3, or null when it has none. */
export async function readPicture(uri: string): Promise<Picture | null> {
  try {
    return (await readHead(uri, true))?.picture ?? null
  } catch {
    return null
  }
}

/** The lyrics saved inside an MP3, or null when it has none. */
export async function readEmbeddedLyrics(uri: string): Promise<string | null> {
  try {
    const text = (await readHead(uri, true))?.lyrics
    return text ? text.replace(/\r\n?/g, "\n").trim() : null
  } catch {
    return null
  }
}
