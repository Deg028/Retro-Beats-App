# Retro Beats: mobile design commitments

Refreshed 2026-12-30 after the theme redesign (mobile-redesign-app + mobile-taste + impeccable). Tokens and visual rules: `DESIGN.md`; product truth: `PRODUCT.md`; audit and its findings: `design-baseline.json`.

## App Read

APP READ: personal music player (local files, no streaming) for one owner who listens to eurobeat, anime and game covers and Vocaloid, retro-media language (compilation sleeves, 8-bit, LCD handhelds, cassettes, vinyl), Expo React Native with StyleSheet and its own theme engine.
platforms: Android first-class (the only target) · web preview best-effort · iOS none
posture: unified-brand (the theme decides the look, not the OS)

## Dials

- `DESIGN_EXPRESSION: 9`: themes are the product; custom tab bar, custom player, custom openings. Chrome is earned: the tab bar keeps labels, 48 dp targets, press feedback and system Back.
- `MOTION_INTENSITY: 6`: openings, sliding tab marker, spring tab changes, drag to reorder; all on the native driver; «Quitar animaciones» cuts them (src/reducedMotion.ts).
- `VISUAL_DENSITY: 4`: 64 dp tracklist rows without numbers, one sleeve per screen; the player fits without scrolling.

## Signature element

The sleeve: a block of the theme's colour with the song count printed huge, and the track number printed big in the player. One bold move per screen; everything else is quiet tracklist.

## Token locations

- Theme token sets: `mobile/src/themes/themes.ts` (`c.field`, `c.field2`, `c.onField` added 2026-12-30; Funda is the default theme; 7 themes since Estudio, Terminal Pro and Neón were removed on 2026-12-30).
- Text roles and size caps: `mobile/src/components/ui.tsx` (`textStyle`, `cappedSize`).
- Sleeve and figure fitting: `mobile/src/components/Sleeve.tsx` (`SleeveHeader`, `SleeveCut`, `fitDisplay`).
- Colours from covers (Dinámico): `mobile/src/color.ts`, `mobile/src/useCoverTone.ts`.

## Nav Read (unchanged by the redesign)

```
Tabs (custom dock, 4): Inicio · Canción · Listas · Temas
  Inicio: sections chosen in the side menu (Agregadas, Favoritas, Top, Recientes, A-Z), search folds the sleeve
  Canción: the player, a slide-up layer over the tab (drag down or Back closes it)
  Listas: playlists, open list as a push inside the tab
  Temas: theme picker
Side menu (drawer, secondary): sections, Resumen, Rewind, Música del teléfono
Sheets: queue, sleep timer, «Datos y letra», add to playlist
Gestures: swipe between tabs (Inicio, Canción, Listas, Temas), swipe up on the bar opens the player, hold and drag to reorder
Deep links: retrobeats:// (share-to-app)
Android Back: closes sheet > player > menu > leaves the tab
```
