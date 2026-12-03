import { expect, test } from 'bun:test';
import { artistesDe, projetsDe } from './profils';

const profils = [
  { id: 'p1', data: { title: 'Un' } },
  { id: 'p2', data: { title: 'Deux' } },
];
const projets = [
  { id: 'a', data: { artistes: ['p2', 'p1'] } },
  { id: 'b', data: { artistes: ['p1', 'fantome'] } },
  { id: 'c', data: { artistes: [] as string[] } },
];

test('artistes d’un projet : dans l’ordre du projet', () => {
  expect(artistesDe(projets[0], profils).map((p) => p.id)).toEqual(['p2', 'p1']);
  expect(artistesDe(projets[2], profils)).toEqual([]);
});

test('artiste inconnu (profil renommé ou supprimé) : ignoré et signalé, sans faire échouer le build', () => {
  const avertissements: string[] = [];
  expect(artistesDe(projets[1], profils, (m) => avertissements.push(m)).map((p) => p.id)).toEqual(['p1']);
  expect(avertissements).toHaveLength(1);
  expect(avertissements[0]).toContain('fantome');
  expect(avertissements[0]).toContain('b');
});

test('projets d’un profil : calculés depuis les artistes des projets', () => {
  expect(projetsDe('p1', projets).map((p) => p.id)).toEqual(['a', 'b']);
  expect(projetsDe('p2', projets).map((p) => p.id)).toEqual(['a']);
  expect(projetsDe('inconnu', projets)).toEqual([]);
});
