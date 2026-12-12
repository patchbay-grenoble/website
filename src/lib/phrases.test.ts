import { expect, test } from 'bun:test';
import { phrases, resume } from './phrases';

test('phrases : une par texte, avec les libellés qui la partagent, vides ignorées', () => {
  const p = [
    { label: 'live ambient', tagline: 'Nappes' },
    { label: 'set club', tagline: ' Nappes ' },
    { label: '', tagline: 'Techno' },
    { label: 'sans phrase', tagline: '' },
    { label: 'sans phrase non plus' },
  ];
  expect(phrases(p)).toEqual([
    { tagline: 'Nappes', labels: ['live ambient', 'set club'] },
    { tagline: 'Techno', labels: [] },
  ]);
  expect(resume(p)).toBe('Nappes · Techno');
  expect(resume([{ label: 'x' }])).toBeUndefined();
});
