// Segment d'adresse tiré d'un nom : « Technicien·ne lumière » donne « technicien-ne-lumiere »
export const slugifier = (t: string): string =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Entree = { id: string; data: { title: string } };

// Adresse tirée du Nom d'un projet, d'un profil ou d'un tag : suit le champ Nom, pas le nom du fichier fixé à la
// création ; les relations (artistes, tags) gardent le nom du fichier. Nom sans lettre ni chiffre : nom du fichier
export const adresse = (e: Entree): string => slugifier(e.data.title) || e.id;

// Adresses de toute une collection (/projets/<adresse>/, #fiche-<adresse>). Deux Noms de même adresse
// (« Électroacoustique » et « Electroacoustique ») arrêteraient le build : l'entrée dont le fichier porte déjà cette
// adresse la garde (sinon la première par nom de fichier), les autres prennent leur nom de fichier
export const adresses = (liste: Entree[]): Map<string, string> => {
  const prises = new Set<string>();
  const res = new Map<string, string>();
  const autres: Entree[] = [];
  const ordre = [...liste].sort((a, b) => Number(adresse(a) !== a.id) - Number(adresse(b) !== b.id) || a.id.localeCompare(b.id));
  for (const e of ordre) {
    const a = adresse(e);
    if (prises.has(a)) autres.push(e);
    else prises.add(a), res.set(e.id, a);
  }
  for (const e of autres) {
    let a = e.id;
    for (let n = 2; prises.has(a); n++) a = `${e.id}-${n}`;
    prises.add(a), res.set(e.id, a);
  }
  return res;
};
