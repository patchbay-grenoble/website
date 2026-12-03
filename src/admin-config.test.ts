import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { TYPES_PROFIL } from './lib/types-profil';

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
  expect(positions).toMatchObject({ widget: 'list', min: 1, default: [{ x: 50, y: 50 }] });
  const sous = (nom: string) => positions.fields.find((f: any) => f.name === nom);
  expect(sous('label')).toMatchObject({ widget: 'string', required: false });
  for (const nom of ['x', 'y']) expect(sous(nom)).toMatchObject({ widget: 'curseur', min: 0, max: 100, step: 1, default: 50 });
  expect(champ('x')).toBeUndefined();
  expect(champ('y')).toBeUndefined();
  expect(champ('zone')).toMatchObject({ widget: 'boolean', default: false });
  const page = await Bun.file(`${racine}public/admin/index.html`).text();
  expect(page.indexOf('/admin/curseur.js')).toBeGreaterThan(page.indexOf('sveltia-cms.js'));
});

test('curseur : affiche la valeur, renvoie un entier, retombe sur la valeur par défaut', async () => {
  let composant: any;
  const g = globalThis as any;
  g.CMS = { registerFieldType: (nom: string, c: any) => { if (nom === 'curseur') composant = c; } };
  g.createClass = (spec: any) => spec;
  g.h = (type: string, props: any, ...enfants: any[]) => ({ type, props, enfants });
  await import(`${racine}public/admin/curseur.js`);
  const champ = { get: (k: string, d: any) => ({ min: 0, max: 100, step: 1, default: 50 } as any)[k] ?? d };
  const recus: number[] = [];
  const rendu = (value: any) => composant.render.call({ props: { field: champ, value, onChange: (v: number) => recus.push(v), forID: 'x' } });
  const [curseur, sortie] = rendu(undefined).enfants;
  expect(curseur.props).toMatchObject({ id: 'x', type: 'range', min: 0, max: 100, step: 1, value: 50 });
  expect(sortie.enfants).toEqual([50]);
  curseur.props.onChange({ target: { value: '72' } });
  expect(recus).toEqual([72]);
  expect(rendu(18).enfants[0].props.value).toBe(18);
});

test('profils : collection avec types multiples et présentation bornée comme les projets ; artistes choisis dans le projet', () => {
  const profils = config.collections.find((c: any) => c.name === 'profils');
  expect(profils).toMatchObject({ folder: 'src/content/profils', create: true });
  const f = (nom: string) => profils.fields.find((x: any) => x.name === nom);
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

test('formulaire projet : présentation juste après la phrase de présentation ; axes notés « ←→ »', () => {
  const noms = champsProjet.map((f) => f.name);
  expect(noms.indexOf('body')).toBe(noms.indexOf('tagline') + 1);
  const sous = (nom: string) => champ('positions').fields.find((f: any) => f.name === nom);
  expect(sous('x').label).toBe('Expérimental ←→ dansant');
  expect(sous('y').label).toBe('Dark ←→ chill');
});

test('formulaire projet : le champ des artistes s’appelle « Artistes », comme sur le site', () => {
  expect(champ('artistes').label).toBe('Artistes');
});
