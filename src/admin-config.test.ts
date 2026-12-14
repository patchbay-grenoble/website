import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { TYPES_PROFIL } from './lib/types-profil';
import { https } from './lib/https';

// Une erreur ici casse /admin sans casser le build : Astro ne lit jamais ce fichier.
const racine = new URL('../', import.meta.url).pathname;
const config = Bun.YAML.parse(await Bun.file(`${racine}public/admin/config.yml`).text()) as any;

test('config Sveltia : backend', () => {
  expect(config.backend).toMatchObject({
    name: 'github',
    repo: 'patchbay-grenoble/website',
    branch: 'main',
    skip_ci: true,
    auth_type: 'additions',
    base_url: 'https://sveltia-cms-additions.collectif-patchbay.workers.dev',
  });
});

test('CSP de /admin : autorise le Worker Additions (https et wss)', async () => {
  const page = await Bun.file(`${racine}public/admin/index.html`).text();
  const csp = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] ?? '';
  const connect = csp.split(';').find((d) => d.trim().startsWith('connect-src')) ?? '';
  const hote = new URL(config.backend.base_url).host;
  expect(connect).toContain(`https://${hote}`);
  expect(connect).toContain(`wss://${hote}`);
});

test('config Sveltia : dossiers et fichiers des collections existent', () => {
  for (const c of config.collections) {
    if (c.folder) expect(existsSync(racine + c.folder), c.folder).toBe(true);
    for (const f of c.files ?? []) expect(existsSync(racine + f.file), f.file).toBe(true);
  }
});

const champsProjet = config.collections.find((c: any) => c.name === 'projets').fields as any[];
const champ = (nom: string) => champsProjet.find((f) => f.name === nom);

test('formulaire projet : plus de champ image', () => {
  expect(champ('image')).toBeUndefined();
});

test('présentation : 50 à 250 mots, barre d’outils minimale, pas de mode brut ni de composants', () => {
  const corps = champ('body');
  const [motif] = corps.pattern;
  const re = new RegExp(motif);
  const mots = (n: number) => Array.from({ length: n }, (_, i) => `mot${i}`).join(' ');
  expect(re.test(mots(49))).toBe(false);
  expect(re.test(mots(50))).toBe(true);
  expect(re.test(`${mots(30)}\n\n- ${mots(30)}\n`)).toBe(true);
  expect(re.test(mots(250))).toBe(true);
  expect(re.test(mots(251))).toBe(false);
  expect(corps.buttons).toEqual(['bold', 'italic', 'link', 'bulleted-list', 'numbered-list']);
  expect(corps.editor_components).toEqual([]);
  expect(corps.modes).toEqual(['rich_text']);
});

test('positions : liste d’au moins un point (libellé facultatif, curseurs 0-100), case zone, script du curseur chargé après Sveltia', async () => {
  const positions = champ('positions');
  expect(positions).toMatchObject({ widget: 'list', min: 1, default: [{ x: 50, y: 50, z: 50 }] });
  const sous = (nom: string) => positions.fields.find((f: any) => f.name === nom);
  expect(sous('label')).toMatchObject({ widget: 'string', required: false });
  for (const nom of ['x', 'y', 'z']) expect(sous(nom)).toMatchObject({ widget: 'curseur', axe: nom, min: 0, max: 100, step: 1, default: 50 });
  expect(champ('x')).toBeUndefined();
  expect(champ('y')).toBeUndefined();
  expect(champ('zone')).toMatchObject({ widget: 'boolean', default: false });
  const page = await Bun.file(`${racine}public/admin/index.html`).text();
  expect(page.indexOf('/admin/curseur.js')).toBeGreaterThan(page.indexOf('sveltia-cms.js'));
});

test('curseur : libellés lus dans le dépôt (API GitHub) plutôt que sur le site publié, 0 et 100 sans eux ; valeur entière, défaut 50', async () => {
  let composant: any;
  const g = globalThis as any;
  g.CMS = { registerFieldType: (nom: string, c: any) => { if (nom === 'curseur') composant = c; } };
  g.createClass = (spec: any) => spec;
  g.h = (type: string, props: any, ...enfants: any[]) => ({ type, props, enfants });
  // Le site publié a encore les anciens libellés, le dépôt les nouveaux
  g.fetch = async (url: string) => ({ ok: true, json: async () => ({ z: url === '/axes.json' ? { min: 'ancien', max: 'ancien' } : { min: 'improvisé', max: 'préparé' } }) });
  await import(`${racine}public/admin/curseur.js`);
  let etat: any;
  composant.componentDidMount.call({ setState: (s: any) => { etat = s; } });
  await new Promise((r) => setTimeout(r, 0));
  expect(etat.axes.z).toEqual({ min: 'improvisé', max: 'préparé' });
  const champ = { get: (k: string, d: any) => ({ axe: 'z', min: 0, max: 100, step: 1, default: 50 } as any)[k] ?? d };
  const recus: number[] = [];
  const rendu = (value: any, axes: any) => composant.render.call({ props: { field: champ, value, onChange: (v: number) => recus.push(v), forID: 'z' }, state: { axes } });
  const [gauche, curseur, droite, sortie] = rendu(undefined, { z: { min: 'improvisé', max: 'préparé' } }).enfants;
  expect([gauche.enfants[0], droite.enfants[0]]).toEqual(['improvisé', 'préparé']);
  expect(curseur.props).toMatchObject({ id: 'z', type: 'range', min: 0, max: 100, step: 1, value: 50 });
  expect(sortie.enfants).toEqual([50]);
  curseur.props.onChange({ target: { value: '72' } });
  expect(recus).toEqual([72]);
  const sans = rendu(18, null).enfants;
  expect([sans[0].enfants[0], sans[2].enfants[0], sans[1].props.value]).toEqual(['0', '100', 18]);
});

