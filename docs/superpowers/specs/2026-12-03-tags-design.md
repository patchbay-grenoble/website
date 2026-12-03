# Project tags - design

Date: 2026-12-03
Status: approved in conversation

## Goal

Free tags on projects, with autocomplete on existing tags and creation on the fly, shown as badges in project modals and pages, each linking to a page that lists the projects with that tag.

## Data and CMS

- New collection `tags`: one file per tag, `src/content/tags/<slug>.yml` with `title`; singular label "Tag"
- Projects get `tags`: list of tag ids, entered with a Sveltia `relation` field (`multiple: true`)
  - autocomplete: the relation picker searches existing tags
  - free creation: the relation "Add Tag" button creates the tag from the project, committed with it (quick-add dialog, present in the pinned Sveltia 0.272.0)
  - deleting a tag removes it from the projects that reference it (cascading deletions, present in 0.272.0)
- Global `slug: { clean_accents: true }` so new slugs have no accents (`Électro` gives `electro`); existing files keep their names

## Site

- Badges (links) in the project modal and on the project page
- `/tags/<slug>/`: "Tag : <name>", projects with that tag (name and tagline, links to `/projets/<slug>/`), "Aucun projet pour l'instant" when none
- A tag id with no matching tag file is skipped and logged as a build warning; the build does not fail

## Out of scope

- Tag description, filtering the map by tag, tags on map cards

## Testing

- Unit tests (`src/lib/tags.ts`): tags of a project in order, projects of a tag, unknown id skipped
- CMS config test: `tags` collection, relation field, `clean_accents`
- Build output test: one page per tag listing exactly its projects; tag links in project modals
- html-validate, lychee, browser check
