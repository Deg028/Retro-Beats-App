// What other audio formats keep inside the file, read without any player: MP4 (.m4a, .mp4) keeps it in "atoms",
// Ogg (.opus, .ogg) and FLAC keep Vorbis comments ("TITLE=…") and a picture block. Pure functions over bytes; the
// file is opened in tags.ts. Same result as the ID3 reader, so the rest of the app does not care which it was.

/** Text of a tag: Latin-1 (0), UTF-16 with or without byte order mark (1, 2) or UTF-8 (3) */
export function decode(bytes: Uint8Array, encoding: number): string {
  let out = ""
  if (encoding === 1 || encoding === 2) {
    let i = 0
    let little = encoding === 1 ? true : false
    if (encoding === 1 && bytes.length >= 2) {
      if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        little = true
        i = 2
      } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
        little = false
        i = 2
      }
    }
    for (; i + 1 < bytes.length; i += 2) out += String.fromCharCode(little ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1])
  } else if (encoding === 3) {
    // UTF-8
    for (let i = 0; i < bytes.length; ) {
      const b = bytes[i++]
      if (b < 0x80) out += String.fromCharCode(b)
      else if (b >= 0xc0 && b < 0xe0 && i < bytes.length) out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i++] & 0x3f))
      else if (b >= 0xe0 && b < 0xf0 && i + 1 < bytes.length) out += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f))
      else if (b >= 0xf0 && i + 2 < bytes.length) {
        const cp = ((b & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f)
        out += String.fromCodePoint(cp)
      }
    }
  } else {
    for (const b of bytes) out += String.fromCharCode(b)
  }
  return out.replace(/\0+$/g, "").replace(/\0/g, " / ").trim()
}

export type Picture = { data: Uint8Array; ext: "jpg" | "png"; /** Wider than tall, like a video thumbnail */ wide: boolean }

/** Width and height of a JPEG or PNG from its header, or null when it is neither. */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b.length > 24)
    return { width: ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0, height: ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0 }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) {
      i++
      continue
    }
    const marker = b[i + 1]
    // Start-of-frame markers carry the size; C4, C8 and CC are other tables that share the range
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] }
    i += 2 + ((b[i + 2] << 8) | b[i + 3])
  }
  return null
}


export type FoundTag = { title?: string; artist?: string; picture?: Picture; lyrics?: string }

const utf8 = (b: Uint8Array) => decode(b, 3)

const u32 = (b: Uint8Array, at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0
const u32le = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0
const name4 = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3])

function picture(data: Uint8Array): Picture | undefined {
  const size = imageSize(data)
  if (!size || data.length < 1000) return undefined
  return { data, ext: data[0] === 0x89 ? "png" : "jpg", wide: size.width > size.height * 1.2 }
}

// ---- MP4 ----

/** Whether the bytes are the start of an MP4 file ("ftyp" right after the first size) */
export const isMp4 = (b: Uint8Array) => b.length >= 12 && name4(b, 4) === "ftyp"

/** The children of an atom's body, as [name, start, end] */
function atoms(b: Uint8Array, start: number, end: number): [string, number, number][] {
  const out: [string, number, number][] = []
  for (let at = start; at + 8 <= end; ) {
    let size = u32(b, at)
    let head = 8
    if (size === 1 && at + 16 <= end) {
      // 64-bit size: only the low half matters for anything this reader holds in memory
      size = u32(b, at + 12)
      head = 16
    } else if (size === 0) size = end - at
    if (size < head || at + size > end) break
    out.push([name4(b, at + 4), at + head, at + size])
    at += size
  }
  return out
}

/** Title, artist, cover and lyrics from the "moov" atom of an MP4 file (moov › udta › meta › ilst). */
export function parseMp4Moov(b: Uint8Array): FoundTag | null {
  const find = (start: number, end: number, name: string) => atoms(b, start, end).find((a) => a[0] === name)
  const udta = find(0, b.length, "udta")
  if (!udta) return null
  const meta = find(udta[1], udta[2], "meta")
  if (!meta) return null
  // "meta" is a full atom: four bytes of version and flags before its children
  const ilst = find(meta[1] + 4, meta[2], "ilst")
  if (!ilst) return null
  const found: FoundTag = {}
  for (const [name, start, end] of atoms(b, ilst[1], ilst[2])) {
    const data = atoms(b, start, end).find((a) => a[0] === "data")
    if (!data) continue
    // data: type (4 bytes) and locale (4 bytes), then the value
    const value = b.subarray(data[1] + 8, data[2])
    if (name === "©nam") found.title = utf8(value)
    else if (name === "©ART") found.artist = utf8(value)
    else if (name === "aART" && !found.artist) found.artist = utf8(value)
    else if (name === "©lyr") found.lyrics = utf8(value)
    else if (name === "covr" && !found.picture) found.picture = picture(value)
  }
  return found
}

/**
 * Where the "moov" atom is among the top-level atoms, read from their headers alone (moov is often at the end of
 * the file, after the sound). `header(at)` gives the 16 bytes at `at`.
 */
