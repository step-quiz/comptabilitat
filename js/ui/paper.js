/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/paper.js
 * ROL: La factura tal com arriba a casa, a la foto: tots els blocs, amb el soroll i
 *      la lletra petita. Els modes la fan servir igual que el full net (full.js) i,
 *      a més, `mira` pot ser:
 *        l'id d'una zona   s'hi acosta
 *        'tot'             el full sencer
 *        'net'             el full sencer, amb el soroll esborrat
 *      Es llegeix com una foto: de lluny es toquen les zones (`quanMira`), i de prop,
 *      els nombres (`quanToca`). Sense cap de les dues, només és per mirar.
 * DEPENDÈNCIES: js/motor/format.js, js/ui/dom.js, js/ui/nombres.js,
 *      js/ui/grafics.js, js/ui/soroll.js, js/ui/foto.js
 * ============================================================================
 */
'use strict';

const Paper = (() => {
    const { el, icona, omplePlantilla } = Dom;

    /** On és un node dins de la cara, en píxels del paper: ni la càmera ni el gir hi compten. */
    function lloc(node, cara) {
        let [x, y] = [0, 0];
        for (let n = node; n !== cara; n = n.offsetParent) [x, y] = [x + n.offsetLeft, y + n.offsetTop];
        return { x, y, w: node.offsetWidth, h: node.offsetHeight };
    }

    function crea(doc, model, quanToca, quanMira) {
        const nombres = Nombres.crea(model, quanToca);
        const grafics = [];
        const zones = {}; // id → { node, cara }

        // ── Imprimir ───────────────────────────────────────────────────────
        /** {preuPla} és un nombre del document; {preuPla:6}, amb sis decimals, com en molts papers de debò. */
        const imprimeix = plantilla =>
            omplePlantilla(plantilla, marca => {
                const [id, decimals] = marca.split(':');
                const node = decimals ? { ...doc.nodes[id], decimals: Number(decimals) } : doc.nodes[id];
                const text = m => Format.text(m.valor(id), node);
                return nombres.escrit(id, text, text);
            });
        const paragraf = text => el('p', {}, imprimeix(text));

        function ambGrafic(grafic) {
            grafics.push(grafic);
            return grafic.node;
        }
        const BLOCS = {
            ...Soroll,
            files: ({ files }) =>
                el(
                    'dl',
                    {},
                    files.map(([nom, valor, classe]) =>
                        el('div', { class: classe }, el('dt', {}, imprimeix(nom)), el('dd', {}, imprimeix(valor)))
                    )
                ),
            taula: ({ files: [capcalera, ...files] }) =>
                el(
                    'table',
                    {},
                    el(
                        'tr',
                        {},
                        el('td'),
                        capcalera.map(nom => el('th', { scope: 'col' }, nom))
                    ),
                    files.map(([nom, ...celles]) =>
                        el(
                            'tr',
                            {},
                            el('th', { scope: 'row' }, nom),
                            celles.map(text => el('td', {}, imprimeix(text)))
                        )
                    )
                ),
            text: ({ text, classe }) => el('p', { class: classe }, imprimeix(text)),
            marca: ({ logo, nom }) => el('p', { class: 'marca' }, icona(logo), nom),
            barres: bloc => ambGrafic(Grafics.barres(bloc, nombres.boto)),
        };

        // ── Les zones: columnes de blocs, com a les factures de debò ───────
        function zona(dades, cara) {
            const { id, titol, nom = titol, soroll, cos } = dades;
            const lupa = el('button', {
                'type': 'button',
                'class': 'lupa',
                'aria-label': `Mira de prop: ${nom}`,
                'onclick': () => {
                    marca({}, id);
                    quanMira({ nom, que: dades.que });
                },
            });
            const node = el(
                'section',
                { class: `zona zona-${id} ${soroll ? 'soroll' : ''}` },
                lupa,
                titol && el('h2', {}, titol),
                cos.map(bloc => (typeof bloc === 'string' ? paragraf(bloc) : BLOCS[bloc.tipus](bloc)))
            );
            zones[id] = { node, cara };
            return node;
        }
        const cares = doc.paper.cares.map(franges => {
            const cara = el('div', { class: 'cara' });
            cara.append(
                ...franges.map(columnes =>
                    el(
                        'div',
                        { class: `franja columnes-${columnes.length}` },
                        columnes.map(columna =>
                            el(
                                'div',
                                {},
                                columna.map(dades => zona(dades, cara))
                            )
                        )
                    )
                )
            );
            return cara;
        });

        // ── La foto i els seus dos botons: allunyar-se i, si no es veu sencer, anar a l'altre full ──
        const foto = Foto.crea(cares);
        let caraActual = cares[0];
        let prop = null; // l'id de la zona que es mira de prop

        const altra = () => cares[(cares.indexOf(caraActual) + 1) % cares.length];
        const botoFoto = (classe, onclick, ...fills) =>
            el('button', { type: 'button', class: `boto-foto ${classe}`, onclick }, fills);
        const passaFull = botoFoto('passa-full', () => {
            caraActual = altra();
            allunyat();
        });
        const allunya = botoFoto('allunya', () => marca({}, 'tot'), icona('allunya'), 'Tot el full');
        if (quanToca) foto.node.append(el('h1', { class: 'ocult' }, doc.nom), allunya, passaFull);
        else foto.fixa(doc.paper.descripcio);

        // ── El que en fan els modes ────────────────────────────────────────
        /** La zona on és un nombre; si surt en més d'una, la que en té més de marcats. */
        function zonaDe(id) {
            const marcats = ({ node }) => node.querySelectorAll('[data-marca]').length;
            const seves = Object.keys(zones).filter(clau =>
                nombres.botonsDe(id).some(b => zones[clau].node.contains(b))
            );
            return seves.reduce((a, b) => (marcats(zones[b]) > marcats(zones[a]) ? b : a));
        }

        function marca(retoladors = {}, mira) {
            nombres.marca(retoladors);
            foto.node.classList.toggle('net', mira === 'net');
            if (mira === 'tot' || mira === 'net') allunyat();
            else if (mira) acostat(mira in zones ? mira : zonaDe(mira));
        }

        function enfoca(id) {
            prop = id;
            foto.node.classList.toggle('de-prop', Boolean(id));
            for (const [clau, { node }] of Object.entries(zones)) node.classList.toggle('a-prop', clau === id);
        }
        function allunyat() {
            enfoca(null);
            passaFull.textContent = `Full ${cares.indexOf(altra()) + 1}`;
            foto.sencera(caraActual);
        }
        function acostat(id) {
            const { node, cara } = zones[id];
            enfoca(id);
            caraActual = cara;
            const llocs = [...node.querySelectorAll('[data-marca]')].map(boto => lloc(boto, cara));
            const dalt = Math.min(...llocs.map(({ y }) => y));
            const baix = Math.max(...llocs.map(({ y, h }) => y + h));
            foto.aProp(cara, lloc(node, cara), llocs.length ? { y: dalt, h: baix - dalt } : undefined);
        }
        // Amb el teclat: la càmera va on hi ha el focus
        foto.node.addEventListener('focusin', ({ target }) => {
            const id = Object.keys(zones).find(clau => zones[clau].node.contains(target));
            if (id && id !== prop && target.matches('.nombre:focus-visible')) acostat(id);
        });

        function pinta(nou = model) {
            grafics.forEach(grafic => grafic.pinta(nou));
            nombres.pinta(nou);
        }

        pinta();
        allunyat();
        return {
            node: foto.node,
            pinta,
            marca,
            amaga: nombres.amaga,
            activa: nombres.activa,
            ajuda: 'Toca un nombre i veuràs d’on surt. També pots arrossegar la foto.',
            busca: 'Toca una part de la factura per mirar-la de prop.',
            /** Quants nombres hi ha escrits, comptant-hi els codis i la lletra petita. */
            quants: () => foto.node.textContent.match(/\d[\d.,]*/g).length,
        };
    }

    return { crea };
})();
