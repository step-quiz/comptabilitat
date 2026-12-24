/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/explora.js
 * ROL: Mirar el paper per lliure. De lluny es toca un tros i s'hi va; de prop es pot tocar
 *      un altre tros o tornar a allunyar-se, amb la roda, amb dos dits o amb un botó. Si
 *      els dos fulls no hi caben, de lluny se'n veu un, i el botó passa a l'altre.
 *      Ho fan servir «Què és cada cosa?» i les preguntes on s'ha de buscar una dada.
 * DEPENDÈNCIES: js/ui/paper.js
 * ============================================================================
 */
'use strict';

const Explora = (() => {
    /**
     * `on`: 'tot', 'full1' o 'full2'. Cada vegada que es mou avisa, abans de moure el paper:
     * `quan(boto, toc)`, amb [nom, onclick] del botó per anar a l'altre lloc (o null) i el que
     * s'ha tocat, { zona, linia? }; de lluny, res. `linies`: si de prop es poden tocar.
     */
    function crea(paper, on, linies, quan) {
        let full = 1;

        function vesA(lloc, boto, toc) {
            quan(boto, toc);
            paper.escolta(prop, toc && { allunya: lluny, linies });
            paper.mira(lloc);
            // Si el que s'ha premut ja no hi és, el focus es queda al paper i no torna a dalt de tot
            const { activeElement } = document;
            if (activeElement === document.body || activeElement.hidden) paper.node.focus({ preventScroll: true });
        }
        function lluny() {
            const hiCaben = on !== 'tot' || paper.hiCabenTots();
            const altre = 3 - full;
            const passa = () => {
                full = altre;
                lluny();
            };
            paper.marca();
            if (hiCaben) vesA(on, null);
            else vesA(`full${full}`, [`Mira ${paper.nomDe(altre)}`, passa]);
        }
        function prop(toc) {
            vesA(toc.zona.id, ['Tot el paper', lluny], toc);
        }
        return lluny;
    }

    return { crea };
})();
