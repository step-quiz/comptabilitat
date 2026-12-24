/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/menu.js
 * ROL: El menú: la llista dels papers i, al costat, la foto del que s'ha triat. Es tria amb
 *      un clic i es confirma amb «Començar», que porta a la portada del paper: passar-hi el
 *      ratolí per damunt no canvia res. Mentre no se n'ha triat cap, en lloc de la foto hi
 *      ha una frase que convida a triar.
 *      En un mòbil només hi ha la llista, i cada nom ja porta a la portada, que té la foto
 *      i el botó per començar.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Menu = (() => {
    const { el, icona } = Dom;
    const GRUPS = { casa: 'La compra i la casa', banc: 'La feina i el banc', deutes: 'Deutes i targetes' };

    /**
     * `papers`: [{ id, nom, grup, adreca }]; `darrer`: l'id de l'últim que s'ha mirat; `fotoDe(id)`: el
     * paper a la foto, vist de lluny.
     */
    function crea(papers, darrer, fotoDe) {
        const invita = el('p', { class: 'invita' }, icona('fletxa'), 'Escull una activitat');
        const fotos = el('div', { class: 'fotos' }, invita);
        const comenca = el('a', { class: 'boto principal', hidden: true }, 'Començar');
        const vista = el('section', { 'class': 'vista', 'aria-label': 'El paper triat' }, fotos, comenca);

        const enllac = ({ id, nom, adreca }) =>
            el('a', { 'href': adreca, 'data-id': id, 'onclick': tria }, nom, icona('enrere'));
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

        const esVeu = () => vista.clientWidth > 0; // en un mòbil, no

        /** Un clic tria; si no hi ha lloc per a la foto, l'enllaç hi va directament. */
        function tria(e) {
            if (!esVeu() || e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            mostra(e.currentTarget);
        }
        function mostra(node) {
            if (node.matches('.ara')) return;
            for (const altre of enllacos) {
                altre.classList.toggle('ara', altre === node);
                altre.setAttribute('aria-current', altre === node);
            }
            comenca.href = node.href;
            comenca.setAttribute('aria-label', `Començar: ${node.textContent}`);
            comenca.hidden = false;
            const foto = fotoDe(node.dataset.id);
            fotos.append(foto);
            // La nova apareix a poc a poc damunt del que hi havia
            const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
            foto.animate({ opacity: [0, 1] }, quiet ? 0 : 220).onfinish = () => {
                while (fotos.lastElementChild === foto && fotos.childElementCount > 1) fotos.firstElementChild.remove();
            };
        }

        const node = el(
            'main',
            { class: 'menu' },
            el(
                'nav',
                { 'class': 'index', 'aria-label': 'Els papers' },
                el('h1', {}, 'Comptes clars'),
                el('p', {}, 'Quin paper vols mirar?'),
                el('div', { class: 'grups' }, Object.entries(GRUPS).map(grup))
            ),
            vista
        );
        return {
            node,
            /** Si es torna d'un paper, encara és el triat. */
            entra() {
                const primer = enllacos.find(({ dataset }) => dataset.id === darrer);
                if (!primer) return;
                if (esVeu()) mostra(primer);
                primer.focus({ preventScroll: true });
            },
        };
    }

    return { crea };
})();
