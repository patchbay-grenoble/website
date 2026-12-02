import { defineHastPlugin } from 'satteri';

// Un titre créé puis vidé dans l'éditeur du CMS donne `<h6 id=""></h6>`, refusé par html-validate :
// la CI échoue et la publication est bloquée. On retire ces titres au rendu du markdown (Sätteri).
export const titresVides = defineHastPlugin({
  name: 'titres-vides',
  element: {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    visit(node, ctx) {
      if (!ctx.textContent(node).trim()) ctx.removeNode(node);
    },
  },
});
