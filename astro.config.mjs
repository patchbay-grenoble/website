import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { titresVides } from './src/lib/titres-vides.ts';

export default defineConfig({
  markdown: { processor: satteri({ hastPlugins: [titresVides] }) },
});
