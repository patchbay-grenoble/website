// Curseur pour les nombres bornés (axes de la carte) : Sveltia n'en propose pas en standard.
// `h` et `createClass` sont fournis par Sveltia (compatibilité Decap CMS), sans React à charger.
// Les libellés des extrémités viennent de /axes.json (publié par le site, réglé dans Réglages > Axes de la carte) ;
// l'option `axe` du champ (x, y ou z) dit lequel afficher. Sans eux : 0 et 100.
let axes = null;
const chargement = fetch('/axes.json')
  .then((r) => (r.ok ? r.json() : null))
  .then((a) => { axes = a; })
  .catch(() => {});

CMS.registerFieldType(
  'curseur',
  createClass({
    getInitialState() {
      return { axes };
    },
    componentDidMount() {
      chargement.then(() => { if (!this.demonte) this.setState({ axes }); });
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