test('profils : collection avec types multiples et présentation bornée comme les projets ; artistes choisis dans le projet', () => {
  const profils = config.collections.find((c: any) => c.name === 'profils');
  expect(profils).toMatchObject({ folder: 'src/content/profils', create: true });
  const f = (nom: string) => profils.fields.find((x: any) => x.name === nom);
  // Présentation juste après la phrase de présentation dans le formulaire
  expect(profils.fields.map((x: any) => x.name)).toEqual(['title', 'types', 'tagline', 'body', 'links']);
  expect(f('title')).toMatchObject({ widget: 'string' });
  expect(f('types')).toMatchObject({
    widget: 'select',
    multiple: true,
    min: 1,
    // Même liste que le schéma de contenu, sinon un type choisi dans le CMS ferait échouer le build
    options: [...TYPES_PROFIL],
  });
  const { pattern, buttons, editor_components, modes } = champ('body');
  expect(f('body')).toMatchObject({ widget: 'markdown', pattern, buttons, editor_components, modes });
  expect(champ('artistes')).toMatchObject({ widget: 'relation', collection: 'profils', multiple: true, required: false, value_field: '{{slug}}' });
});

test('tags : collection de petits fichiers YAML, relation multiple sur les projets, slugs sans accents', () => {
  const tags = config.collections.find((c: any) => c.name === 'tags');
  expect(tags).toMatchObject({ folder: 'src/content/tags', create: true, format: 'yml', label_singular: 'Tag' });
  expect(tags.fields.map((f: any) => f.name)).toEqual(['title']);
  expect(champ('tags')).toMatchObject({ widget: 'relation', collection: 'tags', multiple: true, required: false, value_field: '{{slug}}' });
  expect(config.slug).toMatchObject({ clean_accents: true });
});

test('formulaire projet : présentation juste après le nom, une phrase de présentation par position ; curseurs titrés Axe 1, 2 et 3', () => {
  const noms = champsProjet.map((f) => f.name);
  expect(noms.indexOf('body')).toBe(noms.indexOf('title') + 1);
  expect(noms).not.toContain('tagline');
  expect(champ('positions').fields.map((f: any) => f.name)).toEqual(['label', 'tagline', 'x', 'y', 'z']);
  const sous = (nom: string) => champ('positions').fields.find((f: any) => f.name === nom);
  expect(sous('x').label).toBe('Axe 1 (horizontal)');
  expect(sous('y').label).toBe('Axe 2 (vertical)');
  expect(sous('z').label).toBe('Axe 3 (3D)');
});

test('formulaire projet : le champ des artistes s’appelle « Artistes », comme sur le site', () => {
  expect(champ('artistes').label).toBe('Artistes');
});

test('réglages : « Axes de la carte » (src/data/axes.json), min et max pour x, y et z', () => {
  const reglages = config.collections.find((c: any) => c.name === 'reglages');
  const axes = reglages.files.find((f: any) => f.name === 'axes');
  expect(axes).toMatchObject({ label: 'Axes de la carte', file: 'src/data/axes.json' });
  for (const k of ['x', 'y', 'z']) {
    const a = axes.fields.find((f: any) => f.name === k);
    expect(a.widget, k).toBe('object');
    expect(a.fields.map((f: any) => f.name), k).toEqual(['min', 'max']);
  }
});

