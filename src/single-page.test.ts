import { expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { TYPES_PROFIL } from './lib/types-profil';
import { adresses, slugifier } from './lib/adresse';

// Vérifie la sortie du build (dist/) : lancer `bun run build` avant `bun test`
const racine = new URL('../', import.meta.url).pathname;
const dist = `${racine}dist`;
const lire = (chemin: string) => (existsSync(chemin) ? Bun.file(chemin).text() : Promise.resolve(''));
const accueil = await lire(`${dist}/index.html`);
// Entrées d'une collection lues dans les sources : nom du fichier (slug), données, et adresse de la page tirée du Nom
// (même règle que le site pour deux Noms de même adresse)
const lireCollection = async (dossier: string, ext: '.md' | '.yml') => {
  const liste = await Promise.all(
    readdirSync(`${racine}src/content/${dossier}`).filter((f) => f.endsWith(ext)).map(async (f) => {
      const texte = await Bun.file(`${racine}src/content/${dossier}/${f}`).text();
      const slug = f.slice(0, -ext.length);
      const data = Bun.YAML.parse(ext === '.md' ? texte.split('---')[1] : texte) as any;
      return { slug, data };
    }),
  );
  const a = adresses(liste.map((x) => ({ id: x.slug, data: x.data })));
  return liste.map((x) => ({ ...x, adresse: a.get(x.slug)! }));
};
const projets = await lireCollection('projets', '.md');
const profils = await lireCollection('profils', '.md');
const tags = await lireCollection('tags', '.yml');
const adresseDe = (liste: typeof profils, slug: string) => liste.find((x) => x.slug === slug)?.adresse;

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
  // Adresse tirée du Nom (pas du nom du fichier) : renommer un projet dans le CMS change son adresse
  for (const { slug, adresse: a } of projets) {
    expect(accueil, slug).toMatch(new RegExp(`<dialog[^>]*id="fiche-${a}"`));
    expect(accueil, slug).toContain(`commandfor="fiche-${a}"`);
    expect(existsSync(`${dist}/projets/${a}/index.html`), slug).toBe(true);
  }
});

test('anciennes pages : redirection vers l’ancre', async () => {
  const redirections = { agenda: 'agenda', flux: 'flux', 'a-propos': 'collectif', projets: 'carte' };
  for (const [page, ancre] of Object.entries(redirections)) {
    expect(await lire(`${dist}/${page}/index.html`), page).toContain(`url=/#${ancre}`);
  }
});

