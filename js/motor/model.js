/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/motor/model.js
 * ROL: Un document és un graf de nombres. Cada node és una dada (`valor`) o el
 *      resultat d'una operació (`op`) sobre altres nodes (`de`). Es declara una
 *      sola vegada i d'aquí surten el valor, l'explicació («70 × 0,205»), els
 *      nombres que s'han de marcar, les preguntes i el simulador.
 *      També hi pot haver textos (`dada`: el CUPS, un telèfon…): no entren a cap
 *      càlcul, però es toquen i es busquen igual que els nombres.
 * ARQUITECTURA: Un model no canvia mai: `amb({ kwhPunta: 0 })` en dona un de nou.
 * DEPENDÈNCIES: js/motor/format.js, js/motor/operacions.js
 * ============================================================================
 */
'use strict';

const Model = (() => {
    /** El valor de cada node. Recorre el graf en profunditat i desa el que ja ha calculat. */
    function avalua(nodes, dades) {
        const valors = {};
        const valor = id => (valors[id] ??= dades[id] ?? calcula(nodes[id]));
        // Cada resultat s'arrodoneix, com a les factures de debò: els imports, al cèntim.
        const calcula = node =>
            node.op
                ? Format.arrodoneix(Operacions[node.op].calcula(...node.de.map(valor)), Format.decimals(node))
                : node.valor;
        Object.keys(nodes).forEach(valor);
        return valors;
    }

    function crea(nodes, dades = {}) {
        const valors = avalua(nodes, dades);
        return {
            nodes,
            valor: id => valors[id],
            text: id => nodes[id].dada ?? Format.text(valors[id], nodes[id]),
            numero: id => nodes[id].dada ?? Format.numero(valors[id], nodes[id]),
            /** D'on surt un nombre i on va a parar: els veïns al graf. */
            origen: id => nodes[id].de ?? [],
            desti: id => Object.keys(nodes).filter(altre => nodes[altre].de?.includes(id)),
            amb: canvis => crea(nodes, { ...dades, ...canvis }),
        };
    }

    return { crea };
})();
