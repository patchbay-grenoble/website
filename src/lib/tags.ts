// Tags des projets : saisis dans le projet (champ `tags`, relation vers la collection tags), le reste est calculé.
// Même logique que lib/profils.ts ; les deux pourront être fusionnés en une fonction commune.
type Entree = { id: string };
type Projet = Entree & { data: { tags: string[] } };

// Un tag sans fichier (supprimé hors du CMS) est ignoré et signalé : le build ne doit pas échouer
export function tagsDe<T extends Entree>(projet: Projet, tags: T[], avertir: (m: string) => void = console.warn): T[] {
  return projet.data.tags.flatMap((id) => {
    const tag = tags.find((t) => t.id === id);
    if (!tag) avertir(`[tags] Projet « ${projet.id} » : tag « ${id} » inconnu, ignoré`);
    return tag ? [tag] : [];
  });
}

export const projetsDuTag = <J extends Projet>(tagId: string, projets: J[]): J[] =>
  projets.filter((p) => p.data.tags.includes(tagId));
