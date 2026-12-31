import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Keyboard, StyleSheet, TextInput, View } from "react-native"
import { fmt, Song } from "../data"
import { isJapanese, JAPANESE } from "../alphabet"
import AlphabetList from "../components/AlphabetList"
import { Equalizer } from "../components/Pixel"
import ReorderList, { justReordered } from "../components/ReorderList"
import { SleeveHeader } from "../components/Sleeve"
import { Button, cappedSize, Cover, Icon, IconButton, IconName, Press, SkeletonRows, Surface, T, textStyle } from "../components/ui"
import { findIn, useDebounced, useSearchIndex } from "../search"
import { useSongOrder } from "../songOrder"
import { useTheme } from "../themes/ThemeContext"
import { DeviceLibrary } from "../library/useDeviceLibrary"
import { PlayerApi } from "../usePlayer"

export const SECTIONS: { key: Section; label: string; icon: IconName }[] = [
  { key: "added", label: "Agregadas", icon: "library" },
  { key: "fav", label: "Favoritas", icon: "heart" },
  { key: "top", label: "Top", icon: "top" },
  { key: "recent", label: "Recientes", icon: "recent" },
  { key: "abc", label: "A–Z", icon: "library" },
]

export type Section = "added" | "fav" | "top" | "recent" | "abc"

const EMPTY: Record<Section, string> = {
  added: "Sin canciones",
  fav: "Toca el corazón para guardar favoritas",
  top: "Aún no hay datos",
  recent: "Nada escuchado todavía",
  abc: "Sin canciones",
}

/** Songs in each Home section; also gives the counts shown in the side menu. */
export function sectionLists(library: Song[]): Record<Section, Song[]> {
  return {
    added: [...library].sort((a, b) => b.addedAt - a.addedAt),
    fav: library.filter((s) => s.fav),
    top: [...library].sort((a, b) => b.plays - a.plays).slice(0, 6),
    recent: library.filter((s) => s.lastPlayed > 0).sort((a, b) => b.lastPlayed - a.lastPlayed),
    // The A-Z list sorts and splits by letter itself
    abc: library,
  }
}

type RowProps = { item: Song; index: number; ranked: boolean; active: boolean; playing: boolean; lifted?: boolean; onPlay: (id: number) => void; onFav: (id: number) => void }

/** A duration as the time of a track on a sleeve; nothing when it is not known yet. */
const trackTime = (seconds: number) => (seconds > 0 ? fmt(seconds) : "")

/**
 * One song of the list, set like a track on a compilation's sleeve: its number, cover, title, artist in small
 * capitals and time, always in the same columns, with a hairline under it instead of a card. Only the rows whose
 * song or state changed are drawn again, so a long library stays smooth.
 */
const SongRow = memo(function SongRow({ item, index, ranked, active, playing, lifted, onPlay, onFav }: RowProps) {
  const theme = useTheme()
  const japanese = isJapanese(item)
  const number = String(index + 1).padStart(2, "0")
  return (
    <View style={[styles.item, { borderBottomColor: theme.c.border, backgroundColor: lifted ? theme.c.surface2 : "transparent" }]}>
      <Press style={styles.itemMain} radius={theme.radius.sm} scaleTo={0.98} accessibilityLabel={`Reproducir ${item.title}`} onPress={() => onPlay(item.id)}>
        <View style={styles.number}>
          {active ? (
            <Equalizer playing={playing} bars={3} height={16} color={theme.c.accent} />
          ) : (
            <T variant="number" color={theme.c.textMuted} maxFontSizeMultiplier={1.2} style={{ fontSize: cappedSize(theme, "number", 18), fontVariant: ["tabular-nums"] }}>
              {number}
            </T>
          )}
        </View>
        <Cover seed={item.id} size={44} behind={lifted ? theme.c.surface2 : theme.c.bg} />
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="title" numberOfLines={1} color={active ? theme.c.accent : theme.c.text} style={{ fontSize: Math.min(theme.type.title.size, 16) }}>
            {japanese ? <T variant="label" color={theme.c.accent} accessibilityLabel="Canción en japonés">{JAPANESE} </T> : null}
            {item.title}
          </T>
          <T variant="caption" numberOfLines={1} color={theme.c.textMuted} style={styles.artist}>
            {item.artist}
            {ranked ? ` · ${item.plays} reproducciones` : ""}
          </T>
        </View>
        {!ranked && (
          <T variant="caption" color={theme.c.textMuted} style={styles.time}>
            {trackTime(item.duration)}
          </T>
        )}
      </Press>
      <IconButton
        icon={item.fav ? "heartOn" : "heart"}
        onPress={() => onFav(item.id)}
        label={`Favorita ${item.title}`}
        color={item.fav ? theme.c.accent : theme.c.textMuted}
        boxed={false}
      />
    </View>
  )
})

