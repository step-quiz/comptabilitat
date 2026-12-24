/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/explica.js
 * ROL: «Què és cada cosa?»: de lluny es toca una part del paper i, de prop, una línia.
 *      De cada una es diu si s'hi ha de parar atenció o no, què és i, si és un càlcul,
 *      d'on surt. L'únic botó torna a allunyar-se (o, si els dos fulls no hi caben,
 *      passa a l'altre).
 * DEPENDÈNCIES: js/ui/dom.js, js/ui/comptes.js, js/ui/marc.js, js/ui/paper.js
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

    function crea({ model, paper, marc }) {
        let full = 1; // el que es mira, quan no hi caben tots dos

        function lluny() {
            const hiCaben = paper.hiCabenTots();
            const altre = 3 - full;
            const passa = () => {
                full = altre;
                lluny();
            };
            marc.posa(
                [
                    el('h2', { tabindex: -1 }, 'Toca el que no entenguis'),
                    el('p', {}, 'T’hi acostaràs i veuràs què és cada cosa.'),
                ],
                [!hiCaben && boto(`Mira ${paper.nomDe(altre)}`, passa, 'principal')]
            );
            paper.marca();
            paper.escolta(prop);
            paper.mira(hiCaben ? 'tot' : `full${full}`);
        }

        function prop({ zona, linia }) {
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
                        el('p', { class: 'petit' }, 'Toca una línia i et diré què vol dir.'),
                ],
                [boto('Tot el paper', lluny, 'principal')]
            );
            paper.marca(linia && { groc: linia.marques, blau: compte ? model.origen(linia.nombre) : [] });
            paper.escolta(prop, lluny);
            paper.mira(zona.id);
        }

        return { entra: lluny, allunya: lluny };
    }

    return { crea };
})();
