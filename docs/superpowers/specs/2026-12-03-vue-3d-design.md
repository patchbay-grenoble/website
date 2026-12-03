# 3D view of the map and editable axis labels - design

Date: 2026-12-03
Status: approved in conversation

## Goal

Add a third axis (Improvisé ←→ Préparé) and an optional interactive 3D view of the map, the 2D map staying the default. Axis labels become editable in the CMS; data keeps neutral names (`x`, `y`, `z`) so renaming an axis never touches the projects.

## Axis labels

- New CMS entry in the "Réglages" collection: "Axes de la carte", file `src/data/axes.json`:
  - `x`: `min` "expérimental", `max` "dansant"
  - `y`: `min` "dark", `max` "chill"
  - `z`: `min` "improvisé", `max` "préparé"
- Used by: 2D map end labels, 3D axis labels, 3D color legend, map intro text
- Intro and caption texts are neutral lists ("… sur trois axes : expérimental ←→ dansant, dark ←→ chill, improvisé ←→ préparé") instead of generated sentences, which break with French articles
- Build publishes `/axes.json` (Astro static endpoint) with the same content

## Data and CMS form

- Positions get `z` (0 to 100, default 50 in schema and CMS); existing projects sit at mid-height until edited
- Slider fields get generic titles: "Axe 1 (horizontal)", "Axe 2 (vertical)", "Axe 3 (3D)", and an option `axe: x|y|z`
- The `curseur` custom field shows the current end labels on each side of the slider, read from `/axes.json` (same origin, allowed by the admin CSP); without it, it falls back to "0" and "100"
- A label renamed in Réglages appears on the site and in the form after the next deploy

## 3D view

- "2D / 3D" switch above the map, 2D by default; pure CSS (radio inputs and `:has()`), works without JavaScript
- Scene (CSS 3D transforms, no library): a box whose floor is the 2D map (x, y); each point rises with `z`
- Points colored from ink (z = 0) to pink (z = 100), legend with the `z` labels
- Each point has shadows on the floor (x, y) and on the two back walls (x, z) and (y, z)
- Labels and points always face the viewer (inverse rotation)
- Rotation: drag (pointer events, mouse and touch), arrow keys when the scene has focus, "Recentrer" button; starting angle close to the reference image (about 25° down, 35° around)
- Hover shows the name and lights up the other points of the project; click opens the project modal (the 2D cards are anchored to 2D points)
- About 80 lines of JavaScript (rotation and keyboard only), nothing loaded in 2D
- Reduced motion: no transitions on rotation
- Out of scope: zones in 3D, zoom, automatic rotation

## Testing

- CMS config test: `z` slider, `axe` options, "Axes de la carte" entry with `x`, `y`, `z` and `min`/`max`
- Build output test: one 3D point per position with its `--z`; axis labels from `axes.json` in 2D, 3D and legend; `/axes.json` equal to `src/data/axes.json`
- `curseur` unit test: end labels from the loaded axes, fallback without them
- html-validate, lychee, browser check in Chromium and Firefox (switch, drag and keyboard rotation, modal on click, labels facing the viewer)
