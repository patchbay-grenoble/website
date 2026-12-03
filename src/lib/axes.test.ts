import { expect, test } from 'bun:test';
import { AXES } from './axes';

test('libellés par défaut des trois axes', () => {
  expect(AXES).toEqual({
    x: { min: 'expérimental', max: 'dansant' },
    y: { min: 'dark', max: 'chill' },
    z: { min: 'bas', max: 'haut' },
  });
});
