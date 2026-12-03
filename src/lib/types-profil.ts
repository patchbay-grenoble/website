// Types de profil, partagés par le schéma de contenu et le test de la config du CMS (champ `types`) :
// ajouter un type ici ET dans public/admin/config.yml, le test vérifie qu'ils restent identiques
export const TYPES_PROFIL = ['Artiste', 'Ingé son', 'Photographe', 'Vidéaste', 'Graphiste', 'Technicien·ne lumière', 'Autre'] as const;

// Adresse de la page d'un type (/types/<slug>/) : « Technicien·ne lumière » donne « technicien-ne-lumiere »
export const slugType = (t: string): string =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