test('liens : adresse complète en https exigée partout (« snd.click/btqn » sans https:// a cassé la CI)', () => {
  const col = (n: string) => config.collections.find((c: any) => c.name === n);
  const sous = (f: any[], n: string) => f.find((x: any) => x.name === n);
  const site = col('reglages').files.find((f: any) => f.name === 'site').fields;
  const champs = [
    sous(sous(col('projets').fields, 'links').fields, 'url'),
    sous(sous(col('projets').fields, 'flux').fields, 'url'),
    sous(sous(col('profils').fields, 'links').fields, 'url'),
    sous(col('evenements').fields, 'link'),
    sous(site, 'instagram'),
    sous(site, 'bandcamp'),
  ];
  for (const c of champs) expect(c.pattern, c.name).toEqual(champs[0].pattern);
  const re = new RegExp(champs[0].pattern[0]);
  for (const v of ['snd.click/btqn', 'http://a.fr', 'https://localhost', 'https://a.fr x', ' https://a.fr']) expect(re.test(v), v).toBe(false);
  for (const v of ['https://snd.click/btqn', 'https://www.instagram.com/x?y=1#z', '']) expect(re.test(v), v).toBe(true);
  // Rien d'accepté par le CMS que le schéma du site refuse (« https://a.bandcamp.com. » passait le CMS et cassait le build)
  const cas = [
    'https://foo.bandcamp.com', 'https://foo.bandcamp.com.', 'https://www.instagram.com/p/x/?a=1==&b=2#z', 'https://café.fr',
    'https://192.168.1.10/x', 'https://example.com:8443/x', 'https://a_b.example.com', 'https://user@example.com',
    'https://example.c', 'https://-a.example.com', 'https://a-.example.com', 'https://xn--caf-dma.fr', 'https://youtu.be/abc',
  ];
  for (const v of cas) if (re.test(v)) expect(https.safeParse(v).success, v).toBe(true);
  for (const v of ['https://foo.bandcamp.com.', 'https://192.168.1.10/x', 'https://a_b.example.com', 'https://example.c']) expect(re.test(v), v).toBe(false);
  for (const v of ['https://foo.bandcamp.com', 'https://café.fr', 'https://example.com:8443/x']) expect(re.test(v), v).toBe(true);
});

test('liens dans le markdown : https://, mailto: ou section de l’accueil (/#agenda) ; « [Pentachrome Wave](pentachromewave.com) », « #agendaa » ou « /nulle-part/ » cassent la CI', () => {
  const champs = config.collections
    .flatMap((c: any) => [...(c.fields ?? []), ...(c.files ?? []).flatMap((f: any) => f.fields)])
    .filter((f: any) => f.widget === 'markdown');
  expect(champs.length).toBe(5);
  const details = config.collections.find((c: any) => c.name === 'reglages').files.find((f: any) => f.name === 'collectif-details').fields[0];
  // 60 mots : dans les bornes des présentations (50 à 250)
  const texte = (lien: string) => `${Array.from({ length: 60 }, (_, i) => `mot${i}`).join(' ')} [lien](${lien}) fin`;
  for (const c of champs) {
    const re = new RegExp(c.pattern?.[0]);
    for (const v of ['pentachromewave.com', 'www.a.fr', 'http://a.fr', '<a.fr>', '#agenda', '/#agendaa', '/profils/', '/nulle-part/']) {
      expect(re.test(texte(v)), `${c.label} ${v}`).toBe(false);
    }
    for (const v of ['https://a.fr', '<https://a.fr/a b>', 'mailto:a@b.fr', '/#agenda', '/#contact', '/#carte "La carte"']) {
      expect(re.test(texte(v)), `${c.label} ${v}`).toBe(true);
    }
    // Titres : leur id se répète d'un texte à l'autre sur l'accueil (html-validate) ; « En savoir plus » en garde,
    // sauf le nom d'une section de la page. Un hashtag en début de ligne n'est pas un titre
    const titre = (t: string) => `${texte('https://a.fr')}\n\n${t}\n\nsuite`;
    expect(re.test(titre('#techno en live')), `${c.label} hashtag`).toBe(true);
    expect(re.test(titre('### Agenda')), `${c.label} ### Agenda`).toBe(false);
    expect(re.test(titre('### Programme')), `${c.label} ### Programme`).toBe(c === details);
  }
});

test('noms uniques dans le CMS (projets, profils, tags) : deux entrées de même Nom auraient la même adresse', () => {
  for (const n of ['projets', 'profils', 'tags']) {
    const c = config.collections.find((x: any) => x.name === n);
    expect(c.fields.find((f: any) => f.name === 'title').unique, n).toBe(true);
  }
});

test('agenda : mêmes types dans le CMS et le schéma de contenu, sinon un type choisi dans le CMS fait échouer le build', async () => {
  const schema = await Bun.file(`${racine}src/content.config.ts`).text();
  const types = [...schema.match(/type: z\.enum\(\[([^\]]+)\]/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const evenements = config.collections.find((c: any) => c.name === 'evenements');
  expect(evenements.fields.find((f: any) => f.name === 'type').options).toEqual(types);
  expect(types).toContain('Jam');
});

test('réglages : textes du collectif (accueil et « En savoir plus ») en markdown seul, fichiers présents', () => {
  const reglages = config.collections.find((c: any) => c.name === 'reglages');
  for (const nom of ['collectif', 'collectif-details']) {
    const f = reglages.files.find((x: any) => x.name === nom);
    expect(existsSync(`${racine}${f.file}`), nom).toBe(true);
    expect(f.fields.map((x: any) => x.name), nom).toEqual(['body']);
  }
});
