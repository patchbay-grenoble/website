import { expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { slugType, TYPES_PROFIL } from './lib/types-profil';

// Vérifie la sortie du build (dist/) : lancer `bun run build` avant `bun test`
const racine = new URL('../', import.meta.url).pathname;
const dist = `${racine}dist`;
const lire = (chemin: string) => (existsSync(chemin) ? Bun.file(chemin).text() : Promise.resolve(''));
const accueil = await lire(`${dist}/index.html`);
const slugs = readdirSync(`${racine}src/content/projets`)
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.slice(0, -3));

test('build présent', () => {
  expect(existsSync(`${dist}/index.html`)).toBe(true);
});

test('accueil : une section par entrée du menu', () => {
  for (const ancre of ['carte', 'agenda', 'flux', 'collectif']) {
    expect(accueil, ancre).toContain(`id="${ancre}"`);
    expect(accueil, ancre).toContain(`href="/#${ancre}"`);
  }
});

test('chaque projet : bouton de la carte, fiche modale et page partageable', () => {
  for (const slug of slugs) {
    expect(accueil, slug).toMatch(new RegExp(`<dialog[^>]*id="fiche-${slug}"`));
    expect(accueil, slug).toContain(`commandfor="fiche-${slug}"`);
    expect(existsSync(`${dist}/projets/${slug}/index.html`), slug).toBe(true);
  }
});

test('anciennes pages : redirection vers l’ancre', async () => {
  const redirections = { agenda: 'agenda', flux: 'flux', 'a-propos': 'collectif', projets: 'carte' };
  for (const [page, ancre] of Object.entries(redirections)) {
    expect(await lire(`${dist}/${page}/index.html`), page).toContain(`url=/#${ancre}`);
  }
});

const projets = await Promise.all(
  slugs.map(async (slug) => {
    const md = await Bun.file(`${racine}src/content/projets/${slug}.md`).text();
    return { slug, data: Bun.YAML.parse(md.split('---')[1]) as any };
  }),
);

test('carte : un bouton et une fiche par position, ids uniques, zone seulement si demandée', () => {
  const total = projets.reduce((n, p) => n + p.data.positions.length, 0);
  expect(accueil.match(/<button class="jack"/g)?.length).toBe(total);
  expect(accueil.match(/<div class="pop" id="pop-/g)?.length).toBe(total);
  expect(accueil.match(/<dialog[^>]*id="fiche-/g)?.length).toBe(projets.length);
  const ids = [...accueil.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(accueil.match(/<path class="zone"/g)?.length ?? 0).toBe(projets.filter((p) => p.data.zone).length);
});

test('profils : une page par profil listant exactement ses projets ; artistes liés dans les fiches projet', async () => {
  const ids = readdirSync(`${racine}src/content/profils`).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    const page = await lire(`${dist}/profils/${id}/index.html`);
    expect(page, id).toContain('<h1>');
    const attendus = projets.filter((p) => (p.data.artistes ?? []).includes(id)).map((p) => p.slug).sort();
    const listes = [...page.matchAll(/href="\/projets\/([^/"]+)\/"/g)].map((m) => m[1]).sort();
    expect(listes, id).toEqual(attendus);
  }
  for (const p of projets) for (const m of p.data.artistes ?? []) expect(accueil, `${p.slug} -> ${m}`).toContain(`href="/profils/${m}/"`);
});

test('tags : une page par tag listant exactement ses projets ; badges liés dans les fiches projet', async () => {
  const ids = readdirSync(`${racine}src/content/tags`).filter((f) => f.endsWith('.yml')).map((f) => f.slice(0, -4));
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    const page = await lire(`${dist}/tags/${id}/index.html`);
    expect(page, id).toContain('<h1>');
    const attendus = projets.filter((p) => (p.data.tags ?? []).includes(id)).map((p) => p.slug).sort();
    const listes = [...page.matchAll(/href="\/projets\/([^/"]+)\/"/g)].map((m) => m[1]).sort();
    expect(listes, id).toEqual(attendus);
  }
  for (const p of projets) for (const t of p.data.tags ?? []) expect(accueil, `${p.slug} -> ${t}`).toContain(`href="/tags/${t}/"`);
});

test('contact : fenêtre avec le formulaire du contrat (mêmes champs et sujets que le Worker), Turnstile non chargé d’avance', async () => {
  const contact = JSON.parse(await Bun.file(`${racine}src/data/contact.json`).text());
  const fenetre = accueil.match(/<dialog[^>]*id="modale-contact"[\s\S]*?<\/dialog>/)?.[0] ?? '';
  expect(accueil).toContain('commandfor="modale-contact"');
  expect(fenetre).toContain(`action="${contact.worker}"`);
  expect(fenetre).toContain(`data-cle="${contact.turnstile}"`);
  for (const nom of ['nom', 'email', 'sujet', 'message', 'site_web']) expect(fenetre, nom).toContain(`name="${nom}"`);
  const sujets = [...fenetre.matchAll(/<option>([^<]+)<\/option>/g)].map((x) => x[1]);
  expect(sujets).toEqual(['Booking / programmation', 'Rejoindre le collectif', 'Presse', 'Autre']);
  expect(accueil).not.toMatch(/<script[^>]+src="https:\/\/challenges\.cloudflare\.com/);
});

test('contact dans le menu : lien /#contact vers le bouton du formulaire (cible de l’ancre, même sans JavaScript)', () => {
  expect(accueil).toContain('href="/#contact"');
  expect(accueil).toMatch(/<button[^>]*id="contact"[^>]*commandfor="modale-contact"/);
});

test('fiche projet : « Artiste : » au singulier, « Artistes : » au pluriel', () => {
  for (const p of projets.filter((x) => (x.data.artistes ?? []).length > 0)) {
    const fenetre = accueil.match(new RegExp(`<dialog[^>]*id="fiche-${p.slug}"[\\s\\S]*?</dialog>`))?.[0] ?? '';
    expect(fenetre, p.slug).toContain(p.data.artistes.length > 1 ? 'Artistes :' : 'Artiste :');
    expect(fenetre, p.slug).not.toContain('Membres :');
  }
});

test('types de profil : badges liés sur les profils, une page par type listant exactement ses profils', async () => {
  const profils = await Promise.all(
    readdirSync(`${racine}src/content/profils`).filter((f) => f.endsWith('.md')).map(async (f) => {
      const md = await Bun.file(`${racine}src/content/profils/${f}`).text();
      return { id: f.slice(0, -3), data: Bun.YAML.parse(md.split('---')[1]) as any };
    }),
  );
  for (const t of TYPES_PROFIL) {
    const page = await lire(`${dist}/types/${slugType(t)}/index.html`);
    expect(page, t).toContain('<h1>');
    const attendus = profils.filter((p) => p.data.types.includes(t)).map((p) => p.id).sort();
    expect([...page.matchAll(/href="\/profils\/([^/"]+)\/"/g)].map((m) => m[1]).sort(), t).toEqual(attendus);
  }
  for (const p of profils) {
    const page = await lire(`${dist}/profils/${p.id}/index.html`);
    for (const t of p.data.types) expect(page, `${p.id} -> ${t}`).toContain(`href="/types/${slugType(t)}/"`);
  }
});
