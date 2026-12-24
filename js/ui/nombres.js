/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/nombres.js
 * ROL: Els nombres d'un paper. En porta la llista i sap escriure'ls, passar-hi el
 *      retolador i esborrar-ne un. El fan servir els dos papers: la còpia neta
 *      (full.js) i els papers de la foto (paper.js).
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Nombres = (() => {
    const { el } = Dom;

    function crea(model) {
        let amagat = null;
        const llista = []; // { id, node, escriu }: un mateix nombre pot sortir més d'un cop al paper

        /** Apunta un node que ensenya un nombre; `escriu(model)` el posa al dia. */
        function apunta(id, node, escriu) {
            llista.push({ id, node, escriu });
            return node;
        }

        /** Un nombre escrit amb xifres; `text(model)` diu com. */
        function escrit(id, text = m => m.text(id)) {
            const node = el('span', { class: 'nombre' });
            return apunta(id, node, m => (node.textContent = id === amagat ? '?' : text(m)));
        }

        function pinta(nou = model) {
            model = nou;
            for (const { id, node, escriu } of llista) {
                escriu(model);
                node.classList.toggle('amagat', id === amagat);
            }
        }

        /** Els retoladors: { groc: [ids], blau: [ids], … }. Sense res, es treuen totes les marques. */
        function marca(retoladors = {}) {
            const colorDe = id => Object.keys(retoladors).find(color => retoladors[color].includes(id));
            for (const { id, node } of llista) {
                const color = colorDe(id);
                if (color) node.dataset.marca = color;
                else delete node.dataset.marca;
            }
        }

        function amaga(id) {
            amagat = id;
            pinta();
        }

        return { apunta, escrit, pinta, marca, amaga };
    }

    return { crea };
})();
