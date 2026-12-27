/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/explica.js
 * ROL: «Què és cada cosa?»: de lluny es toca una part del paper i, de prop, una línia.
 *      De cada una es diu si s'hi ha de parar atenció o no, què és i, si és un càlcul,
 *      d'on surt. L'únic botó torna a allunyar-se o passa a l'altre full. Per revisar els
 *      textos (`revisa`), de cada part surten les explicacions de totes les seves línies.
 * DEPENDÈNCIES: js/ui/dom.js, js/ui/comptes.js, js/ui/marc.js, js/ui/explora.js
 * ============================================================================
 */
'use strict';

const ModeExplica = (() => {
    const { el, boto, ambValors } = Dom;
    const CAL = {
        sempre: 'Mira-ho sempre',
        gestions: 'Només per fer gestions',
        no: 'T’ho pots saltar',
    };

    function crea({ model, paper, marc, revisa }) {
        const lluny = Explora.crea(paper, 'tot', true, (mou, toc) => {
            const moure = mou && boto(...mou, 'principal');
            if (toc) prop(moure, toc);
            else
                marc.posa(
                    [
                        el('h2', { tabindex: -1 }, 'Toca el que no entenguis'),
                        el('p', {}, 'El paper s’acostarà, i t’explicarem què és cada cosa.'),
                    ],
                    [moure]
                );
        });

        const deLinia = ({ nom, que }) =>
            el('p', {}, el('b', { 'data-sense-frases': '' }, `${nom}. `), ambValors(que, model.text));

        function prop(moure, { zona, linia }) {
            const { nom, que, cal } = linia ?? zona;
            const compte = linia?.nombre && Comptes.deNombre(model, linia.nombre);
            marc.posa(
                [
                    el('h2', { 'tabindex': -1, 'aria-live': 'polite' }, nom),
                    cal && el('p', { class: 'petit' }, CAL[cal]),
                    el('p', {}, ambValors(que, model.text)),
                    compte,
                    !linia &&
                        zona.linies.length > 0 &&
                        el('p', { class: 'petit' }, 'Toca una línia, i t’explicarem què vol dir.'),
                    ...(revisa && !linia ? zona.linies.map(deLinia) : []),
                ],
                [moure]
            );
            paper.marca(linia && { groc: linia.marques, blau: compte ? model.origen(linia.nombre) : [] });
        }

        return { entra: lluny, allunya: lluny };
    }

    return { crea };
})();
