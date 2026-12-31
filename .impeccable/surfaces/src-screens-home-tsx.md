---
version: 1
slug: "src-screens-home-tsx"
primary_target: "mobile/src/screens/Home.tsx"
related_targets: ["mobile/src/screens/Player.tsx","mobile/src/screens/Themes.tsx","mobile/src/screens/Playlists.tsx"]
---

# Retro Beats: shell of every theme (Inicio, Canción, Listas, Temas)

Scope: the composition every theme paints; mode: operate; audience: the owner (PRODUCT.md); job: pick and play a song, read its lyrics, change the theme.
Constraints: tabs, gestures and drag to reorder unchanged; Bolsillo's console and every opening kept; the other 8 themes keep their colours and letters (fixed only for legibility and contrast); new main theme «Funda» (red and black, pixel type); Dinámico takes colours from the real cover.

## Direction contract

- THESIS: Every theme is one volume of a compilation sleeve: a block of its colour opens the library with the song count printed huge, and the songs are a numbered tracklist. It refuses the category default of a grey screen with a big cover and one accent.
- OWN-WORLD: Per theme a committed field colour (`c.field`, an optional diagonal second colour `c.field2`, ink `c.onField`) that owns the top third of Inicio; numbers in the theme's display face; rows on fixed columns (number, cover, title, artist in small caps, time) with hairlines, no cards. Funda: red #e3121f and black #0e0909, Jersey 10 for figures, DotGothic16 for text, Silkscreen labels, square corners.
- STORY: The owner opens the app, sees which volume (theme and section) they are in and how many songs it holds, taps a track or Mix, and the player shows that track's number big beside its title.
- FIRST VIEWPORT: Inicio: sleeve block ~232 dp with menu and search on it, the count as a figure up to 140 dp on the right, the section name and a line of figures bottom left, Mix bottom right; below, tracklist rows of 64 dp.
- FORM: grounded candidate 5 of 7 (Japanese eurobeat compilation sleeve), assigned by the roll; seed:89ab9f3f56c758cb (roll key reference recorded by concept-seed). Steer from the pick: retro, red with black, pixel type, original, clear, smooth transitions; applied to the new main theme only (answer of 2026-12-30).
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
