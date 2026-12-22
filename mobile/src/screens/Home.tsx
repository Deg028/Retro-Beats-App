import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Keyboard, StyleSheet, TextInput, View } from "react-native"
import { lengthSuffix, Song } from "../data"
import { isJapanese, JAPANESE } from "../alphabet"
import AlphabetList from "../components/AlphabetList"
import { Equalizer } from "../components/Pixel"
import ReorderList, { justReordered } from "../components/ReorderList"
import { Button, Cover, Icon, IconButton, IconName, Press, SkeletonRows, Surface, T, textStyle } from "../components/ui"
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

/** One song of the list. Only the rows whose song or state changed are drawn again, so a long library stays smooth. */
const SongRow = memo(function SongRow({ item, index, ranked, active, playing, lifted, onPlay, onFav }: RowProps) {
  const theme = useTheme()
  const japanese = isJapanese(item)
  return (
    <Surface tone={active || lifted ? "surface2" : "surface"} style={styles.item}>
      <Press style={styles.itemMain} radius={theme.radius.sm} scaleTo={0.97} accessibilityLabel={`Reproducir ${item.title}`} onPress={() => onPlay(item.id)}>
        {ranked && (
          <T variant="number" color={theme.c.highlight} style={{ width: 18 }}>
            {index + 1}
          </T>
        )}
        <Cover seed={item.id} size={44} behind={active || lifted ? theme.c.surface2 : theme.c.surface} />
        <View style={{ flex: 1 }}>
          <T variant="title" numberOfLines={1} style={{ fontSize: Math.min(theme.type.title.size, 16) }}>
            {japanese ? <T variant="label" color={theme.c.accent} accessibilityLabel="Canción en japonés">{JAPANESE} </T> : null}
            {item.title}
          </T>
          <T variant="caption" numberOfLines={1} color={theme.c.warm}>
            {item.artist}
            {ranked ? ` · ${item.plays} reproducciones` : lengthSuffix(item.duration)}
          </T>
        </View>
        {active && <Equalizer playing={playing} bars={3} height={16} color={theme.c.accent} />}
      </Press>
      <IconButton
        icon={item.fav ? "heartOn" : "heart"}
        onPress={() => onFav(item.id)}
        label={`Favorita ${item.title}`}
        color={item.fav ? theme.c.accent : theme.c.textMuted}
        boxed={false}
      />
    </Surface>
  )
})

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
  // In an order of the person's own, «Agregadas» plays in that order
  const queue = section === "added" && !found && songOrder.custom ? added : null
  const latest = useRef({ player, onOpenPlayer, queue })
  useEffect(() => {
    latest.current = { player, onOpenPlayer, queue }
  })
  const onPlay = useCallback((id: number) => {
    // The end of a hold-and-drag is not a tap
    if (justReordered()) return
    Keyboard.dismiss()
    const { player, queue } = latest.current
    if (queue) player.playList(queue.map((s) => s.id), "Agregadas", { startId: id })
    else player.playLibrary(id)
    latest.current.onOpenPlayer()
  }, [])
  const onFav = useCallback((id: number) => latest.current.player.toggleFav(id), [])

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Press
          onPress={onOpenMenu}
          accessibilityRole="button"
          accessibilityLabel={`Sección: ${current.label}. Abrir menú`}
          radius={theme.radius.md}
          style={[
            styles.trigger,
            { borderRadius: theme.radius.md, borderWidth: theme.border, borderColor: theme.c.border, backgroundColor: theme.c.surface },
          ]}
        >
          <Icon name="menu" size={22} color={theme.c.accent} />
          <View>
            <T variant="label" color={theme.c.textMuted} style={{ fontSize: Math.min(theme.type.label.size, 10) }}>
              Inicio
            </T>
            <T variant="title" style={{ fontSize: Math.min(theme.type.title.size, 17) }}>
              {current.label}
            </T>
          </View>
        </Press>
        <View style={styles.topRight}>
          <IconButton icon={searching ? "close" : "search"} onPress={() => (searching ? closeSearch() : setSearching(true))} label={searching ? "Cerrar la búsqueda" : "Buscar canción"} color={theme.c.accent} />
          {!searching && <Equalizer playing={playing} bars={7} height={28} color={theme.c.accent} />}
        </View>
      </View>
      {searching && (
        <View
          style={[
            styles.search,
            { borderRadius: theme.radius.md, borderWidth: theme.border, borderColor: theme.c.accent, backgroundColor: theme.c.surface },
          ]}
        >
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
      )}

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
        header={
          <View style={{ gap: 12, marginBottom: 16 }}>
            {found && (
              <T variant="caption" color={theme.c.textMuted}>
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
          {!found && (
          <Surface style={styles.stats}>
            {/* The figure is what matters, the word under it only says what it counts; neither ever breaks a word in two */}
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="title" numberOfLines={1}>
                {library.length}
              </T>
              <T variant="caption" color={theme.c.textMuted} numberOfLines={1}>
                canciones
              </T>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="title" numberOfLines={1}>
                {lists.fav.length}
              </T>
              <T variant="caption" color={theme.c.textMuted} numberOfLines={1}>
                favoritas
              </T>
            </View>
            <Button
              label="Mix"
              icon="shuffle"
              disabled={!library.length}
              onPress={() => {
                player.playMix()
                onOpenPlayer()
              }}
            />
          </Surface>
          )}
          </View>
        }
        ListEmptyComponent={
          // While the saved list is read or the first scan runs, placeholder rows keep the screen's shape
          !found && lib.loading ? (
            <SkeletonRows />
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
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, marginBottom: 8, paddingLeft: 12, paddingRight: 4, minHeight: 46 },
  input: { flex: 1, paddingVertical: 8 },
  trigger: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, paddingLeft: 12, paddingRight: 10 },
  content: { paddingBottom: 24 },
  stats: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  banner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  item: { flexDirection: "row", alignItems: "center", paddingLeft: 10, paddingRight: 4, paddingVertical: 8 },
  itemMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
})