export async function findMoov(size: number, header: (at: number) => Promise<Uint8Array>): Promise<{ at: number; length: number } | null> {
  for (let at = 0, n = 0; at + 8 <= size && n < 64; n++) {
    const h = await header(at)
    let length = u32(h, 0)
    if (length === 1) length = u32(h, 12)
    else if (length === 0) length = size - at
    if (length < 8) return null
    if (name4(h, 4) === "moov") return { at, length }
    at += length
  }
  return null
}

// ---- Vorbis comments (Ogg and FLAC) ----

/** Decodes base64 (the picture inside an Ogg comment) */
function base64(s: string): Uint8Array {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
  const clean = s.replace(/[^A-Za-z0-9+/]/g, "")
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4))
  let o = 0
  for (let i = 0; i + 1 < clean.length; i += 4) {
    const n = (abc.indexOf(clean[i]) << 18) | (abc.indexOf(clean[i + 1]) << 12) | ((abc.indexOf(clean[i + 2]) & 63) << 6) | (abc.indexOf(clean[i + 3]) & 63)
    out[o++] = (n >> 16) & 255
    if (i + 2 < clean.length) out[o++] = (n >> 8) & 255
    if (i + 3 < clean.length) out[o++] = n & 255
  }
  return out.subarray(0, o)
}

/** The image of a FLAC picture block (also what Ogg keeps, in base64, as METADATA_BLOCK_PICTURE) */
function flacPicture(b: Uint8Array): Picture | undefined {
  let at = 4
  const mime = u32(b, at)
  at += 4 + mime
  const desc = u32(b, at)
  at += 4 + desc + 16
  const length = u32(b, at)
  at += 4
  return picture(b.subarray(at, at + length))
}

/** The fields of a Vorbis comment block: vendor, then "KEY=value" pairs, all lengths little-endian */
export function parseVorbisComment(b: Uint8Array): FoundTag {
  const found: FoundTag = {}
  let at = 4 + u32le(b, 0)
  const count = u32le(b, at)
  at += 4
  for (let i = 0; i < count && at + 4 <= b.length; i++) {
    const length = u32le(b, at)
    at += 4
    const entry = b.subarray(at, at + length)
    at += length
    const eq = entry.indexOf(0x3d)
    if (eq < 0) continue
    const key = utf8(entry.subarray(0, eq)).toUpperCase()
    const value = entry.subarray(eq + 1)
    if (key === "TITLE" && !found.title) found.title = utf8(value)
    else if (key === "ARTIST" && !found.artist) found.artist = utf8(value)
    else if (key === "ALBUMARTIST" && !found.artist) found.artist = utf8(value)
    else if ((key === "LYRICS" || key === "UNSYNCEDLYRICS") && !found.lyrics) found.lyrics = utf8(value)
    else if (key === "METADATA_BLOCK_PICTURE" && !found.picture) found.picture = flacPicture(base64(utf8(value)))
  }
  return found
}

/** Tags of a FLAC file: its metadata blocks come right after "fLaC" */
export function parseFlac(b: Uint8Array): FoundTag | null {
  if (b.length < 8 || name4(b, 0) !== "fLaC") return null
  let found: FoundTag = {}
  for (let at = 4; at + 4 <= b.length; ) {
    const last = b[at] & 0x80
    const type = b[at] & 0x7f
    const length = (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]
    const body = b.subarray(at + 4, at + 4 + length)
    if (type === 4) found = { ...parseVorbisComment(body), picture: found.picture }
    else if (type === 6 && !found.picture) found.picture = flacPicture(body)
    if (last) break
    at += 4 + length
  }
  return found
}

/** Tags of an Ogg file (Opus or Vorbis): the second packet is the comment header, which may run over several pages */
export function parseOgg(b: Uint8Array): FoundTag | null {
  if (b.length < 27 || name4(b, 0) !== "OggS") return null
  const packets: Uint8Array[] = []
  let current: number[] = []
  for (let at = 0; at + 27 <= b.length && packets.length < 2; ) {
    if (name4(b, at) !== "OggS") break
    const segments = b[at + 26]
    const table = b.subarray(at + 27, at + 27 + segments)
    let data = at + 27 + segments
    for (const lace of table) {
      for (let i = 0; i < lace && data + i < b.length; i++) current.push(b[data + i])
      data += lace
      // A lace under 255 ends the packet
      if (lace < 255) {
        packets.push(Uint8Array.from(current))
        current = []
        if (packets.length === 2) break
      }
    }
    at = data
  }
  const comments = packets[1]
  if (!comments) return null
  if (comments.length > 8 && utf8(comments.subarray(0, 8)) === "OpusTags") return parseVorbisComment(comments.subarray(8))
  if (comments.length > 7 && comments[0] === 3 && utf8(comments.subarray(1, 7)) === "vorbis") return parseVorbisComment(comments.subarray(7))
  return null
}
