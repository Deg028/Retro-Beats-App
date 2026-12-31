# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

For now one person: the owner, who listens to the music saved on their own Android phone (TECNO LH7n, Android 14, about 250 songs, mostly SnapTube and Telegram downloads: eurobeat, anime and game covers, Vocaloid, Spanish covers). They listen one-handed, on the go and at home, with the screen off much of the time, and come back to the app to pick a song, look at the lyrics or change the theme. A Google Play release for Spanish-speaking listeners may come later (2026-12-30: "Solo yo por ahora").

## Product Purpose

A music player for the files already on the phone, with no account and no streaming. It finds the music wherever the phone keeps it, fixes names from file names and tags, and brings covers and lyrics (timed when possible, with romaji under Japanese lines). Success: the owner's whole library plays, looks right and has lyrics, and the app feels like their own.

## Positioning

Themes are the product's character, not a colour setting: each theme changes letters, colours, shapes, the opening animation and the launcher icon, so the same library can feel like an arcade cabinet, a pocket console, a cassette or a record shop.

## Operating Context

Android phone, 1080x2460, portrait. Music from the system media index and a walk of the whole storage. Lyrics from LRCLIB, NetEase and lyrics.ovh; covers from embedded pictures, SnapTube thumbnails, Apple Music, Deezer and MusicBrainz. Media notification with the theme's colour. Built with Expo SDK 58 (React Native 0.88) on EAS; tested over wireless ADB and in the web preview.

## Capabilities and Constraints

- Tabs, in this order: Inicio, Canción, Listas, Temas; the side menu holds sections (Agregadas, Favoritas, Top, Recientes, A-Z), Resumen and «Música del teléfono». Swipe gestures between tabs and drag-down to close the player are learned.
- UI copy in Spanish.
- Screens never hard-code colours: every theme is a token set plus style switches in `mobile/src/themes/themes.ts`.
- Kept as they are in the 2026-12-30 redesign: the grey pocket console of Bolsillo (drawn from the owner's SVG) with its power-on opening, and every theme's opening animation.
- Open to change in that redesign: theme palettes (Arcade's included), names and the number of themes.
- Dinámico must take its colours from each song's real cover.

## Brand Commitments

Name Retro Beats. Retro gaming and music-media heritage (8-bit, LCD handhelds, cassettes, vinyl), always with a modern, smooth interface. No Nintendo or other brand names on screen.

## Evidence on Hand

The owner's real library on the phone (titles, covers, lyrics). The web preview has sample songs without covers. No testimonials, users or metrics exist; none are to be invented.

## Product Principles

1. The music comes first: covers, titles and lyrics lead, chrome follows.
2. Each theme is a whole character, not a recolour.
3. Nothing the owner learned to do stops working (tabs, swipes, drag to reorder, long press).
4. Honest about what the app does: no claims the code does not keep.

## Accessibility & Inclusion

Text readable at arm's length on a phone (no labels under 11 px), 4.5:1 for text and 3:1 for controls in every theme, the system's «reduce motion» honoured.
