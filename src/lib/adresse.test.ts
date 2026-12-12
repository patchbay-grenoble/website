import { expect, test } from 'bun:test';
import { adresse } from './adresse';

test('adresse : tirée du Nom, pas du nom du fichier ; nom du fichier si le Nom ne donne rien', () => {
  expect(adresse({ id: 'projet-exemple-a', data: { title: 'IR_live' } })).toBe('ir-live');
  expect(adresse({ id: 'projet-exemple-b', data: { title: 'Ferloch (Live)' } })).toBe('ferloch-live');
  expect(adresse({ id: 'experimental', data: { title: 'Expérimental' } })).toBe('experimental');
  expect(adresse({ id: 'etoiles', data: { title: '★ ★' } })).toBe('etoiles');
});
