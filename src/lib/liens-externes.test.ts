import { expect, test } from 'bun:test';
import { markdownToHtml } from 'satteri';
import { liensExternes } from './liens-externes';

test('liens du markdown vers un autre site : nouvel onglet ; liens internes et e-mails : inchangés', () => {
  const html = markdownToHtml('[a](https://a.fr/x) [b](http://b.fr) [c](/projets/x/) [d](#agenda) [e](mailto:x@y.fr)', { hastPlugins: [liensExternes] }).html;
  expect(html).toContain('<a href="https://a.fr/x" target="_blank">a</a>');
  expect(html).toContain('<a href="http://b.fr" target="_blank">b</a>');
  expect(html).toContain('<a href="/projets/x/">c</a>');
  expect(html).toContain('<a href="#agenda">d</a>');
  expect(html).toContain('<a href="mailto:x@y.fr">e</a>');
});
