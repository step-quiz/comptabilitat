/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/comptes.js
 * ROL: Les taules que s'escriuen a la pissarra, amb un nom al costat de cada nombre: així
 *      se sap què és cada un sense haver-lo de buscar enlloc.
 *        deNombre(model, id)     el compte d'on surt un nombre, en columna i com a la
 *                                llibreta. Res, si no es pot llegir d'una ullada
 *        apunts(model, dades)    el que s'ha trobat en dos papers, de costat:
 *                                { columnes, files: [[nom, id, id]] }. En lloc d'un id hi
 *                                pot haver un text: així es donen les dades que no són al paper
 * DEPENDÈNCIES: js/motor/operacions.js, js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Comptes = (() => {
    const { el } = Dom;
    const MAX_FILES = 6; // més nombres ja no es llegeixen d'una ullada

    const nom = (text, scope = 'row') => el('th', { scope }, text);
    const fila = (celles, classe) => el('tr', { class: classe }, celles);

    function deNombre(model, id) {
        const { op, de } = model.nodes[id] ?? {};
        const signe = Operacions[op]?.signe;
        if (!signe || de.length > MAX_FILES) return null;
        const linia = (operacio, node, classe) =>
            fila([el('td', {}, operacio), nom(model.nodes[node].nom), el('td', {}, model.text(node))], classe);
        const davant = i => (Array.isArray(signe) ? signe[i] : i ? signe : '');
        return el(
            'table',
            { 'class': 'compte', 'data-sense-frases': '' },
            de.map((node, i) => linia(davant(i), node)),
            linia('=', id, 'resultat')
        );
    }

    const apunts = (model, { columnes, files }) =>
        el(
            'table',
            { 'class': 'apunts', 'data-sense-frases': '' },
            columnes && fila([el('td'), columnes.map(text => nom(text, 'col'))]),
            files.map(([que, ...valors]) =>
                fila([nom(que), valors.map(valor => el('td', {}, valor in model.nodes ? model.text(valor) : valor))])
            )
        );

    return { deNombre, apunts };
})();
