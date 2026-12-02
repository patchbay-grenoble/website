import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TYPES_PROFIL } from './lib/types-profil';

const projets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projets' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string().optional(),
    // Une ou plusieurs places sur la carte : x = expérimental (0) vers dansant (100), y = dark (0) vers chill (100)
    positions: z
      .array(z.object({ label: z.string().optional(), x: z.number().min(0).max(100), y: z.number().min(0).max(100) }))
      .min(1),
    // Relie les positions du projet par une zone sur la carte
    zone: z.boolean().default(false),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
    // Identifiants (noms de fichier) des profils membres du projet ; un profil disparu est ignoré (voir lib/profils.ts)
    membres: z.array(z.string()).default([]),
    // Profils ou flux à suivre automatiquement (YouTube, SoundCloud, Mixcloud, Mastodon, blog…)
    flux: z.array(z.object({ url: z.string() })).default([]),
  }),
});

const profils = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/profils' }),
  schema: z.object({
    title: z.string(),
    types: z.array(z.enum(TYPES_PROFIL)).min(1),
    tagline: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  }),
});

const evenements = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/evenements' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
    dateText: z.string().optional(),
    type: z.enum(['Concert', 'Happening', 'Atelier', 'Session vidéo', 'Radio', 'Autre']).default('Concert'),
    lieu: z.string().optional(),
    statut: z.enum(['Confirmé', 'À confirmer']).default('À confirmer'),
    link: z.string().optional(),
  }),
});

export const collections = { projets, profils, evenements };
