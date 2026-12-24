/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/marc.js
 * ROL: El marc de totes les pantalles d'un paper: el camí de tornada i quant en falta, el
 *      paper, i la pissarra amb el que s'ha de fer i, a sota, un botó. No hi ha res més
 *      a la pantalla.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Marc = (() => {
    const { el, icona } = Dom;

    /** `torna`: { nom, adreca } de la pantalla d'on es ve. */
    function crea(titol, paper, torna) {
        const compta = el('span', { class: 'compta' });
        const barra = el('progress', { 'aria-hidden': 'true', 'hidden': true });
        const cos = el('div', { class: 'cos' });
        const accions = el('div', { class: 'accions' });
        const node = el(
            'main',
            { class: 'taula' },
            el(
                'header',
                { class: 'capcal' },
                el('a', { class: 'torna', href: torna.adreca }, icona('enrere'), el('span', {}, torna.nom)),
                el('h1', { class: 'ocult' }, titol),
                compta,
                barra
            ),
            paper,
            el('section', { 'class': 'pissarra', 'aria-label': 'Què has de fer' }, cos, accions)
        );

        const botons = llista => accions.replaceChildren(...llista.filter(Boolean));

        return {
            node,
            /** La pregunta `n` de `total` i, si cal, de quin nivell és; sense res, ni el text ni la barra. */
            progres(n, total, nivell) {
                compta.textContent = n ? `${nivell ? `${nivell}, ` : ''}${n} de ${total}` : '';
                barra.hidden = !n;
                if (n) [barra.max, barra.value] = [total, n];
            },
            /** El que hi ha escrit a la pissarra i els seus botons. */
            posa(contingut, llista = []) {
                cos.replaceChildren(...contingut.flat().filter(Boolean));
                botons(llista);
                cos.scrollTop = 0;
            },
            botons,
        };
    }

    return { crea };
})();
