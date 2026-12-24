/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/menu.js
 * ROL: El menú: la llista dels papers i, al costat, la foto del que s'assenyala. Només es
 *      tria una cosa: quin paper. Què se'n vol fer es tria després, a la seva portada.
 *      En un mòbil no hi ha foto: hi ha la llista sencera, que és el que s'hi ve a buscar.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Menu = (() => {
    const { el, icona } = Dom;
    const GRUPS = { casa: 'La compra i la casa', banc: 'La feina i el banc', deutes: 'Deutes i targetes' };
    const ESPERA = 90; // mil·lisegons: si el ratolí només hi passa per damunt, la foto no canvia

    /**
     * `papers`: [{ id, nom, grup, adreca }]; `darrer`: l'id de l'últim que s'ha mirat; `fotoDe(id)`: el
     * paper a la foto, vist de lluny.
     */
    function crea(papers, darrer, fotoDe) {
        // La foto també porta al paper, però per al teclat i per al lector de pantalla ja hi ha la llista
        const vista = el('a', { 'class': 'vista', 'tabindex': -1, 'aria-hidden': 'true' });
        let espera;

        const enllac = ({ id, nom, adreca }) => el('a', { 'href': adreca, 'data-id': id }, nom, icona('enrere'));
        const enllacos = papers.map(enllac);
        const grup = ([clau, titol]) =>
            el(
                'section',
                {},
                el('h2', {}, titol),
                el(
                    'ul',
                    { class: 'llista' },
                    enllacos.filter((_, i) => papers[i].grup === clau).map(node => el('li', {}, node))
                )
            );

        function mostra(node) {
            if (node.matches('.ara') || !vista.clientWidth) return;
            enllacos.forEach(altre => altre.classList.toggle('ara', altre === node));
            const foto = fotoDe(node.dataset.id);
            vista.href = node.href;
            vista.append(foto);
            // La nova apareix a poc a poc damunt de l'altra
            const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
            foto.animate({ opacity: [0, 1] }, quiet ? 0 : 220).onfinish = () => {
                while (vista.lastElementChild === foto && vista.childElementCount > 1) vista.firstElementChild.remove();
            };
        }
        const primer = enllacos.find(node => node.dataset.id === darrer) ?? enllacos[0];
        new ResizeObserver(() => vista.childElementCount || mostra(primer)).observe(vista);

        const main = el(
            'main',
            { class: 'menu' },
            vista,
            el(
                'nav',
                { 'class': 'index', 'aria-label': 'Els papers' },
                el('h1', {}, 'Comptes clars'),
                el('p', {}, 'Quin paper vols mirar?'),
                el('div', { class: 'grups' }, Object.entries(GRUPS).map(grup))
            )
        );
        main.addEventListener('pointerover', ({ target }) => {
            clearTimeout(espera);
            const node = enllacos.find(altre => altre.contains(target));
            if (node) espera = setTimeout(mostra, ESPERA, node);
        });
        main.addEventListener('focusin', ({ target }) => enllacos.includes(target) && mostra(target));
        return { node: main, entra: () => darrer && primer.focus({ preventScroll: true }) };
    }

    return { crea };
})();
