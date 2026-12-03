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

// Chemin SVG de l'enveloppe, dans les coordonnées des points : tracé avec un trait épais aux bouts et angles
// ronds, un point donne un disque, deux points une gélule, trois et plus un polygone arrondi.
// Sert tel quel à la vue 3D (points en pixels à l'écran)
export function cheminPoints(points: Point[]): string {
  const h = enveloppe(points).map((p) => `${+p.x.toFixed(1)} ${+p.y.toFixed(1)}`);
  if (h.length === 1) return `M${h[0]}L${h[0]}`;
  return `M${h.join('L')}${h.length > 2 ? 'Z' : ''}`;
}

// Zone de la carte 2D (viewBox 0 0 100 100, y vers le haut)
export const cheminZone = (points: Point[]): string =>
  cheminPoints(points.map((p) => ({ x: pos(p.x), y: 100 - pos(p.y) })));

// Vue 3D : angle de départ (vue un peu plongeante, comme un nuage de points en 3D classique) et inclinaison
// bornée, de la vue de dessus (-85°) à un peu par-dessous (5°)
export const DEPART_3D = { rx: -25, ry: 35 };
export const incliner = (rx: number) => Math.min(5, Math.max(-85, rx));

// Caméra de la vue 3D : zoom k (borné de 0.5 à 4) et décalage t en pixels. Zoomer d'un facteur f vers le point c
// (pixels depuis l'origine de la boîte) : ce point reste en place à l'écran, t' = c - (c - t) * k' / k
export type Camera = { k: number; tx: number; ty: number };
export function zoomer(cam: Camera, f: number, c: { x: number; y: number }): Camera {
  const k = Math.min(4, Math.max(0.5, cam.k * f));
  const r = k / cam.k;
  return { k, tx: c.x - (c.x - cam.tx) * r, ty: c.y - (c.y - cam.ty) * r };
}
