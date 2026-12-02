// Géométrie de la carte : positions 0-100 des projets vers les coordonnées affichées
export type Point = { x: number; y: number };

// 0-100 ramené à 4-96 % pour que les points du bord restent lisibles et cliquables
export const pos = (v: number) => 4 + v * 0.92;

const egal = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const croix = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

// Enveloppe convexe (chaîne monotone d'Andrew) : les sommets qui délimitent la zone d'un projet
export function enveloppe(points: Point[]): Point[] {
  const tri = [...points]
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .filter((p, i, t) => i === 0 || !egal(p, t[i - 1]));
  if (tri.length < 3) return tri;
  const demi = (liste: Point[]) => {
    const h: Point[] = [];
    for (const p of liste) {
      while (h.length >= 2 && croix(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...demi(tri), ...demi([...tri].reverse())];
}

// Chemin SVG (viewBox 0 0 100 100, y vers le haut) : tracé avec un trait épais aux bouts et angles ronds,
// un point donne un disque, deux points une gélule, trois et plus un polygone arrondi
export function cheminZone(points: Point[]): string {
  const h = enveloppe(points).map((p) => `${+pos(p.x).toFixed(2)} ${+(100 - pos(p.y)).toFixed(2)}`);
  if (h.length === 1) return `M${h[0]}L${h[0]}`;
  return `M${h.join('L')}${h.length > 2 ? 'Z' : ''}`;
}
