import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { titresVides } from './src/lib/titres-vides.ts';
import { liensExternes } from './src/lib/liens-externes.ts';

export default defineConfig({
  markdown: { processor: satteri({ hastPlugins: [titresVides, liensExternes] }) },
  // Deux pages à la même adresse : erreur, pas une page écrasée en silence (deux Noms de même adresse sont départagés dans lib/adresse.ts)
  prerenderConflictBehavior: 'error',
});