test('carte : un bouton et une fiche par position, ids uniques, zone seulement si demandée', () => {
  const total = projets.reduce((n, p) => n + p.data.positions.length, 0);
  expect(accueil.match(/<button class="jack"/g)?.length).toBe(total);
  expect(accueil.match(/<div class="pop" id="pop-/g)?.length).toBe(total);
  // Phrase de présentation propre à chaque position (ou ancienne phrase du projet, reportée par le schéma)
  const avecPhrase = projets.reduce((n, p) => n + p.data.positions.filter((q: any) => q.tagline?.trim() || p.data.tagline).length, 0);
  // Une fiche par point en 2D et en 3D, ouverte par le point
  expect(accueil.match(/<p class="ligne">/g)?.length ?? 0).toBe(2 * avecPhrase);
  expect(accueil.match(/<div class="pop" id="pop3d-/g)?.length).toBe(total);
  expect(accueil.match(/<button class="jack3d" type="button" popovertarget="pop3d-/g)?.length).toBe(total);
  expect(accueil.match(/<dialog[^>]*id="fiche-/g)?.length).toBe(projets.length);
  const ids = [...accueil.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(accueil.match(/<path class="zone"/g)?.length ?? 0).toBe(projets.filter((p) => p.data.zone).length);
});

test('fiche projet : phrase de présentation absente de la fenêtre modale (montrée par le point de la carte)', () => {
  const fiches = accueil.match(/<dialog[^>]*id="fiche-[\s\S]*?<\/dialog>/g) ?? [];
  expect(fiches.length).toBe(projets.length);
  for (const f of fiches) expect(f).not.toContain('class="chapo');
});

test("champ vidé dans le CMS ('') lu comme absent : pas de date vide dans l'agenda, description de page présente", async () => {
  expect(accueil).not.toMatch(/<p class="quand">\s*<\/p>/);
  for (const { slug, adresse: a } of profils) {
    expect(await lire(`${dist}/profils/${a}/index.html`), slug).not.toContain('<meta name="description" content="">');
  }
});

test('profils : une page par profil listant exactement ses projets ; artistes liés dans les fiches projet', async () => {
  expect(profils.length).toBeGreaterThan(0);
  for (const { slug: id, adresse: a } of profils) {
    const page = await lire(`${dist}/profils/${a}/index.html`);
    // La phrase de présentation reste dans les listes : la page montre la Présentation
    expect(page, id).not.toContain('class="chapo"');
    expect(page, id).toContain('<h1>');
    const attendus = projets.filter((p) => (p.data.artistes ?? []).includes(id)).map((p) => p.adresse).sort();
    const listes = [...page.matchAll(/href="\/projets\/([^/"]+)\/"/g)].map((m) => m[1]).sort();
    expect(listes, id).toEqual(attendus);
  }
  for (const p of projets) for (const m of p.data.artistes ?? []) expect(accueil, `${p.slug} -> ${m}`).toContain(`href="/profils/${adresseDe(profils, m)}/"`);
});

test('tags : une page par tag listant exactement ses projets ; badges liés dans les fiches projet', async () => {
  expect(tags.length).toBeGreaterThan(0);
  for (const { slug: id, adresse: a } of tags) {
    const page = await lire(`${dist}/tags/${a}/index.html`);
    expect(page, id).toContain('<h1>');
    const attendus = projets.filter((p) => (p.data.tags ?? []).includes(id)).map((p) => p.adresse).sort();
    const listes = [...page.matchAll(/href="\/projets\/([^/"]+)\/"/g)].map((m) => m[1]).sort();
    expect(listes, id).toEqual(attendus);
  }
  for (const p of projets) for (const t of p.data.tags ?? []) expect(accueil, `${p.slug} -> ${t}`).toContain(`href="/tags/${adresseDe(tags, t)}/"`);
});

test('contact : fenêtre avec le formulaire du contrat (mêmes champs et sujets que le Worker), Turnstile non chargé d’avance', async () => {
  const contact = JSON.parse(await Bun.file(`${racine}src/data/contact.json`).text());
  const fenetre = accueil.match(/<dialog[^>]*id="contact"[\s\S]*?<\/dialog>/)?.[0] ?? '';
  expect(accueil).toContain('commandfor="contact"');
  expect(fenetre).toContain(`action="${contact.worker}"`);
  expect(fenetre).toContain(`data-cle="${contact.turnstile}"`);
  for (const nom of ['nom', 'email', 'sujet', 'message', 'site_web']) expect(fenetre, nom).toContain(`name="${nom}"`);
  const sujets = [...fenetre.matchAll(/<option>([^<]+)<\/option>/g)].map((x) => x[1]);
  expect(sujets).toEqual(['Booking / programmation', 'Rejoindre le collectif', 'Presse', 'Autre']);
  expect(accueil).not.toMatch(/<script[^>]+src="https:\/\/challenges\.cloudflare\.com/);
});

test('contact dans le menu : lien /#contact vers la fenêtre elle-même (pas vers un élément de la page, qui la ferait défiler)', () => {
  expect(accueil).toContain('href="/#contact"');
  expect(accueil).toMatch(/<dialog[^>]*id="contact"/);
  expect(accueil.match(/ id="contact"/g)?.length).toBe(1);
});

test('fiche projet : « Artiste : » au singulier, « Artistes : » au pluriel', () => {
  for (const p of projets.filter((x) => (x.data.artistes ?? []).length > 0)) {
    const fenetre = accueil.match(new RegExp(`<dialog[^>]*id="fiche-${p.adresse}"[\\s\\S]*?</dialog>`))?.[0] ?? '';
    expect(fenetre, p.slug).toContain(p.data.artistes.length > 1 ? 'Artistes :' : 'Artiste :');
    expect(fenetre, p.slug).not.toContain('Membres :');
    // Présentation, puis artistes, puis liens
    const ordre = ['class="corps"', 'class="artistes"', 'class="liens-projet"'].map((c) => fenetre.indexOf(c)).filter((i) => i >= 0);
    expect(ordre, p.slug).toEqual([...ordre].sort((a, b) => a - b));
    expect(ordre.length, p.slug).toBe(p.data.links?.length ? 3 : 2);
  }
});

test('types de profil : badges liés sur les profils, une page par type listant exactement ses profils', async () => {
  for (const t of TYPES_PROFIL) {
    const page = await lire(`${dist}/types/${slugifier(t)}/index.html`);
    expect(page, t).toContain('<h1>');
    const attendus = profils.filter((p) => p.data.types.includes(t)).map((p) => p.adresse).sort();
    expect([...page.matchAll(/href="\/profils\/([^/"]+)\/"/g)].map((m) => m[1]).sort(), t).toEqual(attendus);
  }
  for (const p of profils) {
    const page = await lire(`${dist}/profils/${p.adresse}/index.html`);
    for (const t of p.data.types) expect(page, `${p.slug} -> ${t}`).toContain(`href="/types/${slugifier(t)}/"`);
  }
});

test('axes : /axes.json publié tel que src/data/axes.json ; chaque position a une hauteur z', async () => {
  const axes = JSON.parse(await Bun.file(`${racine}src/data/axes.json`).text());
  expect(JSON.parse(await lire(`${dist}/axes.json`))).toEqual(axes);
  for (const p of projets) for (const q of p.data.positions) expect(typeof (q.z ?? 50), p.slug).toBe('number');
});

test('carte : libellés des axes et texte d’introduction tirés de axes.json ; bascule 2D/3D, 2D par défaut', async () => {
  const axes = JSON.parse(await Bun.file(`${racine}src/data/axes.json`).text());
  const plan = accueil.match(/<div class="plan">[\s\S]*?<\/svg>[\s\S]*?<span class="lib lib-b">[^<]*<\/span>/)?.[0] ?? '';
  expect(plan).toContain(`<span class="lib lib-g">${axes.x.min}</span>`);
  expect(plan).toContain(`<span class="lib lib-d">${axes.x.max}</span>`);
  expect(plan).toContain(`<span class="lib lib-b">${axes.y.min}</span>`);
  expect(plan).toContain(`<span class="lib lib-h">${axes.y.max}</span>`);
  expect(accueil).toContain(`${axes.z.min} ←→ ${axes.z.max}`);
  expect(accueil).toMatch(/<input[^>]*id="vue-2d"[^>]*checked/);
  expect(accueil).toMatch(/<input[^>]*id="vue-3d"/);
});

test('vue 3D : un point par position (hauteur z, fiche du projet au clic), libellés des 3 axes et légende', async () => {
  const axes = JSON.parse(await Bun.file(`${racine}src/data/axes.json`).text());
  const vue = accueil.match(/<div class="vue3d"[\s\S]*?<!-- fin vue3d -->/)?.[0] ?? '';
  const total = projets.reduce((n, p) => n + p.data.positions.length, 0);
  expect(vue.match(/<button class="jack3d"/g)?.length).toBe(total);
  for (const p of projets) {
    for (const q of p.data.positions) expect(vue, p.slug).toContain(`--px:${q.x};--py:${q.y};--pz:${q.z ?? 50}`);
    expect(vue, p.slug).toContain(`commandfor="fiche-${p.adresse}"`);
  }
  for (const k of ['x', 'y', 'z']) for (const b of ['min', 'max']) expect(vue, `${k}.${b}`).toContain(`>${axes[k][b]}<`);
  expect(vue).toContain('class="legende3d"');
});

test('carte : outils en haut à droite (bascule 2D/3D, plein écran caché sans JavaScript), introduction sans retour forcé', () => {
  const outils = accueil.match(/<div class="outils-carte">[\s\S]*?<\/button>/)?.[0] ?? '';
  expect(outils).toContain('id="vue-2d"');
  expect(outils).toContain('id="vue-3d"');
  expect(outils).toMatch(/<button[^>]*class="plein-ecran"[^>]*hidden/);
  expect(accueil).toContain('<p class="chapo chapo-ligne">De l’expérimental au dansant');
});

test('vue 3D : zones des projets qui en demandent une (calque dessiné par le script)', () => {
  const vue = accueil.match(/<div class="vue3d"[\s\S]*?<!-- fin vue3d -->/)?.[0] ?? '';
  expect(vue).toContain('<svg class="zones3d"');
  expect(vue.match(/<div class="projet3d" data-zone/g)?.length ?? 0).toBe(projets.filter((p) => p.data.zone).length);
});

test('thème : bouton clair/sombre dans l’en-tête, choix appliqué avant l’affichage, logos des deux thèmes', async () => {
  for (const page of [accueil, await lire(`${dist}/projets/${projets[0].adresse}/index.html`)]) {
    expect(page).toMatch(/<button[^>]*class="theme"/);
    expect(page).toMatch(/<script>[^<]*localStorage[^<]*data-theme[^<]*<\/script>[\s\S]*<\/head>/);
    expect(page).toContain('avatar-small-light-transparent.svg');
    expect(page).toContain('avatar-small-dark-transparent.svg');
  }
  expect(accueil).toContain('patchbay-torsade-transparent-black.svg');
  expect(accueil).toContain('patchbay-torsade-transparent-white.svg');
});

test('flux : aperçu varié, une publication par projet tant qu’il reste des projets à montrer', () => {
  const section = accueil.match(/<section id="flux"[\s\S]*?<\/section>/)?.[0] ?? '';
  const [apercu = '', tout = apercu] = [...section.matchAll(/<ul class="evts">[\s\S]*?<\/ul>/g)].map((m) => m[0]);
  const projetsDe = (html: string) => [...html.matchAll(/class="meta">\s*<a href="\/projets\/([^/"]+)\/"/g)].map((m) => m[1]);
  const vus = projetsDe(apercu);
  expect(new Set(vus).size).toBe(Math.min(vus.length, new Set(projetsDe(tout)).size));
});

test('liens externes : tous dans un nouvel onglet, sur toutes les pages construites', async () => {
  const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
  expect(pages.length).toBeGreaterThan(1);
  for (const f of pages) {
    for (const [a] of (await lire(`${dist}/${f}`)).matchAll(/<a\s[^>]*href="https?:[^>]*>/g)) expect(a, f).toContain('target="_blank"');
  }
});
