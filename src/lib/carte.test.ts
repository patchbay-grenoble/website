import { expect, test } from 'bun:test';
import { cheminPoints, cheminZone, DEPART_3D, enveloppe, incliner, pos, zoomer } from './carte';

test('pos : 0-100 ramené à 4-96 %', () => {
  expect(pos(0)).toBe(4);
  expect(pos(100)).toBe(96);
  expect(pos(50)).toBe(50);
});

test('enveloppe convexe : coins seulement, sans doublon ni point intérieur', () => {
  const carre = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  const h = enveloppe([...carre, { x: 5, y: 5 }, { x: 10, y: 0 }]);
  expect(h).toHaveLength(4);
  expect(new Set(h.map((p) => `${p.x},${p.y}`))).toEqual(new Set(carre.map((p) => `${p.x},${p.y}`)));
});

test('enveloppe : points alignés réduits aux extrémités, un point seul conservé', () => {
  expect(enveloppe([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 }])).toEqual([{ x: 0, y: 0 }, { x: 10, y: 10 }]);
  expect(enveloppe([{ x: 3, y: 4 }])).toEqual([{ x: 3, y: 4 }]);
});

test('chemin de la zone (viewBox 0 0 100 100, y vers le haut) : point, segment, polygone fermé', () => {
  expect(cheminZone([{ x: 50, y: 50 }])).toBe('M50 50L50 50');
  expect(cheminZone([{ x: 0, y: 0 }, { x: 100, y: 100 }])).toBe('M4 96L96 4');
  expect(cheminZone([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }, { x: 50, y: 20 }])).toMatch(/^M[\d. L]+Z$/);
  expect(cheminZone([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }, { x: 50, y: 20 }]).match(/[ML]/g)).toHaveLength(3);
});

test('vue 3D : angle de départ et inclinaison bornée de la vue de dessus (-85°) à un peu par-dessous (5°)', () => {
  expect(DEPART_3D).toEqual({ rx: -25, ry: 35 });
  expect(incliner(-100)).toBe(-85);
  expect(incliner(20)).toBe(5);
  expect(incliner(-30)).toBe(-30);
});

test('zoom de la vue 3D : le point visé reste en place, zoom borné de 0.5 à 4', () => {
  const c = { x: 100, y: 50 };
  const cam = zoomer({ k: 1, tx: 0, ty: 0 }, 2, c);
  expect(cam).toEqual({ k: 2, tx: -100, ty: -50 });
  // Le point de la boîte qui était sous c (v = (c - t) / k) y est encore : t' + k' v = c
  expect(cam.tx + cam.k * 100).toBe(c.x);
  expect(zoomer({ k: 4, tx: 10, ty: 20 }, 2, c)).toEqual({ k: 4, tx: 10, ty: 20 });
  expect(zoomer({ k: 0.5, tx: 0, ty: 0 }, 0.5, c).k).toBe(0.5);
});

test('zone en coordonnées d’écran (vue 3D) : mêmes formes que la zone 2D, sans conversion', () => {
  expect(cheminPoints([{ x: 10.04, y: 20 }])).toBe('M10 20L10 20');
  expect(cheminPoints([{ x: 0, y: 0 }, { x: 100, y: 50 }])).toBe('M0 0L100 50');
  expect(cheminPoints([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }, { x: 50, y: 20 }])).toMatch(/^M[\d. L]+Z$/);
});
