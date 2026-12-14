import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TYPES_PROFIL } from './lib/types-profil';

// Liens : adresse complète en https, comme exigé par le CMS ; sans https://, « snd.click/x » deviendrait un lien interne
const https = z.url({ protocol: /^https$/, hostname: z.regexes.domain, error: 'Adresse complète commençant par https://' });

// Champ facultatif vidé dans le CMS : Sveltia écrit '' au lieu de l'omettre. Lu comme absent, sinon « link: '' » casse
// le build (pas une adresse https), « dateText: '' » remplace la date par du vide et « tagline: '' » vide la description
const sansVides = (v: unknown) =>
  v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '')) : v;

const projets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projets' }),
  schema: z.preprocess(sansVides, z
    .object({
      title: z.string(),
      // Ancien emplacement de la phrase de présentation (une par projet, avant le 12/12/2026) : reportée sur les
      // positions qui n'en ont pas, pour ne rien perdre d'une fiche enregistrée par un /admin resté ouvert
      tagline: z.string().optional(),
      // Une ou plusieurs places sur la carte (axes nommés dans src/data/axes.json), chacune avec sa phrase
      positions: z
        .array(
          z.object({
            label: z.string().optional(),
            tagline: z.string().optional(),
            x: z.number().min(0).max(100),
            y: z.number().min(0).max(100),
            // Hauteur dans la vue 3D et couleur du point ; 50 pour les positions saisies avant l'axe
            z: z.number().min(0).max(100).default(50),
          }),
        )
        .min(1),
      // Relie les positions du projet par une zone sur la carte
      zone: z.boolean().default(false),
      links: z.array(z.object({ label: z.string(), url: https })).default([]),
      // Identifiants (noms de fichier) des profils des artistes du projet ; un profil disparu est ignoré (voir lib/profils.ts)
      artistes: z.array(z.string()).default([]),
      // Identifiants des tags du projet (collection tags) ; un tag disparu est ignoré (voir lib/tags.ts)
      tags: z.array(z.string()).default([]),
      // Profils ou flux à suivre automatiquement (YouTube, SoundCloud, Mixcloud, Mastodon, blog…)
      flux: z.array(z.object({ url: https })).default([]),
    })
    // Phrase de l'ancien emplacement reportée sur les positions sans phrase
    .transform(({ tagline, ...p }) => ({
      ...p,
      positions: p.positions.map((q) => ({ ...q, tagline: q.tagline?.trim() || tagline })),
    }))),
});

const profils = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/profils' }),
  schema: z.preprocess(sansVides, z.object({
    title: z.string(),
    types: z.array(z.enum(TYPES_PROFIL)).min(1),
    tagline: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: https })).default([]),
  })),
});

// Un petit fichier YAML par tag, créé depuis le projet dans le CMS (bouton « Ajouter un tag » du champ relation)
const tags = defineCollection({
  loader: glob({ pattern: '**/*.yml', base: './src/content/tags' }),
  schema: z.preprocess(sansVides, z.object({ title: z.string() })),
});

const evenements = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/evenements' }),
  schema: z.preprocess(sansVides, z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
    dateText: z.string().optional(),
    type: z.enum(['Concert', 'Happening', 'Jam', 'Atelier', 'Session vidéo', 'Radio', 'Autre']).default('Concert'),
    lieu: z.string().optional(),
    statut: z.enum(['Confirmé', 'À confirmer']).default('À confirmer'),
    link: https.optional(),
  })),
});

export const collections = { projets, profils, tags, evenements };
