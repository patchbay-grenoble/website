// Lien profils <-> projets : saisi seulement dans le projet (champ `artistes`), le reste est calculé
type Entree = { id: string };
type Projet = Entree & { data: { artistes: string[] } };

// Un artiste sans profil (renommé ou supprimé) est ignoré et signalé : le build ne doit pas échouer,
// sinon la publication depuis le CMS serait bloquée
export function artistesDe<P extends Entree>(projet: Projet, profils: P[], avertir: (m: string) => void = console.warn): P[] {
  return projet.data.artistes.flatMap((id) => {
    const profil = profils.find((p) => p.id === id);
    if (!profil) avertir(`[profils] Projet « ${projet.id} » : artiste « ${id} » sans profil, ignoré`);
    return profil ? [profil] : [];
  });
}

export const projetsDe = <J extends Projet>(profilId: string, projets: J[]): J[] =>
  projets.filter((p) => p.data.artistes.includes(profilId));
