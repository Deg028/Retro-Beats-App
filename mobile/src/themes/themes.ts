import { Tone } from "../color"

export type ThemeCategory = "retro" | "moderno" | "combinado"
export type TextRole = "display" | "title" | "body" | "label" | "caption" | "number"

type TextSpec = {
  /** Custom font file; undefined uses the system font (Roboto on Android) with `weight` */
  family?: string
  size: number
  line: number
  weight?: "400" | "500" | "600" | "700" | "800"
  spacing?: number
  upper?: boolean
}

export type ThemeColors = {
  bg: string
  surface: string
  surface2: string
  border: string
  borderInput: string
  text: string
  textMuted: string
  accent: string
  onAccent: string
  highlight: string
  warm: string
  danger: string
  /** Header band behind the cover when background is "tonal" */
  tonal: string
  cover: [string, string, string]
  coverBg: string
  /** Outline around covers; omit for borderless covers */
  coverBorder?: string
  lyricsBg: string
  lyricsText: string
  lyricsDim: string
  /** The sleeve: the block of colour that opens Inicio, like the colour of a compilation's volume */
  field: string
  /** A second colour cut diagonally into the corner of the sleeve; omit for a plain block */
  field2?: string
  /** Text and the big figure printed on the sleeve */
  onField: string
}

export type Theme = {
  id: string
  name: string
  category: ThemeCategory
  tagline: string
  dark: boolean
  c: ThemeColors
  type: Record<TextRole, TextSpec>
  radius: { sm: number; md: number; lg: number; cover: number }
  /** Border width of controls and cards; 0 = none */
  border: number
  shadow: "none" | "solid" | "glow" | "soft"
  shadowColor: string
  /** Stepped "pixel" corners on covers and the play button */
  pixelCorners: boolean
  progress: "blocks" | "segments" | "glow" | "wave" | "line"
  play: "square" | "sticker" | "circle" | "morph" | "lcd"
  background: "solid" | "artGlow" | "tonal"
  cover: "disc" | "square"
  signature: "none" | "reels" | "scanlines" | "lcd"
  actions: "blocks" | "pills" | "toolbar"
  nav: "blocks" | "indicator" | "plain"
  icons: "pixel" | "material" | "rounded"
  /** Accent and lyrics colors follow the current cover */
  dynamic: boolean
  lyricsLined: boolean
  /** Opening animation shown at launch */
  intro: "coin" | "boot" | "tape" | "morph" | "flicker" | "fade" | "vinyl" | "terminal" | "sleeve"
  /** How screens and buttons move: stepped frames (retro), springy or smooth easing */
  motion: "stepped" | "spring" | "smooth"
  /** Shown in the now-playing notification */
  emoji: string
  /** Soft glow of three colours behind the top of every screen (the sky of a sunset) */
  aurora?: [string, string, string]
}

const PS = "PressStart2P_400Regular"
const VT = "VT323_400Regular"
const SGM = "SpaceGrotesk_500Medium"
const PXB = "PixelifySans_700Bold"
const SK = "Silkscreen_400Regular"
// Each theme has a type pairing of its own, so no two look alike
const MARKER = "PermanentMarker_400Regular"
const MONO = "SpaceMono_400Regular"
const MONOB = "SpaceMono_700Bold"
const OUT = "Outfit_400Regular"
const OUTM = "Outfit_500Medium"
const OUTS = "Outfit_600SemiBold"
const ORB = "Orbitron_800ExtraBold"
const ORBM = "Orbitron_600SemiBold"
const EXO = "Exo2_400Regular"
const EXOS = "Exo2_600SemiBold"
const BEBAS = "BebasNeue_400Regular"
const BAR = "Barlow_400Regular"
const BARC = "BarlowCondensed_600SemiBold"
const BARCM = "BarlowCondensed_500Medium"
const SERIF = "DMSerifDisplay_400Regular"
const FR = "Fraunces_400Regular"
const FRS = "Fraunces_600SemiBold"
const STM = "ShareTechMono_400Regular"
// Funda: square pixel numbers like a sports jersey, and a pixel gothic that also draws Japanese
const JERSEY = "Jersey10_400Regular"
const DOT = "DotGothic16_400Regular"

