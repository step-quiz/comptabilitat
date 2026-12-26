/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/formula.js
 * ROL: Escriu fórmules a la pissarra, sense cap biblioteca. S'escriuen com a TeX, però
 *      amb menys coses:
 *        'Q = {C · i}/{1 − (1 + i)^{−n}}'    {dalt}/{baix} és una fracció
 *        'D_{n + 1} = D_{n} · (1 + i) − Q'   ^{…} i _{…}, exponents i subíndexs
 *      Una lletra sola va en cursiva; una paraula (log, TAE), no.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Formula = (() => {
    const { el } = Dom;
    const CLAUS = { '{': 1, '}': -1 };

    /** El que hi ha dins de la clau que s'obre a la posició `i`, i on continua el text. */
    function grup(text, i) {
        let [final, obertes] = [i, 0];
        do obertes += CLAUS[text[final++]] ?? 0;
        while (obertes);
        return [text.slice(i + 1, final - 1), final];
    }

    function llegeix(text) {
        const peces = [];
        for (let i = 0; i < text.length;) {
            if (text[i] === '{') {
                const [dalt, barra] = grup(text, i);
                const [baix, final] = grup(text, barra + 1);
                peces.push(
                    el('span', { class: 'fraccio' }, el('span', {}, llegeix(dalt)), el('span', {}, llegeix(baix)))
                );
                i = final;
            } else if ('^_'.includes(text[i])) {
                const [dins, final] = grup(text, i + 1);
                peces.push(el(text[i] === '^' ? 'sup' : 'sub', {}, llegeix(dins)));
                i = final;
            } else {
                const [tros] = /^(\p{L}+|[^\p{L}{^_]+)/u.exec(text.slice(i));
                peces.push(/^\p{L}$/u.test(tros) ? el('i', {}, tros) : tros);
                i += tros.length;
            }
        }
        return peces;
    }

    /** En una línia i sense claus, per al lector de pantalla: «(C · i)/(1 − (1 + i)^(−n))». */
    const enLinia = text => text.replaceAll('_{', ' {').replaceAll('{', '(').replaceAll('}', ')');

    /** Una fórmula o unes quantes, una a cada línia. */
    const crea = formules =>
        el(
            'div',
            { 'class': 'formules', 'data-sense-frases': '' },
            [formules].flat().map(text => el('p', { 'role': 'math', 'aria-label': enLinia(text) }, llegeix(text)))
        );

    return { crea };
})();
