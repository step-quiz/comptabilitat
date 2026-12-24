/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/portada.js
 * ROL: La portada d'un paper: la foto sencera, de què va i què s'hi pot fer. Hi ha un sol
 *      botó gros, el d'«Investiga»; la resta, a sota i en petit. Si el paper té nivells,
 *      també es tria aquí, abans de començar; dins d'una activitat ja no es canvia.
 * DEPENDÈNCIES: js/motor/preguntes.js, js/ui/dom.js, js/ui/marc.js, js/ui/paper.js
 * ============================================================================
 */
'use strict';

const Portada = (() => {
    const { el, icona, ambValors } = Dom;

    /**
     * `activitats(nivell)`: [{ nom, adreca, estat, passos }]; `estat` és «3 de 8», «✓» o res.
     * `nivells`: si se'n pot triar un, { quants, ara, tria(nivell) }. `enllac`: { nom, adreca }.
     */
    function crea({ doc, model, paper, marc, activitats, nivells, enllac }) {
        const { obre } = doc.investiga;
        const text = el('p');
        const investiga = el('a', { class: 'boto principal' });
        const altres = el('ul', { class: 'llista' });
        const estatDe = ({ estat }) => estat && el('span', {}, estat);

        /** El que depèn del nivell. */
        function pinta(nivell) {
            const [primera, ...resta] = activitats(nivell);
            const quants = { nombres: Math.floor(paper.quants() / 10) * 10, passos: primera.passos };
            text.replaceChildren(...ambValors(obre.text, id => String(quants[id] ?? model.text(id))));
            investiga.href = primera.adreca;
            investiga.replaceChildren(
                ...[primera.comencada ? 'Continua' : obre.accio, estatDe(primera)].filter(Boolean)
            );
            altres.replaceChildren(
                ...resta.map(a => el('li', {}, el('a', { href: a.adreca }, a.nom, estatDe(a), icona('enrere'))))
            );
        }

        const opcio = (nom, i) =>
            el(
                'label',
                {},
                el('input', {
                    type: 'radio',
                    name: 'nivell',
                    checked: i + 1 === nivells.ara,
                    onchange() {
                        nivells.tria(i + 1);
                        pinta(i + 1);
                    },
                }),
                nom
            );

        return {
            entra() {
                pinta(nivells?.ara);
                marc.posa(
                    [el('h2', { class: 'gran', tabindex: -1 }, obre.titol), text, investiga, altres],
                    [
                        nivells &&
                            el(
                                'fieldset',
                                { class: 'nivells' },
                                el('legend', { class: 'ocult' }, 'Nivell'),
                                Preguntes.NIVELLS.slice(0, nivells.quants).map(opcio)
                            ),
                        enllac && el('a', { class: 'boto discret', href: enllac.adreca }, enllac.nom),
                    ]
                );
                paper.mira('tot');
                paper.node.addEventListener('click', () => investiga.click()); // tocar la foto també és començar
            },
        };
    }

    return { crea };
})();
