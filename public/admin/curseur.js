// Curseur pour les nombres bornés (axes de la carte) : Sveltia n'en propose pas en standard.
// `h` et `createClass` sont fournis par Sveltia (compatibilité Decap CMS), sans React à charger.
CMS.registerFieldType(
  'curseur',
  createClass({
    render() {
      const { field, value, onChange, forID, classNameWrapper } = this.props;
      const min = field.get('min', 0);
      const max = field.get('max', 100);
      const v = Number.isFinite(value) ? value : field.get('default', min);
      return h(
        'div',
        { className: classNameWrapper, style: { display: 'flex', alignItems: 'center', gap: '1rem' } },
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
        h('output', { htmlFor: forID, style: { minWidth: '3ch', textAlign: 'right', fontWeight: '700' } }, v),
      );
    },
  }),
);
