/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/nombres.js
 * ROL: Els nombres d'un paper: cada un és un botó. En porta la llista i sap
 *      escriure'ls, passar-hi el retolador i esborrar-ne un. El fan servir els
 *      dos papers: la còpia neta (full.js) i la factura de la foto (paper.js).
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Nombres = (() => {
    const { el } = Dom;

    function crea(modelInicial, quanToca = () => {}) {
        let model = modelInicial;
        let amagat = null;
        const llista = []; // { id, boto, escriu, diu }: un mateix nombre pot sortir més d'un cop al paper

        /** El botó d'un nombre. `escriu(model)` el posa al dia i `diu(model)` és el que en sent un lector de pantalla. */
        function boto(id, escriu, classe = '', diu = m => m.text(id)) {
            const node = el('button', { type: 'button', class: `nombre ${classe}`, onclick: () => quanToca(id) });
            llista.push({ id, boto: node, escriu, diu });
            return node;
        }

        /** Un nombre escrit amb xifres; `text(model)` diu com. */
        function escrit(id, text, diu) {
            const span = el('span');
            const node = boto(id, m => (span.textContent = id === amagat ? '?' : text(m)), '', diu);
            node.append(span);
            return node;
        }

        function pinta(nou = model) {
            model = nou;
            for (const { id, boto: node, escriu, diu } of llista) {
                escriu(model);
                node.classList.toggle('amagat', id === amagat);
                node.setAttribute('aria-label', `${model.nodes[id].nom}: ${id === amagat ? 'esborrat' : diu(model)}`);
            }
        }

        /** Els retoladors: { groc: [ids], blau: [ids], … }. Sense res, es treuen totes les marques. */
        function marca(retoladors = {}) {
            const colorDe = id => Object.keys(retoladors).find(color => retoladors[color].includes(id));
            for (const { id, boto: node } of llista) {
                const color = colorDe(id);
                if (color) node.dataset.marca = color;
                else delete node.dataset.marca;
            }
        }

        function amaga(id) {
            amagat = id;
            pinta();
        }

        const activa = si => llista.forEach(({ boto: node }) => (node.disabled = !si));
        const botonsDe = id => llista.filter(nombre => nombre.id === id).map(nombre => nombre.boto);

        return { boto, escrit, pinta, marca, amaga, activa, botonsDe };
    }

    return { crea };
})();
