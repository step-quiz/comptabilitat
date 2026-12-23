/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/menu.js
 * ROL: El menú: cada paper, en petit, amb totes les seves activitats. És la primera
 *      pantalla i l'únic lloc on es tria què es vol fer.
 * DEPENDÈNCIES: js/ui/dom.js, img/<document>.webp (fetes amb tools/foto/miniatures.py)
 * ============================================================================
 */
'use strict';

const Menu = (() => {
    const { el } = Dom;

    /** `papers`: [{ id, nom, activitats: [{ nom, adreca, estat }] }]; `estat` és «3 de 8», «✓» o res. */
    const crea = papers =>
        el(
            'main',
            { class: 'menu' },
            el('h1', {}, 'Comptes clars'),
            el('p', {}, 'Aprèn a llegir els papers que arriben a casa.'),
            el(
                'div',
                { class: 'papers' },
                papers.map(({ id, nom, activitats }) =>
                    el(
                        'section',
                        {},
                        el('img', { src: `img/${id}.webp`, alt: '', width: 480, height: 320 }),
                        el('h2', {}, nom),
                        el(
                            'ul',
                            {},
                            activitats.map(({ nom: activitat, adreca, estat }) =>
                                el('li', {}, el('a', { href: adreca }, activitat, estat && el('span', {}, estat)))
                            )
                        )
                    )
                )
            )
        );

    return { crea };
})();
