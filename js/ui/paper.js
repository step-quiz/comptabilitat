/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/paper.js
 * ROL: Els papers tal com arriben a casa, a la foto: tots els blocs, amb el soroll i
 *      la lletra petita. Els modes els fan servir igual que el full net (full.js) i,
 *      a més, `mira` pot ser:
 *        l'id d'una zona   s'hi acosta
 *        'tot'             el full sencer
 *        'net'             el full sencer, amb el soroll esborrat
 *      Es llegeix com una foto: de lluny es toquen les zones (`quanMira`), i de prop,
 *      els nombres (`quanToca`). Sense cap de les dues, només és per mirar.
 *   Dades (als documents, `paper: model => …`):
 *     { descripcio, cares: [ un per full: { nom, marca, franges } ] }
 *       marca     de quina empresa és: la classe que en dona els colors
 *       franges   [ columnes: [ zones: [
 *                 { id, titol, nom?, estil?, que, soroll?, cos } ] ] ]
 *     nom     si la zona no té títol imprès
 *     estil   com s'imprimeix (per defecte, l'id). Si dos fulls tenen una zona amb el
 *             mateix estil, són la mateixa casella de dues ofertes: es miren juntes
 *     que     el que en diu la fitxa quan es toca
 *     soroll  no cal per entendre el preu
 *     cos     textos i blocs (BLOCS). {id} és un nombre o una dada del document;
 *             {id:6}, el mateix nombre amb sis decimals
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
        const { descripcio, cares: fulls } = doc.paper(model);
        const nombres = Nombres.crea(model, quanToca);
        const grafics = [];
        const zones = {}; // id → { node, cara, estil, nom, que }

        // ── Imprimir ───────────────────────────────────────────────────────
        const imprimeix = plantilla =>
            omplePlantilla(plantilla, marca => {
                const [id, decimals] = marca.split(':');
                const ambDecimals = m => Format.text(m.valor(id), { ...doc.nodes[id], decimals: Number(decimals) });
                const text = decimals ? ambDecimals : m => m.text(id);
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
            esglaons: bloc => ambGrafic(Grafics.esglaons(bloc)),
        };

        // ── Les zones: columnes de blocs, com a les factures de debò ───────
        function zona(dades, cara) {
            const { id, estil = id, titol, nom = titol, que, soroll, cos } = dades;
            const lupa = el('button', {
                'type': 'button',
                'class': 'lupa',
                'aria-label': `Mira de prop: ${nom}`,
                'onclick': () => obre(id),
            });
            const node = el(
                'section',
                { class: `zona zona-${estil} ${soroll ? 'soroll' : ''}` },
                lupa,
                titol && el('h2', {}, titol),
                cos.map(bloc => (typeof bloc === 'string' ? paragraf(bloc) : BLOCS[bloc.tipus](bloc)))
            );
            zones[id] = { node, cara, estil, nom, que };
            return node;
        }
        const cares = fulls.map(({ marca: empresa, franges }) => {
            const cara = el('div', { class: `cara de-${empresa}` });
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

        // ── La foto i els seus dos botons: allunyar-se i, si no es veu, anar a l'altre full ──
        const foto = Foto.crea(cares);
        let caraActual = cares[0];
        let deProp = []; // els ids de les zones que es miren de prop: una, o una i la bessona
        let ambFitxa = false; // si al panell hi ha la fitxa de la zona que es mira

        const altra = () => cares[(cares.indexOf(caraActual) + 1) % cares.length];
        const botoFoto = (classe, onclick, ...fills) =>
            el('button', { type: 'button', class: `boto-foto ${classe}`, onclick }, fills);
        const passaFull = botoFoto('passa-full', () => {
            if (!deProp.length) allunyat(altra());
            else if (ambFitxa) obre(deProp[1]);
            else acostat(deProp[1]);
        });
        const allunya = botoFoto('allunya', () => marca({}, 'tot'), icona('allunya'), 'Tot el full');
        if (quanToca) foto.node.append(el('h1', { class: 'ocult' }, doc.nom), allunya, passaFull);
        else foto.fixa(descripcio);

        // ── El que en fan els modes ────────────────────────────────────────
        /** La zona on és un nombre; si surt en més d'una, la que en té més de marcats. */
        function zonaDe(id) {
            const marcats = ({ node }) => node.querySelectorAll('[data-marca]').length;
            const seves = Object.keys(zones).filter(clau =>
                nombres.botonsDe(id).some(b => zones[clau].node.contains(b))
            );
            return seves.reduce((a, b) => (marcats(zones[b]) > marcats(zones[a]) ? b : a));
        }

        /** Mira una zona de prop i n'ensenya la fitxa. */
        function obre(id) {
            const { nom, que } = zones[id];
            marca({}, id);
            quanMira({ nom, que });
            ambFitxa = true;
        }

        function marca(retoladors = {}, mira) {
            ambFitxa = false;
            nombres.marca(retoladors);
            foto.node.classList.toggle('net', mira === 'net');
            if (mira === 'tot' || mira === 'net') allunyat();
            else if (mira) acostat(mira in zones ? mira : zonaDe(mira));
        }

        /** `ids`: les zones que es miren de prop; `cara`: el full on són, o el que es mira sencer. */
        function enfoca(ids, cara) {
            deProp = ids;
            caraActual = cara;
            passaFull.textContent = fulls[cares.indexOf(altra())].nom;
            passaFull.classList.toggle('cap-enrere', cares.indexOf(altra()) < cares.indexOf(cara));
            foto.node.classList.toggle('de-prop', ids.length > 0);
            foto.node.classList.toggle('amb-bessona', ids.length > 1);
            for (const [id, { node }] of Object.entries(zones)) node.classList.toggle('a-prop', ids.includes(id));
        }
        function allunyat(cara = caraActual) {
            enfoca([], cara);
            foto.sencera(cara);
        }
        function acostat(id) {
            const mateixaCasella = altre => altre !== id && zones[altre].estil === zones[id].estil;
            const bessones = Object.keys(zones).filter(mateixaCasella);
            enfoca([id, ...bessones], zones[id].cara);
            foto.aProp(deProp.map(tros));
        }
        /** On és una zona i, a dins, on són els nombres marcats: si no hi cap tot, es miren aquests. */
        function tros(id) {
            const { node, cara } = zones[id];
            const llocs = [...node.querySelectorAll('[data-marca]')].map(boto => lloc(boto, cara));
            const dalt = Math.min(...llocs.map(({ y }) => y));
            const baix = Math.max(...llocs.map(({ y, h }) => y + h));
            return { cara, lloc: lloc(node, cara), fila: llocs.length ? { y: dalt, h: baix - dalt } : undefined };
        }
        // Amb el teclat: la càmera va on hi ha el focus
        foto.node.addEventListener('focusin', ({ target }) => {
            const id = Object.keys(zones).find(clau => zones[clau].node.contains(target));
            if (id && !deProp.includes(id) && target.matches('.nombre:focus-visible')) acostat(id);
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
            busca: 'Toca una part del paper per mirar-la de prop.',
            /** Quants nombres hi ha escrits, comptant-hi els codis (un per codi) i la lletra petita. */
            quants() {
                const textos = document.createNodeIterator(foto.node, NodeFilter.SHOW_TEXT);
                let total = 0;
                while (textos.nextNode())
                    total += (textos.referenceNode.data.match(/\d[\d.,]*( \d[\d.,]*)*/g) ?? []).length;
                return total;
            },
        };
    }

    return { crea };
})();
