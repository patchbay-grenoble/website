import { expect, test } from 'bun:test';
import { TYPES_PROFIL } from './types-profil';
import { slugifier } from './adresse';

test('adresse d’un type : minuscules, sans accent, espaces et « · » en tirets, toutes différentes', () => {
  expect(TYPES_PROFIL.map(slugifier)).toEqual(['artiste', 'inge-son', 'photographe', 'videaste', 'graphiste', 'technicien-ne-lumiere', 'autre']);
  expect(new Set(TYPES_PROFIL.map(slugifier)).size).toBe(TYPES_PROFIL.length);
});
