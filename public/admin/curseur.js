// Curseur pour les nombres bornés (axes de la carte) : Sveltia n'en propose pas en standard.
// `h` et `createClass` sont fournis par Sveltia (compatibilité Decap CMS), sans React à charger.
// Les libellés des extrémités viennent de src/data/axes.json (Réglages > Axes de la carte) ; l'option `axe` du champ
// (x, y ou z) dit lequel afficher. Sans eux : 0 et 100.
// Lus dans le dépôt via l'API GitHub (sans connexion : 60 requêtes par heure, réponse gardée 60 s) pour suivre un
// changement de libellé sans attendre la publication du site ; à défaut, /axes.json du site publié (cache de 10 min).
// Relus à chaque formulaire ouvert, au plus toutes les 30 s.
const DEPOT = 'https://api.github.com/repos/patchbay-grenoble/website/contents/src/data/axes.json?ref=main';
const json = (r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))));
let axes = null;
let chargement = null;
let depuis = 0;
const charger = () => {
  if (Date.now() - depuis > 30000) {
    depuis = Date.now();
    chargement = fetch(DEPOT, { headers: { Accept: 'application/vnd.github.raw+json' } })
      .then(json)
      .catch(() => fetch('/axes.json').then(json))
      .then((a) => { axes = a; })
      .catch(() => {});
  }
  return chargement;
};

CMS.registerFieldType(
  'curseur',
  createClass({
    getInitialState() {
      return { axes };
    },
    componentDidMount() {
      charger().then(() => { if (!this.demonte) this.setState({ axes }); });
    },
    componentWillUnmount() {
      this.demonte = true;
    },
    render() {
      const { field, value, onChange, forID, classNameWrapper } = this.props;
      const min = field.get('min', 0);
      const max = field.get('max', 100);
      const v = Number.isFinite(value) ? value : field.get('default', min);
      const libelles = this.state.axes?.[field.get('axe')];
      const style = { fontStyle: 'italic', whiteSpace: 'nowrap' };
      return h(
        'div',
        { className: classNameWrapper, style: { display: 'flex', alignItems: 'center', gap: '0.75rem' } },
        h('span', { style }, libelles?.min ?? String(min)),
        h('input', {
          id: forID,
          type: 'range',
          min,
          max,
          step: field.get('step', 1),
          value: v,
          style: { flex: '1' },
          onChange: (e) => onChange(Number(e.target.value)),
        }),
        h('span', { style }, libelles?.max ?? String(max)),
        h('output', { htmlFor: forID, style: { minWidth: '3ch', textAlign: 'right', fontWeight: '700' } }, v),
      );
    },
  }),
);
