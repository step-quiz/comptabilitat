/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/menu.js
 * ROL: El menú: cada paper, en petit, amb totes les seves activitats. És la primera
 *      pantalla i l'únic lloc on es tria què es vol fer.
 * DEPENDÈNCIES: js/ui/dom.js, img/<document>.webp (fetes amb tools/foto/miniatures.py)
 * ============================================================================
 */
'use strict';

const Menu = (() => {
    const { el } = Dom;
    const GRUPS = { casa: 'La compra i la casa', banc: 'La feina i el banc', deutes: 'Deutes i targetes' };

    const activitat = ({ nom, adreca, estat }) =>
        el('li', {}, el('a', { href: adreca }, nom, estat && el('span', {}, estat)));
    const paper = ({ id, nom, activitats }) =>
        el(
            'section',
            {},
            el('img', { src: `img/${id}.webp`, alt: '', width: 480, height: 320 }),
            el('h3', {}, nom),
            el('ul', {}, activitats.map(activitat))
        );

    /** `papers`: [{ id, nom, grup, activitats: [{ nom, adreca, estat }] }]; `estat` és «3 de 8», «✓» o res. */
    const crea = papers =>
        el(
            'main',
            { class: 'menu' },
            el('h1', {}, 'Comptes clars'),
            el('p', {}, 'Aprèn a llegir els papers que arriben a casa.'),
            el(
                'div',
                { class: 'grups' },
                Object.entries(GRUPS).map(([grup, titol]) =>
                    el('div', { class: 'papers' }, el('h2', {}, titol), papers.filter(p => p.grup === grup).map(paper))
                )
            )
        );

    return { crea };
})();