export const THEMES: Theme[] = [
  {
    id: "funda",
    name: "Funda",
    category: "retro",
    tagline: "Rojo y negro de recopilatorio retro, letra pixel y el número de cada pista en grande.",
    dark: true,
    // Two colours only, as on a cheap compilation sleeve: a red that owns whole blocks and a black ground; the text is
    // a warm white so the red never has to carry reading
    c: {
      bg: "#0e0909",
      surface: "#1a1112",
      surface2: "#2a1a1b",
      border: "#3b2426",
      borderInput: "#a8898a",
      text: "#fff3ee",
      textMuted: "#c9aeac",
      accent: "#ff3b30",
      onAccent: "#140606",
      highlight: "#ff8f84",
      warm: "#e8b7b1",
      danger: "#ff6b5e",
      tonal: "#1a1112",
      cover: ["#e3121f", "#0e0909", "#fff3ee"],
      coverBg: "#2a1a1b",
      lyricsBg: "#c8101b",
      lyricsText: "#fff3ee",
      lyricsDim: "rgba(255,243,238,0.55)",
      field: "#d4101d",
      field2: "#0e0909",
      onField: "#fff3ee",
    },
    type: {
      display: { family: JERSEY, size: 48, line: 46, upper: true },
      title: { family: DOT, size: 16, line: 22 },
      body: { family: DOT, size: 15, line: 22 },
      label: { family: SK, size: 11, line: 14, upper: true, spacing: 1 },
      caption: { family: DOT, size: 13, line: 18 },
      number: { family: JERSEY, size: 22, line: 22 },
    },
    radius: { sm: 0, md: 0, lg: 0, cover: 0 },
    border: 0,
    shadow: "none",
    shadowColor: "#000000",
    pixelCorners: false,
    progress: "blocks",
    play: "square",
    background: "solid",
    cover: "square",
    signature: "none",
    actions: "blocks",
    nav: "blocks",
    icons: "pixel",
    dynamic: false,
    lyricsLined: false,
    intro: "sleeve",
    motion: "smooth",
    emoji: "🟥",
  },
  {
    id: "arcade",
    name: "Arcade 8-bit",
    category: "retro",
    tagline: "Sala de máquinas de noche: azul oscuro, rojo y durazno, con esquinas de pixel.",
    dark: true,
    // Palette from the person's reference (#161E2F, #242F49, #384358, #FFA586, #B51A2B, #541A2E): night blues for the
    // screens, crimson for what is active, peach for highlights and wine for the lyrics card
    c: {
      bg: "#161e2f",
      surface: "#242f49",
      surface2: "#384358",
      border: "#ffa586",
      borderInput: "#ffa586",
      text: "#fff1ea",
      textMuted: "#b7bdcc",
      // Brighter than the reference crimson so it reads as a control on the night blues (4.9:1)
      accent: "#f2545f",
      onAccent: "#161e2f",
      highlight: "#ffa586",
      warm: "#ffa586",
      danger: "#ff6b6b",
      tonal: "#242f49",
      cover: ["#b51a2b", "#ffa586", "#541a2e"],
      coverBg: "#384358",
      lyricsBg: "#541a2e",
      lyricsText: "#fff1ea",
      lyricsDim: "rgba(255,241,234,0.42)",
      field: "#d42a3a",
      field2: "#541a2e",
      onField: "#fff1ea",
    },
    type: {
      display: { family: PS, size: 16, line: 26, upper: true },
      title: { family: PS, size: 12, line: 20 },
      body: { family: VT, size: 22, line: 24 },
      // Press Start 2P stays for headings; labels and figures use VT323, which reads at a size a phone can show
      label: { family: VT, size: 18, line: 20, upper: true, spacing: 1 },
      caption: { family: VT, size: 18, line: 20 },
      number: { family: VT, size: 22, line: 22 },
    },
    radius: { sm: 0, md: 0, lg: 0, cover: 0 },
    // No outlines: flat blocks with stepped corners and the wine offset shadow keep the arcade look; the sky glow and
    // the smooth motion make it modern
    border: 0,
    shadow: "solid",
    shadowColor: "#541a2e",
    pixelCorners: true,
    progress: "blocks",
    play: "square",
    background: "solid",
    cover: "disc",
    signature: "none",
    actions: "blocks",
    nav: "blocks",
    icons: "pixel",
    dynamic: false,
    lyricsLined: false,
    intro: "coin",
    motion: "smooth",
    emoji: "👾",
    aurora: ["#b51a2b", "#541a2e", "#ffa586"],
  },
  {
    id: "bolsillo",
    name: "Bolsillo LCD",
    category: "retro",
    tagline: "La consola de bolsillo en verde lima, con su pantalla de puntos.",
    dark: false,
    // Flat and modern, after a lime-and-black UI kit: a pale lime screen, lime and near-black cards, black pills
    // with lime text. The pixel type, the dot matrix and the handheld cover keep it a pocket console.
    c: {
      bg: "#eef6d8",
      surface: "#d6e99a",
      surface2: "#c2dc66",
      border: "#a9c94a",
      borderInput: "#8fb13a",
      text: "#151a0e",
      textMuted: "#55642f",
      accent: "#151a0e",
      onAccent: "#cbe36e",
      highlight: "#446b0a",
      warm: "#5b7a18",
      danger: "#b3261e",
      tonal: "#c2dc66",
      cover: ["#151a0e", "#5b7a18", "#c2dc66"],
      coverBg: "#c2dc66",
      // The lyrics sit on a black card, like the reference's dark tiles
      lyricsBg: "#151a0e",
      lyricsText: "#d4ec7e",
      lyricsDim: "rgba(212,236,126,0.38)",
      field: "#c2dc66",
      onField: "#151a0e",
    },
    type: {
      display: { family: PXB, size: 26, line: 30 },
      title: { family: OUTS, size: 17, line: 22 },
      body: { family: OUT, size: 15, line: 21 },
      label: { family: SK, size: 11, line: 15, upper: true, spacing: 1 },
      caption: { family: OUT, size: 13, line: 18 },
      number: { family: SK, size: 12, line: 15 },
    },
    radius: { sm: 14, md: 22, lg: 28, cover: 18 },
    border: 0,
    shadow: "none",
    shadowColor: "#151a0e",
    pixelCorners: false,
    progress: "segments",
    play: "circle",
    background: "solid",
    cover: "square",
    signature: "lcd",
    actions: "pills",
    nav: "indicator",
    icons: "pixel",
    dynamic: false,
    lyricsLined: false,
    intro: "boot",
    motion: "smooth",
    emoji: "🎮",
  },
  {
    id: "cinta",
    name: "Cinta",
    category: "combinado",
    tagline: "Una cinta de cassette: crema, rojo y bobinas que giran mientras suena.",
    dark: true,
    c: {
      bg: "#16130f",
      surface: "#221d17",
      surface2: "#2e2720",
      border: "#3d342a",
      borderInput: "#8a7a66",
      text: "#f7efe1",
      textMuted: "#c2b49f",
      accent: "#ff5a43",
      onAccent: "#1a0d09",
      highlight: "#f2c14e",
      warm: "#ff8a5c",
      danger: "#ff6b6b",
      tonal: "#221d17",
      cover: ["#e62429", "#ff8a5c", "#f2c14e"],
      coverBg: "#2e2720",
      lyricsBg: "#f7efe1",
      lyricsText: "#16130f",
      lyricsDim: "#6b5f50",
      field: "#ff5a43",
      field2: "#f2c14e",
      onField: "#1a0d09",
    },
    type: {
      // A cassette label written with a marker, and the typewriter of its J-card
      display: { family: MARKER, size: 28, line: 36 },
      title: { family: MONOB, size: 16, line: 22 },
      body: { family: MONO, size: 14, line: 21 },
      label: { family: MONOB, size: 11, line: 16, upper: true, spacing: 2 },
      caption: { family: MONO, size: 12, line: 18 },
      number: { family: MONO, size: 12, line: 16 },
    },
    radius: { sm: 8, md: 14, lg: 20, cover: 14 },
    border: 0,
    shadow: "solid",
    shadowColor: "#000000",
    pixelCorners: false,
    progress: "segments",
    play: "sticker",
    background: "solid",
    cover: "square",
    signature: "reels",
    actions: "pills",
    nav: "plain",
    icons: "rounded",
    dynamic: false,
    lyricsLined: true,
    intro: "tape",
    motion: "spring",
    emoji: "📼",
  },
  {
    id: "pixel",
    name: "Dinámico",
    category: "combinado",
    tagline: "Sobrio y oscuro; los colores salen de la carátula de cada canción.",
    dark: true,
    c: {
      bg: "#0f1115",
      surface: "#171a20",
      surface2: "#20242c",
      border: "#2d323d",
      borderInput: "#8e94a6",
      text: "#e6e8ef",
      textMuted: "#b4bacb",
      accent: "#ff9566",
      onAccent: "#2a1204",
      highlight: "#f2c14e",
      warm: "#ffb59b",
      danger: "#ff8f87",
      tonal: "#1b1613",
      cover: ["#e62429", "#ff7547", "#f2c14e"],
      coverBg: "#20242c",
      lyricsBg: "#181b21",
      lyricsText: "#f1f2f5",
      lyricsDim: "#8d93a1",
      field: "#ff9566",
      onField: "#2a1204",
    },
    type: {
      // A rounded geometric sans; labels use it too, in small capitals, instead of a pixel font
      display: { family: OUTS, size: 26, line: 32 },
      title: { family: OUTM, size: 17, line: 22 },
      body: { family: OUT, size: 15, line: 22 },
      label: { family: OUTM, size: 11, line: 14, upper: true, spacing: 1.2 },
      caption: { family: OUT, size: 13, line: 18 },
      number: { family: OUTM, size: 13, line: 16 },
    },
    radius: { sm: 8, md: 14, lg: 24, cover: 14 },
    border: 0,
    shadow: "none",
    shadowColor: "#000000",
    pixelCorners: false,
    progress: "line",
    play: "circle",
    background: "tonal",
    cover: "square",
    signature: "none",
    actions: "toolbar",
    nav: "indicator",
    icons: "material",
    dynamic: true,
    lyricsLined: false,
    intro: "morph",
    motion: "spring",
    emoji: "🎨",
  },
  {
    id: "neon",
    name: "Neón",
    category: "moderno",
    tagline: "Noche de neón: azul muy oscuro, rosa y ámbar que brillan.",
    dark: true,
    c: {
      bg: "#0b0b1a",
      surface: "#16162d",
      surface2: "#20203f",
      border: "#2e2e57",
      borderInput: "#7a78a8",
      text: "#f3f0ff",
      textMuted: "#aeabcf",
      accent: "#ff4f6d",
      onAccent: "#14040b",
      highlight: "#ffc94d",
      warm: "#ff8a5c",
      danger: "#ff6b81",
      tonal: "#16162d",
      cover: ["#ff4f6d", "#ff8a5c", "#ffc94d"],
      coverBg: "#20203f",
      lyricsBg: "#16162d",
      lyricsText: "#f3f0ff",
      lyricsDim: "#aeabcf",
      field: "#ff4f6d",
      field2: "#ffc94d",
      onField: "#14040b",
    },
    type: {
      // A wide futuristic display over a techno sans
      display: { family: ORB, size: 22, line: 30 },
      title: { family: EXOS, size: 17, line: 22 },
      body: { family: EXO, size: 15, line: 22 },
      label: { family: ORBM, size: 11, line: 15, upper: true, spacing: 1.5 },
      caption: { family: EXO, size: 13, line: 18 },
      number: { family: ORBM, size: 11, line: 14 },
    },
    radius: { sm: 10, md: 16, lg: 24, cover: 24 },
    border: 0,
    shadow: "glow",
    shadowColor: "#ff4f6d",
    pixelCorners: false,
    progress: "glow",
    play: "circle",
    background: "artGlow",
    cover: "square",
    signature: "scanlines",
    actions: "toolbar",
    nav: "plain",
    icons: "rounded",
    dynamic: false,
    lyricsLined: false,
    intro: "flicker",
    motion: "smooth",
    emoji: "🌆",
  },
  {
    id: "estudio",
    name: "Estudio",
    category: "moderno",
    tagline: "Claro y limpio, con el rojo de Retro Beats como único color.",
    dark: false,
    c: {
      bg: "#f7f5f0",
      surface: "#ffffff",
      surface2: "#ece8e0",
      border: "#ddd7cc",
      borderInput: "#8a8478",
      text: "#17150f",
      textMuted: "#5c574d",
      accent: "#c8231c",
      onAccent: "#ffffff",
      highlight: "#8a5a00",
      warm: "#b0441a",
      danger: "#b42318",
      tonal: "#ece8e0",
      cover: ["#e62429", "#ff7547", "#f2c14e"],
      coverBg: "#ece8e0",
      lyricsBg: "#ffffff",
      lyricsText: "#17150f",
      lyricsDim: "#8a8478",
      field: "#c8231c",
      onField: "#ffffff",
    },
    type: {
      // The condensed lettering printed on studio gear
      display: { family: BEBAS, size: 34, line: 36, spacing: 1 },
      title: { family: BARC, size: 19, line: 23 },
      body: { family: BAR, size: 15, line: 22 },
      label: { family: BARCM, size: 13, line: 16, upper: true, spacing: 1.5 },
      caption: { family: BAR, size: 13, line: 18 },
      number: { family: BARCM, size: 14, line: 16 },
    },
    radius: { sm: 10, md: 16, lg: 22, cover: 22 },
    border: 0,
    shadow: "soft",
    shadowColor: "#000000",
    pixelCorners: false,
    progress: "line",
    play: "circle",
    background: "solid",
    cover: "square",
    signature: "none",
    actions: "pills",
    nav: "indicator",
    icons: "material",
    dynamic: false,
    lyricsLined: false,
    intro: "fade",
    motion: "smooth",
    emoji: "🎧",
  },
  {
    id: "vinilo",
    name: "Vinilo",
    category: "combinado",
    tagline: "Tienda de discos de los 70: crema, naranja y un disco que gira.",
    dark: false,
    c: {
      bg: "#f2e8d5",
      surface: "#fbf4e4",
      surface2: "#e7dac0",
      border: "#cdbd9c",
      borderInput: "#1c1510",
      text: "#1c1510",
      textMuted: "#6b5a48",
      // A burnt orange that reads as text on the cream (4.7:1); the brighter orange stays on the sleeve
      accent: "#b73d17",
      onAccent: "#fbf4e4",
      highlight: "#1e6f6a",
      warm: "#b8741a",
      danger: "#b42318",
      tonal: "#e7dac0",
      cover: ["#e4572e", "#e9b44c", "#1e6f6a"],
      coverBg: "#e7dac0",
      lyricsBg: "#1c1510",
      lyricsText: "#f2e8d5",
      lyricsDim: "rgba(242,232,213,0.45)",
      field: "#e4572e",
      field2: "#e9b44c",
      onField: "#1c1510",
    },
    type: {
      // The warm serif of a record sleeve
      display: { family: SERIF, size: 30, line: 36 },
      title: { family: FRS, size: 17, line: 23 },
      body: { family: FR, size: 15, line: 22 },
      label: { family: SGM, size: 12, line: 16, upper: true, spacing: 2 },
      caption: { family: FR, size: 13, line: 18 },
      number: { family: SGM, size: 12, line: 16 },
    },
    radius: { sm: 10, md: 16, lg: 24, cover: 24 },
    border: 0,
    shadow: "solid",
    shadowColor: "#1c1510",
    pixelCorners: false,
    progress: "wave",
    play: "sticker",
    background: "solid",
    cover: "disc",
    signature: "none",
    actions: "pills",
    nav: "plain",
    icons: "rounded",
    dynamic: false,
    lyricsLined: false,
    intro: "vinyl",
    motion: "spring",
    emoji: "💿",
  },
  {
    id: "terminal",
    name: "Terminal Pro",
    category: "combinado",
    tagline: "Pantalla verde de computadora antigua, con letra de máquina.",
    dark: true,
    c: {
      bg: "#0b0f0c",
      surface: "#122017",
      surface2: "#1a2e20",
      border: "#2c7a47",
      borderInput: "#5bff8a",
      text: "#e8fff0",
      textMuted: "#8fb09a",
      accent: "#5bff8a",
      onAccent: "#0b0f0c",
      highlight: "#ffc857",
      warm: "#ffc857",
      danger: "#ff6b5b",
      tonal: "#101a13",
      cover: ["#5bff8a", "#0b7a3a", "#ffc857"],
      coverBg: "#101a13",
      coverBorder: "#5bff8a",
      lyricsBg: "#101a13",
      lyricsText: "#5bff8a",
      lyricsDim: "rgba(91,255,138,0.4)",
      field: "#5bff8a",
      onField: "#0b0f0c",
    },
    type: {
      display: { family: VT, size: 34, line: 36, upper: true },
      title: { family: VT, size: 26, line: 28 },
      // VT323 for headings; a clearer monospace for what is read at length (lists, lyrics)
      body: { family: STM, size: 15, line: 22 },
      label: { family: VT, size: 18, line: 20, upper: true, spacing: 1 },
      caption: { family: STM, size: 13, line: 18 },
      number: { family: VT, size: 20, line: 22 },
    },
    radius: { sm: 0, md: 0, lg: 0, cover: 0 },
    border: 0,
    shadow: "glow",
    shadowColor: "#5bff8a",
    pixelCorners: false,
    progress: "blocks",
    play: "square",
    background: "solid",
    cover: "square",
    signature: "scanlines",
    actions: "blocks",
    nav: "blocks",
    icons: "pixel",
    dynamic: false,
    lyricsLined: false,
    intro: "terminal",
    motion: "stepped",
    emoji: "🖥️",
  },
  {
    id: "ocaso",
    name: "Ocaso",
    category: "combinado",
    tagline: "Atardecer de radio FM: cielo magenta y ámbar.",
    dark: true,
    c: {
      bg: "#0e0c12",
      surface: "#1a1720",
      surface2: "#24202b",
      border: "#2f2a37",
      borderInput: "#8a8296",
      text: "#f6f1ea",
      textMuted: "#b3aab8",
      accent: "#ffb238",
      onAccent: "#1c1206",
      highlight: "#ff7a59",
      warm: "#ff9a6b",
      danger: "#ff7a7a",
      tonal: "#1a1720",
      cover: ["#ff7a59", "#ffb238", "#c2408f"],
      coverBg: "#24202b",
      // The lyrics sit on an amber card, like a sleeve in the sun
      lyricsBg: "#f7a54a",
      lyricsText: "#1c1206",
      lyricsDim: "rgba(28,18,6,0.5)",
      field: "#ffb238",
      field2: "#c2408f",
      onField: "#1c1206",
    },
    type: {
      // The soft, swollen serif of 70s record sleeves over a clean round sans
      display: { family: FRS, size: 30, line: 36 },
      title: { family: OUTS, size: 17, line: 22 },
      body: { family: OUT, size: 15, line: 22 },
      label: { family: OUTM, size: 12, line: 16, spacing: 0.4 },
      caption: { family: OUT, size: 13, line: 18 },
      number: { family: OUTM, size: 13, line: 16 },
    },
    radius: { sm: 12, md: 20, lg: 28, cover: 16 },
    border: 0,
    shadow: "none",
    shadowColor: "#000000",
    pixelCorners: false,
    progress: "segments",
    play: "circle",
    background: "artGlow",
    cover: "square",
    signature: "none",
    actions: "pills",
    nav: "indicator",
    icons: "rounded",
    dynamic: false,
    lyricsLined: false,
    intro: "fade",
    motion: "spring",
    emoji: "🌅",
    aurora: ["#c2408f", "#ff6a4d", "#ffb238"],
  },
]