/** Hours and minutes of a list, as printed under a compilation's title. */
function totalTime(songs: Song[]) {
  const minutes = Math.round(songs.reduce((sum, s) => sum + (s.duration > 0 ? s.duration : 0), 0) / 60)
  if (minutes < 1) return ""
  const h = Math.floor(minutes / 60)
  return h ? `${h} h ${minutes % 60} min` : `${minutes} min`
}

export default function Home({
  player,
  lib,
  section,
  onOpenPlayer,
  onOpenMenu,
  onOpenScan,
}: {
  player: PlayerApi
  lib: DeviceLibrary
  section: Section
  onOpenPlayer: () => void
  /** Opens the side menu, where the section is chosen */
  onOpenMenu: () => void
  onOpenScan: () => void
}) {
  const theme = useTheme()
  const { library, currentId, playing } = player
  const lists = useMemo(() => sectionLists(library), [library])
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState("")
  // The box answers each key at once; the list below is filtered when the typing pauses
  const asked = useDebounced(query)
  // A search looks through the whole library, whichever section is open, in an index made once per library
  const index = useSearchIndex(lists.added)
  const found = useMemo(() => findIn(index, asked), [index, asked])
  // «Agregadas» keeps the order the person dragged the songs into
  const songOrder = useSongOrder()
  const added = useMemo(() => songOrder.arrange(lists.added), [songOrder, lists.added])
  const list = found ?? (section === "added" ? added : lists[section])
  const reorderable = section === "added" && !found
  const alpha = section === "abc"
  const closeSearch = () => {
    setSearching(false)
    setQuery("")
    Keyboard.dismiss()
  }
  const current = SECTIONS.find((s) => s.key === section)!

  // The rows get the same two functions every time, so changing the song only redraws the rows that changed
  // The queue is the list as it is shown, so the big track number in the player is the number of the row that was
  // touched (A-Z sorts by itself and a search plays from the whole library)
  const queue = !found && !alpha ? list : null
  const latest = useRef({ player, onOpenPlayer, queue, label: current.label })
  useEffect(() => {
    latest.current = { player, onOpenPlayer, queue, label: current.label }
  })
  const onPlay = useCallback((id: number) => {
    // The end of a hold-and-drag is not a tap
    if (justReordered()) return
    Keyboard.dismiss()
    const { player, queue } = latest.current
    // Keeps the person's shuffle as it was (a list played from here used to switch it off)
    if (queue) player.playList(queue.map((s) => s.id), latest.current.label, { startId: id, shuffle: player.shuffle })
    else player.playLibrary(id)
    latest.current.onOpenPlayer()
  }, [])
  const onFav = useCallback((id: number) => latest.current.player.toggleFav(id), [])

  const searchBox = (
    <View style={[styles.search, { borderRadius: theme.radius.md, backgroundColor: theme.c.bg }]}>
      <Icon name="search" size={20} color={theme.c.textMuted} />
      <TextInput
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder="Título o artista"
        placeholderTextColor={theme.c.textMuted}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Buscar canción por título o artista"
        style={[textStyle(theme, "body"), styles.input, { color: theme.c.text, textTransform: "none" }]}
      />
      {!!query && <IconButton icon="close" onPress={() => setQuery("")} label="Borrar lo escrito" color={theme.c.textMuted} size={20} boxed={false} />}
    </View>
  )
  const shown = found ?? lists[section]
  const time = totalTime(shown)
  const line =
    section === "added" ? [`${lists.fav.length} favoritas`, time].filter(Boolean).join(" · ")
    : section === "top" ? "Las más escuchadas"
    : section === "recent" ? ["Escuchadas hace poco", time].filter(Boolean).join(" · ")
    : [time].filter(Boolean).join(" · ") || "Canciones"
  const sleeve = (
    <SleeveHeader
      title={found ? "Buscar" : current.label}
      count={shown.length}
      line={found ? (found.length === 1 ? "1 resultado" : `${found.length} resultados`) : line}
      playing={playing}
      searching={searching}
      onMenu={onOpenMenu}
      onSearch={() => (searching ? closeSearch() : setSearching(true))}
      onMix={() => {
        player.playMix()
        onOpenPlayer()
      }}
      mixDisabled={!library.length}
      search={searchBox}
    />
  )

  return (
    <View style={{ flex: 1 }}>
      {(alpha || searching) && sleeve}
      {alpha ? (
        <AlphabetList
          songs={list}
          keyboardShouldPersistTaps="handled"
          renderSong={(item) => <SongRow item={item} index={0} ranked={false} active={item.id === currentId} playing={item.id === currentId && playing} onPlay={onPlay} onFav={onFav} />}
          empty={
            <T variant="caption" color={theme.c.textMuted} style={{ textAlign: "center", marginTop: 24 }}>
              {found ? `Nada coincide con «${asked.trim()}»` : EMPTY[section]}
            </T>
          }
        />
      ) : (
      <ReorderList
        data={list}
        keyExtractor={(s) => String(s.id)}
        reorderable={reorderable}
        onMove={(from, to) => songOrder.move(list, from, to)}
        contentContainerStyle={styles.content}
        pad={0}
        gap={0}
        header={
          <View>
            {!searching && sleeve}
            {found && (
              <T variant="caption" color={theme.c.textMuted} style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                {found.length === 1 ? "1 resultado" : `${found.length} resultados`}
              </T>
            )}
            {lib.tracks.length === 0 && !lib.loading && (
              <Surface tone="surface2" style={styles.banner}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="title">Tu música del teléfono</T>
                  <T variant="caption" color={theme.c.textMuted}>
                    {lib.phase === "scanning" ? "Buscando archivos…" : "Busca los archivos de audio y escúchalos aquí."}
                  </T>
                </View>
                <Button label="Buscar" icon="player" onPress={onOpenScan} />
              </Surface>
            )}
          </View>
        }
        ListEmptyComponent={
          // While the saved list is read or the first scan runs, placeholder rows keep the screen's shape
          !found && lib.loading ? (
            <View style={{ paddingHorizontal: 16 }}>
              <SkeletonRows />
            </View>
          ) : (
            <T variant="caption" color={theme.c.textMuted} style={{ textAlign: "center", marginTop: 24 }}>
              {found ? `Nada coincide con «${asked.trim()}»` : EMPTY[section]}
            </T>
          )
        }
        renderRow={(item, index, lifted) => (
          <SongRow item={item} index={index} ranked={section === "top"} active={item.id === currentId} playing={item.id === currentId && playing} lifted={lifted} onPlay={onPlay} onFav={onFav} />
        )}
        initialNumToRender={12}
        windowSize={9}
        maxToRenderPerBatch={10}
        removeClippedSubviews
      />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 12, paddingRight: 4, minHeight: 48 },
  input: { flex: 1, paddingVertical: 8 },
  content: { paddingBottom: 24 },
  banner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, marginHorizontal: 16, marginBottom: 8 },
  item: { flexDirection: "row", alignItems: "center", minHeight: 64, marginHorizontal: 16, paddingRight: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  itemMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 63 },
  number: { width: 30, alignItems: "flex-start", justifyContent: "center" },
  artist: { fontSize: 11, lineHeight: 15, letterSpacing: 0.8, textTransform: "uppercase" },
  time: { minWidth: 36, textAlign: "right", fontVariant: ["tabular-nums"] },
})
