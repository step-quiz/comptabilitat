/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/dom.js
 * ROL: Crear elements sense repetir createElement, setAttribute i append:
 *        el('p', { class: 'nota' }, 'Un text ', el('b', {}, 'i més'))
 *        svg('rect', { x: 0, width: '50%' })
 *      El text sempre entra com a text (mai innerHTML) i no es posa cap atribut
 *      style: la CSP de _headers no el deixaria.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Dom = (() => {
    // L'espai de noms de l'SVG surt de la pàgina: cap adreça http al codi.
    const SVG = document.querySelector('svg').namespaceURI;

    /** Atributs: les funcions són esdeveniments (onclick); null, undefined i false no es posen. */
    function omple(node, atributs, fills) {
        for (const [nom, valor] of Object.entries(atributs)) {
            if (typeof valor === 'function') node.addEventListener(nom.slice(2), valor);
            else if (valor === true) node.setAttribute(nom, '');
            else if (valor !== null && valor !== undefined && valor !== false) node.setAttribute(nom, valor);
        }
        node.append(...fills.flat(Infinity).filter(fill => fill !== null && fill !== undefined));
        return node;
    }
    const el = (etiqueta, atributs = {}, ...fills) => omple(document.createElement(etiqueta), atributs, fills);
    const svg = (etiqueta, atributs = {}, ...fills) => omple(document.createElementNS(SVG, etiqueta), atributs, fills);

    const icona = nom => svg('svg', { 'class': 'icona', 'aria-hidden': 'true' }, svg('use', { href: '#i-' + nom }));

    const boto = (text, onclick, classe) =>
        el('button', { type: 'button', class: classe ? 'boto ' + classe : 'boto', onclick }, text);

    /** «Has de pagar {total}.» → ['Has de pagar ', fes('total'), '.'] */
    const omplePlantilla = (plantilla, fes) =>
        plantilla.split(/\{([\w:]+)\}/).map((tros, i) => (i % 2 ? fes(tros) : tros));

    /** El mateix, amb el valor de cada nombre en negreta; valorDe('total') en dona el text. */
    const ambValors = (plantilla, valorDe) => omplePlantilla(plantilla, id => el('b', {}, valorDe(id)));

    /** Una fila de punts: per on va l'alumne. `estats` és la classe de cada un. */
    function progres(nom) {
        const node = el('div', { class: 'progres', role: 'img' });
        function pinta(estats, actual) {
            node.setAttribute('aria-label', `${nom} ${actual + 1} de ${estats.length}`);
            node.replaceChildren(
                ...estats.map((estat, i) => el('i', { class: `${estat} ${i === actual ? 'ara' : ''}` }))
            );
        }
        return { node, pinta };
    }

    return { el, svg, icona, boto, omplePlantilla, ambValors, progres };
})();