export const DEFAULT_THEME = "funda"

export const CATEGORY_LABEL: Record<ThemeCategory, string> = {
  retro: "Retro",
  moderno: "Moderno",
  combinado: "Combinado",
}

// Dark-scheme tones for the three pixel-cover colors (red, coral, yellow), used by dynamic themes
const TONES = [
  { accent: "#ffb4ab", onAccent: "#690005", tonal: "#2b1618", lyricsBg: "#8c1519", lyricsText: "#ffdad6", lyricsDim: "#f0b8b3" },
  { accent: "#ffb59b", onAccent: "#5c1900", tonal: "#2e1c14", lyricsBg: "#7d2d10", lyricsText: "#ffdbcf", lyricsDim: "#f2bfa9" },
  { accent: "#f2c14e", onAccent: "#3f2e00", tonal: "#29220f", lyricsBg: "#5b4300", lyricsText: "#ffdf9e", lyricsDim: "#e9cd86" },
]

/**
 * The theme for the open song: a theme that follows covers takes `tone` (read from the song's cover); without one
 * (no saved cover, Expo Go, the cover still being read) it falls back to one of three fixed tones by the song's id.
 */
export function resolveTheme(theme: Theme, songId: number | null, tone?: Tone | null): Theme {
  if (!theme.dynamic || songId === null) return theme
  const t = tone ?? TONES[songId % 3]
  return { ...theme, c: { ...theme.c, ...t, field: t.accent, onField: t.onAccent } }
}

export const getTheme = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!
