# Contact form to Discord - design

Date: 2026-12-03
Status: approved in conversation

## Goal

Visitors write to the collective from the site; messages land in a Discord channel. The Discord webhook URL must never appear in the public site or repositories.

## Architecture

- Site (GitHub Pages, static): form in a modal, sends with `fetch` to a Cloudflare Worker
- Worker in its own repository `patchbay-grenoble/contact` (deployed by Workers Builds); secrets `DISCORD_WEBHOOK_URL` and `TURNSTILE_SECRET` are Worker secrets set in the Cloudflare dashboard
- Anti-spam: Cloudflare Turnstile (free, single-use token valid 5 minutes, verified by the Worker with `siteverify`) and a honeypot field

## Contract between site and Worker

- `POST` `multipart/form-data` from origin `https://collectif-patchbay.fr` or `https://www.collectif-patchbay.fr`
- Fields: `nom` (1 to 100 characters), `email` (simple format, at most 200), `sujet` (one of "Booking / programmation", "Rejoindre le collectif", "Presse", "Autre"), `message` (10 to 3000 characters), `site_web` (honeypot, must be empty), `cf-turnstile-response` (added by the Turnstile widget)
- Responses: `200 {"ok": true}`; `400 {"erreur": "invalide"}`; `403 {"erreur": "origine"}` or `{"erreur": "verification"}`; `502 {"erreur": "envoi"}`; CORS header for the allowed origin
- Both repositories test this contract with the same literal field names and subjects

## Worker behaviour

- Unknown origin: `403`, nothing else done
- Honeypot filled: `200 {"ok": true}` without sending, so bots get no signal
- Turnstile verified with the visitor IP (`CF-Connecting-IP`); `success` must be true and `hostname` one of the site hostnames
- Discord message: embed titled `[sujet] nom`, description the message, field "E-mail"; `allowed_mentions: { parse: [] }` so no `@everyone`, `@here`, role or user ping
- Discord failure: `502`, log only the status code (no message content or e-mail in logs)
- `ORIGINES_DEV` (comma-separated origins, local `.dev.vars` only, never in production): adds local origins and accepts the Turnstile test key hostname `example.com`

## Site

- "Écrire au collectif" button in `#collectif` opens a modal with the form
- Turnstile script loaded only when the modal opens (explicit rendering), so visitors who do not use the form never contact Cloudflare
- Status message in a `role="status"` element; `<noscript>` note (Turnstile needs JavaScript)
- Privacy note under the form: message and address are passed to the collective's members on Discord to reply, nothing is stored on the site
- Worker URL and Turnstile site key (both public) in `src/data/contact.json`

## Testing

- Worker: `node --test` with a fake `fetch` (origin, honeypot, validation, Turnstile failure and hostname, Discord payload and mentions, Discord failure, preflight); no dependency besides `wrangler`
- Site: build output test (modal, form action, field names, subjects)
- End to end in Chromium: site preview, Worker under `wrangler dev` with the Turnstile test keys and a local fake Discord endpoint

## Out of scope

- Worker rate limiting (Turnstile already requires a fresh challenge per message; the binding is approximate and its free plan availability is unverified)
