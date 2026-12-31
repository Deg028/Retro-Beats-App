import { useState } from "react"
import { FlatList, StyleSheet, Text, View, ScrollView } from "react-native"
import { fitDisplay, SleeveCut } from "../components/Sleeve"
import { tick } from "../haptics"
import { cappedSize, Chip, Icon, Press, T, textStyle } from "../components/ui"
import { useThemeControl } from "../themes/ThemeContext"
import { CATEGORY_LABEL, Theme, ThemeCategory, THEMES } from "../themes/themes"

const FILTERS: { key: ThemeCategory | "all"; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "retro", label: "Retro" },
  { key: "moderno", label: "Moderno" },
  { key: "combinado", label: "Combinado" },
]

/** Theme picker: each card is drawn with its own theme's colors, fonts and shapes. */
export default function Themes() {
  const { theme, themeId, setThemeId } = useThemeControl()
  const [filter, setFilter] = useState<ThemeCategory | "all">("all")
  const list = THEMES.filter((t) => filter === "all" || t.category === filter)
  const current = THEMES.find((t) => t.id === themeId) ?? THEMES[0]

  return (
    <FlatList
      data={list}
      numColumns={2}
      keyExtractor={(t) => t.id}
      contentContainerStyle={styles.content}
      columnWrapperStyle={{ gap: 12 }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={
        <View style={{ gap: 14, marginBottom: 16 }}>
          <T variant="display">Temas</T>
          <T variant="caption" color={theme.c.textMuted}>
            {`Cada tema es un volumen: cambia colores, letras, formas y el icono de la app. Ahora: ${current.name}. ${current.tagline}`}
          </T>
          {/* One row that slides, so the filters never take two lines */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {FILTERS.map((f) => (
              <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />
            ))}
          </ScrollView>
        </View>
      }
      renderItem={({ item }) => <ThemeCard t={item} selected={item.id === themeId} onPress={() => {
            tick()
            setThemeId(item.id)
          }} />}
    />
  )
}

function ThemeCard({ t, selected, onPress }: { t: Theme; selected: boolean; onPress: () => void }) {
  const { theme } = useThemeControl()
  // Each theme is a volume of the compilation, numbered in the order of the list
  const volume = String(THEMES.indexOf(t) + 1).padStart(2, "0")
  return (
    <Press
      onPress={onPress}
      radius={18}
      scaleTo={0.96}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`Tema ${t.name}, ${CATEGORY_LABEL[t.category]}`}
      // No outline, like the themes themselves; the chosen one is ringed in the accent so it is clear which it is
      style={[styles.card, { borderColor: theme.c.accent, borderWidth: selected ? 3 : 0, backgroundColor: t.c.bg }]}
    >
      {/* A small Inicio of that theme: its sleeve with the volume number and name, and the first tracks */}
      <View style={[styles.sleeve, { backgroundColor: t.c.field }]}>
        {t.c.field2 && <SleeveCut color={t.c.field2} />}
        <Text style={[textStyle(t, "display"), styles.volume, { color: t.c.onField, fontSize: fitDisplay(t, volume, 70, 54), lineHeight: fitDisplay(t, volume, 70, 54) }]}>{volume}</Text>
        <Text numberOfLines={1} style={[textStyle(t, "display"), { color: t.c.onField, fontSize: fitDisplay(t, t.name, 120, 22), lineHeight: fitDisplay(t, t.name, 120, 22) * 1.2 }]}>
          {t.name}
        </Text>
      </View>
      <View style={styles.tracks}>
        {[0.8, 0.62, 0.7].map((w, i) => (
          <View key={i} style={[styles.track, { borderBottomColor: t.c.border }]}>
            <Text style={[textStyle(t, "number"), { fontSize: Math.min(t.type.number.size, 14), lineHeight: 16, color: i === 0 ? t.c.accent : t.c.textMuted, width: 20 }]}>{`0${i + 1}`}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ width: `${w * 100}%`, height: 5, backgroundColor: i === 0 ? t.c.accent : t.c.text, borderRadius: t.radius.sm ? 3 : 0 }} />
              <View style={{ width: `${w * 60}%`, height: 4, backgroundColor: t.c.textMuted, opacity: 0.6, borderRadius: t.radius.sm ? 2 : 0 }} />
            </View>
          </View>
        ))}
      </View>
      <View style={[styles.meta, { backgroundColor: theme.c.surface }]}>
        <T variant="label" color={theme.c.textMuted} style={{ flex: 1, fontSize: cappedSize(theme, "label", 11) }}>
          {CATEGORY_LABEL[t.category]}
        </T>
        {selected && <Icon name="check" size={18} color={theme.c.accent} />}
      </View>
    </Press>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 24 },
  filters: { flexDirection: "row", gap: 8, paddingRight: 8 },
  card: { flex: 1, borderRadius: 18, overflow: "hidden" },
  sleeve: { height: 104, justifyContent: "flex-end", padding: 10, overflow: "hidden" },
  volume: { position: "absolute", right: 8, top: 6, letterSpacing: -1, textTransform: "none" },
  tracks: { paddingHorizontal: 10, paddingVertical: 6 },
  track: { flexDirection: "row", alignItems: "center", gap: 8, height: 26, borderBottomWidth: StyleSheet.hairlineWidth },
  meta: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, minHeight: 40 },
})
