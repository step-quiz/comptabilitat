/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/model.js
 * ROL: Un document és un graf de nombres. Cada node és una dada (`valor`) o el
 *      resultat d'una operació (`op`) sobre altres nodes (`de`). Es declara una
 *      sola vegada i d'aquí surten el valor, l'explicació («70 × 0,205»), els
 *      nombres que s'han de marcar, les preguntes i el simulador.
 * ARQUITECTURA: Un model no canvia mai: `amb({ kwhPunta: 0 })` en dona un de nou.
 * DEPENDÈNCIES: js/motor/format.js, js/motor/operacions.js
 * ============================================================================
 */
'use strict';

const Model = (() => {
    /**
     * Una funció que dona el valor de cada node. Recorre el graf en profunditat, només fins on cal, i desa
     * el que ja ha calculat: un gràfic pot fer un model per a cada punt.
     */
    function avalua(nodes, dades) {
        const valors = {};
        const valor = id => (valors[id] ??= dades[id] ?? calcula(nodes[id] ?? {})); // si no hi és, no té valor
        // Cada resultat s'arrodoneix, com a les factures de debò: els imports, al cèntim.
        const calcula = node =>
            node.op
                ? Format.arrodoneix(Operacions[node.op].calcula(...node.de.map(valor)), Format.decimals(node))
                : node.valor;
        return valor;
    }

    function crea(nodes, dades = {}) {
        const valor = avalua(nodes, dades);
        return {
            nodes,
            valor,
            text: id => Format.text(valor(id), nodes[id]),
            numero: id => Format.numero(valor(id), nodes[id]),
            /** Els nombres d'on surt. */
            origen: id => nodes[id].de ?? [],
            amb: canvis => crea(nodes, { ...dades, ...canvis }),
        };
    }

    return { crea };
})();
