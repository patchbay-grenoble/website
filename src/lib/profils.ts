// Lien profils <-> projets : saisi seulement dans le projet (champ `membres`), le reste est calculé
type Entree = { id: string };
type Projet = Entree & { data: { membres: string[] } };

// Un membre sans profil (renommé ou supprimé) est ignoré et signalé : le build ne doit pas échouer,
// sinon la publication depuis le CMS serait bloquée
export function membresDe<P extends Entree>(projet: Projet, profils: P[], avertir: (m: string) => void = console.warn): P[] {
  return projet.data.membres.flatMap((id) => {
    const profil = profils.find((p) => p.id === id);
    if (!profil) avertir(`[profils] Projet « ${projet.id} » : membre « ${id} » sans profil, ignoré`);
    return profil ? [profil] : [];
  });
}

export const projetsDe = <J extends Projet>(profilId: string, projets: J[]): J[] =>
  projets.filter((p) => p.data.membres.includes(profilId));
