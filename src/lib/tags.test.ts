import { expect, test } from 'bun:test';
import { projetsDuTag, tagsDe } from './tags';

const tags = [
  { id: 'ambient', data: { title: 'Ambient' } },
  { id: 'techno', data: { title: 'Techno' } },
];
const projets = [
  { id: 'a', data: { tags: ['techno', 'ambient'] } },
  { id: 'b', data: { tags: ['ambient', 'disparu'] } },
  { id: 'c', data: { tags: [] as string[] } },
];

test('tags d’un projet : dans l’ordre du projet', () => {
  expect(tagsDe(projets[0], tags).map((t) => t.id)).toEqual(['techno', 'ambient']);
  expect(tagsDe(projets[2], tags)).toEqual([]);
});

test('tag inconnu (supprimé) : ignoré et signalé, sans faire échouer le build', () => {
  const avertissements: string[] = [];
  expect(tagsDe(projets[1], tags, (m) => avertissements.push(m)).map((t) => t.id)).toEqual(['ambient']);
  expect(avertissements).toHaveLength(1);
  expect(avertissements[0]).toContain('disparu');
  expect(avertissements[0]).toContain('b');
});

test('projets d’un tag', () => {
  expect(projetsDuTag('ambient', projets).map((p) => p.id)).toEqual(['a', 'b']);
  expect(projetsDuTag('techno', projets).map((p) => p.id)).toEqual(['a']);
  expect(projetsDuTag('inutilise', projets)).toEqual([]);
});
