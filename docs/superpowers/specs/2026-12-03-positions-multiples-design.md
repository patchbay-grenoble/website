# Several points per project - design

Date: 2026-12-03
Status: approved in conversation

## Goal

A project can sit in several places on the map (e.g. an ambient live set and a club set). Each point can carry a short label, the points of a project light up together on hover, and an optional zone joins them.

## Data

- `x`, `y` are replaced by `positions: [{ label?, x, y }]`, at least one item, `x` and `y` from 0 to 100
- New `zone: boolean`, default `false`
- The 4 example projects are migrated; one gets 2 points with a zone
- The shape stays open for the future 3D view (an extra `z`)

## CMS form

- List "Positions": `min: 1`, default one item at 50/50, summary `{{fields.label}} ({{fields.x}}, {{fields.y}})`
- Item fields: "Libellé" (string, optional), the two `curseur` sliders already used for the axes
- Checkbox "Afficher une zone" (boolean) with a hint

## Map

- One button (`.jack`) per position, `aria-label` "Projet, libellé"; one card (popover) per position showing "Projet · libellé", links and "Voir la fiche du projet"; still one project modal
- Points of a project are wrapped in an element with `display: contents` (positions stay relative to `.plan`); `:has(.jack:hover)` lights up every point of the project
- Zone, computed at build time: convex hull of the project's points (Andrew's monotone chain), drawn as an SVG path in a `0 0 100 100` viewBox stretched over the map, with a thick round-joined stroke (`vector-effect: non-scaling-stroke`) and the same fill, so 1 point gives a circle, 2 a capsule, 3 or more a rounded polygon; the paper texture filter of the logo cable gives a hand-drawn edge; translucent pink, behind the points, `pointer-events: none`
- No JavaScript added

## Testing

- Unit tests: convex hull, zone path
- Build output test: one button per position, unique ids, one project modal per project, a zone only when `zone: true`
- html-validate, lychee, visual check in Chromium and Firefox (hover, zone, card label)
