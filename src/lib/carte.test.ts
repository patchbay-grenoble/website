import { expect, test } from 'bun:test';
import { cheminZone, enveloppe, pos } from './carte';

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
