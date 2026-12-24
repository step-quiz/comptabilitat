/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/marc.js
 * ROL: El marc de totes les activitats: el camí de tornada al menú i quant en falta, el
 *      paper, i la pissarra amb el que s'ha de fer i, a sota, un botó. No hi ha res més
 *      a la pantalla.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Marc = (() => {
    const { el, icona } = Dom;

    function crea(titol, paper) {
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
                el('a', { class: 'torna', href: '#' }, icona('enrere'), 'Menú'),
                el('h1', { class: 'ocult' }, titol),
                compta,
                barra
            ),
            paper,
            el('section', { 'class': 'pissarra', 'aria-label': 'Què has de fer' }, cos, accions)
        );

        return {
            node,
            /** La pregunta `n` de `total`; sense res, ni el text ni la barra. */
            progres(n, total) {
                compta.textContent = n ? `${n} de ${total}` : '';
                barra.hidden = !n;
                if (n) [barra.max, barra.value] = [total, n];
            },
            /** El que hi ha escrit a la pissarra i els seus botons. */
            posa(contingut, botons = []) {
                cos.replaceChildren(...contingut.flat().filter(Boolean));
                accions.replaceChildren(...botons.filter(Boolean));
                cos.scrollTop = 0;
            },
        };
    }

    return { crea };
})();
