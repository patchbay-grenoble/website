import { expect, test } from 'bun:test';
import { adresse, adresses } from './adresse';

test('adresse : tirée du Nom, pas du nom du fichier ; nom du fichier si le Nom ne donne rien', () => {
  expect(adresse({ id: 'projet-exemple-a', data: { title: 'IR_live' } })).toBe('ir-live');
  expect(adresse({ id: 'projet-exemple-b', data: { title: 'Ferloch (Live)' } })).toBe('ferloch-live');
  expect(adresse({ id: 'experimental', data: { title: 'Expérimental' } })).toBe('experimental');
  expect(adresse({ id: 'etoiles', data: { title: '★ ★' } })).toBe('etoiles');
});

test('adresses : deux Noms de même adresse ne cassent pas le build, le fichier déjà à cette adresse la garde', () => {
  const a = adresses([
    { id: 'electroacoustique-1', data: { title: 'Electroacoustique' } },
    { id: 'electroacoustique', data: { title: 'Électroacoustique' } },
    { id: 'techno', data: { title: 'Techno' } },
  ]);
  expect(Object.fromEntries(a)).toEqual({ electroacoustique: 'electroacoustique', 'electroacoustique-1': 'electroacoustique-1', techno: 'techno' });
  // Nom de fichier déjà pris par l'adresse d'une autre entrée : suffixe
  const b = adresses([
    { id: 'a', data: { title: 'B' } },
    { id: 'b', data: { title: 'C' } },
    { id: 'c', data: { title: 'B' } },
  ]);
  expect(Object.fromEntries(b)).toEqual({ a: 'b', b: 'c', c: 'c-2' });
  expect(new Set(b.values()).size).toBe(3);
});
