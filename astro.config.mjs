import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { titresVides } from './src/lib/titres-vides.ts';

export default defineConfig({
  markdown: { processor: satteri({ hastPlugins: [titresVides] }) },
  // Deux pages à la même adresse (deux projets, profils ou tags de même nom, voir lib/adresse.ts) : erreur, pas une page écrasée en silence
  prerenderConflictBehavior: 'error',
});
