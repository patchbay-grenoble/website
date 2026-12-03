import { expect, test } from 'bun:test';
import { slugType, TYPES_PROFIL } from './types-profil';

test('adresse d’un type : minuscules, sans accent, espaces et « · » en tirets, toutes différentes', () => {
  expect(TYPES_PROFIL.map(slugType)).toEqual(['artiste', 'inge-son', 'photographe', 'videaste', 'graphiste', 'technicien-ne-lumiere', 'autre']);
  expect(new Set(TYPES_PROFIL.map(slugType)).size).toBe(TYPES_PROFIL.length);
});
