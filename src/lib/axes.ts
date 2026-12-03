// Libellés des extrémités des axes, modifiables dans le CMS (Réglages > Axes de la carte).
// Les données des projets gardent des noms neutres (x, y, z) : renommer un axe ne les touche pas.
import axes from '../data/axes.json';

export type Axe = { min: string; max: string };
export type Axes = { x: Axe; y: Axe; z: Axe };
export const AXES: Axes = axes;

// Une ligne neutre par axe plutôt qu'une phrase (« de l'expérimental au dansant ») qui casse quand un libellé change
