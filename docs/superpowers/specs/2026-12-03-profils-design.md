# Profiles - design

Date: 2026-12-03
Status: approved in conversation

## Goal

People of the collective (artists, sound engineers, photographers…) get a personal page listing their projects. One person can belong to several projects.

## Data

- New collection `profils` (`src/content/profils/*.md`):
  - `title`: name
  - `types`: one or more of Artiste, Ingé son, Photographe, Vidéaste, Graphiste, Technicien·ne lumière, Autre
  - `tagline`: one line, optional
  - `links`: list of `{ label, url }`
  - body: presentation, same CMS rules as projects (50 to 250 words; bold, italic, link, lists; no components, rich text only)
  - no photo
- Projects get `membres`: list of profile ids (file names), entered in the project with a Sveltia `relation` field (searchable, several allowed)
- The link is stored only in the project; a profile's projects are computed

## Pages

- `/profils/<slug>/`: name, types as badges, tagline, presentation, links, "Projets" (links to `/projets/<slug>/`)
- Project modal and project page: "Membres" line linking to each profile
- No member list on the home page: profiles are reached from projects and direct links

## Robustness

- A member id with no matching profile (profile renamed or deleted) is skipped and logged as a build warning; the build does not fail, so publishing is never blocked
- Astro `reference()` is not used because it fails the build on a missing entry

## Testing

- Unit tests (`src/lib/profils.ts`): members of a project in order, projects of a profile, unknown id skipped
- CMS config test: `profils` collection fields, `membres` relation on projects
- Build output test: one page per profile listing exactly its projects; member links in project modals
- html-validate, lychee, browser check
