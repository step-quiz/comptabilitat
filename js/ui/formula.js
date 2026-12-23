/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/formula.js
 * ROL: D'on surt un nombre, amb els nombres de debò: 70 kWh × 0,205 €/kWh = 14,35 €.
 *      Els colors són els del full: blau per als nombres d'on surt i `color` per al
 *      resultat. Si es dona `quanToca`, cada nombre és un botó per estirar el fil.
 * DEPENDÈNCIES: js/motor/operacions.js, js/documents/documents.js (FONTS), js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Formula = (() => {
    const { el } = Dom;
    const MASSA_LLARGA = 6; // més nombres no caben en una fórmula: ja es veuen marcats al full

    function crea(model, id, { color = 'groc', quanToca } = {}) {
        const { op, font } = model.nodes[id];
        if (!op) return el('p', { class: 'formula' }, FONTS[font]);

        const { signe, nota } = Operacions[op];
        const origen = model.origen(id);
        const nombre = altre =>
            quanToca
                ? el(
                      'button',
                      { type: 'button', class: 'tros blau', onclick: () => quanToca(altre) },
                      model.text(altre)
                  )
                : el('b', { class: 'tros blau' }, model.text(altre));
        const operacio =
            origen.length > MASSA_LLARGA
                ? `La suma dels ${origen.length} nombres marcats en blau`
                : origen.flatMap((altre, i) => [i > 0 && signe ? ` ${signe} ` : ' ', nombre(altre)]);
        const resultat = () => [' = ', el('b', { class: `tros ${color}` }, model.text(id))];

        return el('div', { class: 'formula' }, operacio, signe ? resultat() : el('p', { class: 'petit' }, nota));
    }

    return { crea };
})();
