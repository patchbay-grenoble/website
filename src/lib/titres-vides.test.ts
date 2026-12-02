import { expect, test } from 'bun:test';
import { markdownToHtml } from 'satteri';
import { titresVides } from './titres-vides';

// Même processeur Markdown qu'Astro (Sätteri), sur ce que l'éditeur du CMS a réellement produit
const rendu = (md: string) => markdownToHtml(md, { hastPlugins: [titresVides] }).html;

test('retire les titres sans texte, garde les autres', () => {
  const html = rendu('###### ok\n\n###### \n\n##  \n\n> #### \n\n### *mis en avant*\n\nfin\n');
  expect(html).not.toMatch(/<h[1-6][^>]*>\s*<\/h[1-6]>/);
  expect(html).toContain('<h6>ok</h6>');
  expect(html).toContain('<h3><em>mis en avant</em></h3>');
  expect(html).toContain('<p>fin</p>');
});
