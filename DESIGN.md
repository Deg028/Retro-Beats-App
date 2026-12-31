---
name: Retro Beats
description: Music player for the songs on the phone, where every theme is one volume of a compilation sleeve.
colors:
  funda-red: "#d4101d"
  funda-black: "#0e0909"
  funda-surface: "#1a1112"
  funda-surface-raised: "#2a1a1b"
  funda-hairline: "#3b2426"
  funda-ink: "#fff3ee"
  funda-ink-muted: "#c9aeac"
  funda-accent: "#ff3b30"
  funda-on-accent: "#140606"
  funda-lyrics-card: "#c8101b"
typography:
  display:
    fontFamily: "Jersey10_400Regular"
    fontSize: "48px"
    lineHeight: 0.96
    letterSpacing: "0em"
  title:
    fontFamily: "DotGothic16_400Regular"
    fontSize: "16px"
    lineHeight: 1.375
  body:
    fontFamily: "DotGothic16_400Regular"
    fontSize: "15px"
    lineHeight: 1.47
  label:
    fontFamily: "Silkscreen_400Regular"
    fontSize: "11px"
    lineHeight: 1.27
    letterSpacing: "1px"
  caption:
    fontFamily: "DotGothic16_400Regular"
    fontSize: "13px"
    lineHeight: 1.38
  number:
    fontFamily: "Jersey10_400Regular"
    fontSize: "22px"
    lineHeight: 1
rounded:
  none: "0px"
spacing:
  gutter: "16px"
  row: "64px"
  sleeve: "232px"
components:
  sleeve:
    backgroundColor: "{colors.funda-red}"
    textColor: "{colors.funda-ink}"
    height: "{spacing.sleeve}"
  track-row:
    textColor: "{colors.funda-ink}"
    height: "{spacing.row}"
  mix-button:
    backgroundColor: "{colors.funda-ink}"
    textColor: "{colors.funda-red}"
    rounded: "{rounded.none}"
    height: "48px"
    padding: "0 20px"
  play-button:
    backgroundColor: "{colors.funda-accent}"
    textColor: "{colors.funda-on-accent}"
    rounded: "{rounded.none}"
  lyrics-card:
    backgroundColor: "{colors.funda-lyrics-card}"
    textColor: "{colors.funda-ink}"
---

# Design System: Retro Beats

## Overview

**North star: the compilation sleeve.** Every theme is one volume of a compilation CD: a block of its colour opens the library with the number of songs printed huge, and the songs are a numbered tracklist. The shell (Inicio, Canción, Listas, Temas) is the same for all seven themes; each theme lends its palette, letters, shapes, opening and one signature (reels, disc, console). The tokens above are those of **Funda**, the main theme (red and black, pixel letters); the other six live as token sets in `mobile/src/themes/themes.ts`, each with its own `field`, `field2` and `onField`.

Key characteristics:
- Colour owns whole regions (the sleeve, the lyrics card), never only an accent dot.
- Figures in the theme's display face: the song count on the sleeve, the track number in the player, the volume number on each theme card.
- Lists are tracklists without numbers: fixed columns, hairlines, no cards.

## Colors

### Primary
- **Funda red** (`funda-red`): the sleeve block. White ink on it reaches 5:1.
- **Signal red** (`funda-accent`): what is active and the play button; dark ink on it.

### Neutral
- **Sleeve black** (`funda-black`): the ground and the sleeve's diagonal corner.
- **Warm white** (`funda-ink`) for text, **ash rose** (`funda-ink-muted`) for artists, times and numbers.

### Named Rules
**The Volume Rule.** Every theme defines `field` (the sleeve), optional `field2` (a second colour cut diagonally into the sleeve's right side) and `onField` (ink printed on it). Text on the sleeve must reach 4.5:1 against `field`; the big figure, being large, 3:1 against both colours.

**The Contrast Rule.** Text 4.5:1 and controls 3:1 against the surface they sit on, in every theme (checked on 2026-12-30). Dinámico's tones come from the cover and are pushed until they reach 4.5:1 (accent) and 7:1 (lyrics).

## Typography

Display and figures: **Jersey 10** (square pixel numbers, like a sports jersey). Text: **DotGothic16** (pixel gothic with Japanese glyphs, so Japanese titles stay in pixel). Labels: **Silkscreen** in capitals.

### Hierarchy
- **Display** (48): the section name and figures, fitted to their room with `fitDisplay()`.
- **Title** (16): song titles in lists and the player.
- **Body / caption** (15 / 13): text and lines of figures.
- **Label** (11, capitals): buttons and the tab bar; never under 11 px as it looks (`cappedSize()` corrects faces that draw small, like VT323).

**The Small Capitals Rule.** Artists under titles are set in capitals at 11 px with 0.8 letter spacing, like the credits of a tracklist.

## Layout

16 dp side gutter. The sleeve is 232 dp tall and full width; tracklist rows are 64 dp with a hairline under them. Columns, left to right: cover (48 dp), title and artist, time (36 dp, tabular figures; the equalizer on the playing song), heart. No track numbers in lists (the owner's choice, 2026-12-30); the number lives only in the player. The same columns in Inicio and inside a playlist.

## Elevation & Depth

Funda is flat: no shadows, depth comes from colour blocks. Other themes keep their own (soft, glow or solid) from `themes.ts`.

## Shapes

Funda: square corners everywhere (`rounded.none`). Other themes keep their radii.

## Components

- **Sleeve** (`components/Sleeve.tsx`, `SleeveHeader`): menu and search on top, the count as a huge figure on the right, section name and a line of figures bottom left, Mix bottom right; folds to a search box while searching.
- **Track row** (`screens/Home.tsx`, `SongRow`): the playing row swaps its time for the equalizer and turns its title to the accent.
- **Track number** (`screens/Player.tsx`): the open song's place in the queue (the list as shown in Inicio), printed beside its title in the display face. The picture above it takes only the height left so the controls, actions and the first lyric lines show without scrolling.
- **Theme card** (`screens/Themes.tsx`): a small sleeve with the theme's volume number (01 to 07), its name in its own letters and three tracks.

## Do's and Don'ts

- Do give every new theme a `field`, `onField` and, if it wants the diagonal, a `field2`.
- Do keep tracklists on the fixed columns.
- Don't put a small label above a heading ("AHORA SUENA", "TEMA ACTUAL"): the heading says it.
- Don't draw cards around song rows.
- Don't set labels under 11 px as they look.
