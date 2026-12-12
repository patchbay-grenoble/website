// Segment d'adresse tiré d'un nom : « Technicien·ne lumière » donne « technicien-ne-lumiere »
export const slugifier = (t: string): string =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Adresse d'un projet, d'un profil ou d'un tag (/projets/<adresse>/, #fiche-<adresse>) : suit le champ Nom, pas le nom du
// fichier fixé à la création ; les relations (artistes, tags) gardent le nom du fichier. Nom sans lettre ni chiffre :
// nom du fichier. Deux noms donnant la même adresse arrêtent le build (prerenderConflictBehavior dans astro.config)
export const adresse = (e: { id: string; data: { title: string } }): string => slugifier(e.data.title) || e.id;
