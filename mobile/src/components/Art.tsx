import { createContext, useContext, useState } from "react"
import { Image } from "expo-image"
import { View } from "react-native"
import { SongMeta } from "../online/store"
import Svg, { Path } from "react-native-svg"

// How long a cover takes to fade in once loaded
const FADE = 140

/** What was found online for each song; covers are read from here so any list can show them. */
const ArtContext = createContext<Record<number, SongMeta>>({})
export const ArtProvider = ArtContext.Provider

/**
 * A song's picture: the album cover found for it, or a plain tile with a music note while there is none
 * (or while the saved file can't be shown). No generated art: a made-up picture would look like a real cover.
 */
export function Art({ seed, size, palette, bg, blur }: { seed: number; size: number; palette?: readonly string[]; bg?: string; blur?: number }) {
  const uri = useContext(ArtContext)[seed]?.cover
  const [failed, setFailed] = useState<string | null>(null)
  // Pictures on the phone are read from memory once decoded; addresses on the internet (the web version) are kept
  // on disk too. A picture is only loaded while its row is on screen (the lists draw only those rows), and it fades
  // in over the tile's colour, which stands in for it while it loads
  const cache = uri?.startsWith("file:") ? "memory" : "memory-disk"
  if (uri && failed !== uri && /-video\.(jpg|png|webp)$/.test(uri)) {
    // A video thumbnail is widescreen: shown whole over a blurred copy of itself, so the square has no empty bars and no cropped words
    return (
      <View style={{ width: size, height: size, overflow: "hidden", backgroundColor: bg }} accessibilityLabel="Miniatura del video">
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" blurRadius={blur ?? 18} cachePolicy={cache} recyclingKey={uri} onError={() => setFailed(uri)} />
        {!blur && <Image source={{ uri }} style={{ position: "absolute", width: size, height: size }} contentFit="contain" cachePolicy={cache} recyclingKey={uri} transition={FADE} />}
      </View>
    )
  }
  if (uri && failed !== uri) {
    return (
      <View style={{ width: size, height: size, backgroundColor: bg }}>
        <Image
          source={{ uri }}
          accessibilityLabel="Carátula del álbum"
          style={{ width: size, height: size }}
          contentFit="cover"
          blurRadius={blur}
          cachePolicy={cache}
          recyclingKey={uri}
          transition={FADE}
          onError={() => setFailed(uri)}
        />
      </View>
    )
  }
  const note = palette?.[1] ?? palette?.[0] ?? "#8a8a8a"
  return (
    <View style={{ width: size, height: size, backgroundColor: bg ?? "#1b1b1b", alignItems: "center", justifyContent: "center" }} accessibilityLabel="Sin carátula">
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" opacity={0.55}>
        <Path fill={note} d="M9 3v10.55A4 4 0 1 0 11 17V7h6V3z" />
      </Svg>
    </View>
  )
}
