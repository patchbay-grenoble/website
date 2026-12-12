// Phrases de présentation d'un projet : une par position (facette du projet). Sans doublon, chacune avec les
// libellés des positions qui la partagent (« live ambient, set club »)
type Position = { label?: string; tagline?: string };

export function phrases(positions: Position[]): { tagline: string; labels: string[] }[] {
  const m = new Map<string, string[]>();
  for (const q of positions) {
    const t = q.tagline?.trim();
    if (!t) continue;
    const l = q.label?.trim();
    m.set(t, [...(m.get(t) ?? []), ...(l ? [l] : [])]);
  }
  return [...m].map(([tagline, labels]) => ({ tagline, labels }));
}

// Résumé sur une ligne (listes de projets, description de la page)
export const resume = (positions: Position[]): string | undefined =>
  phrases(positions).map((x) => x.tagline).join(' · ') || undefined;
