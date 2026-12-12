import { defineHastPlugin } from 'satteri';

// Liens vers un autre site saisis dans les textes du CMS (projets, profils, événements) : nouvel onglet, comme les
// liens des composants ; le test « liens externes » de single-page.test.ts vérifie tout le site construit
export const liensExternes = defineHastPlugin({
  name: 'liens-externes',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      if (/^https?:\/\//i.test(String(node.properties?.href ?? ''))) ctx.setProperty(node, 'target', '_blank');
    },
  },
});
