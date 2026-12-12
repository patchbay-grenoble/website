import { expect, test } from 'bun:test';
import { AXES } from './axes';

// Valeurs réglées dans le CMS (Réglages > Axes de la carte) : seule la forme est vérifiée, sinon chaque
// changement de libellé casserait la CI
test('axes.json : deux libellés non vides par axe', () => {
  for (const k of ['x', 'y', 'z'] as const) for (const b of ['min', 'max'] as const) expect(AXES[k][b].trim()).not.toBe('');
});
