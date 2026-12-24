/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/paper.js
 * ROL: Els papers tal com arriben a casa, a la foto: tots els blocs, amb la lletra
 *      petita i tot. Les activitats els fan servir així:
 *        mira(on, clares)   va fins a una zona, a unes quantes del mateix full, a
 *                           'full1' o 'full2', o a 'tot'. La resta queda fluixa.
 *        marca({ groc, … }) hi passa el retolador
 *        amaga(id)          esborra un nombre (hi queda un «?»)
 *        escolta(fes)       què s'ha de fer quan es toca: fes({ zona, linia? }). De
 *                           lluny es toquen les zones i, de prop, les línies senceres,
 *                           totes. Sense res, no es pot tocar.
 *      Amb la roda o amb dos dits es pot mirar de lluny on és el que es llegeix, i es
 *      torna al mateix lloc tocant qualsevol cosa. Amb escolta(fes, { allunya }) es va per
 *      lliure (js/ui/explora.js): allunyar-se és el que digui `allunya`, i de prop també es
 *      pot tocar una altra zona. Amb `linies: false`, de prop no es poden tocar les línies.
 *   Dades (als documents, `paper: model => …`):
 *     { descripcio, foto?, cares: [ un per full: { nom, marca, estil?, franges } ] }
 *       foto      quina de les fotos: img/<foto>.webp (js/ui/foto.js)
 *       nom       com se'n diu, amb l'article: «el full 2», «el contracte»
 *       marca     de quina empresa és: la classe que en dona els colors
 *       estil     com s'imprimeix, si s'assembla als d'altres empreses ('oferta')
 *       franges   [ columnes: [ zones: [ { id, titol, nom?, estil?, que, cal?, cos } ] ] ]
 *     nom     si la zona no té títol imprès, o si en necessita un altre
 *     estil   com s'imprimeix (per defecte, l'id)
 *     que     què és; el que en diu «Què és cada cosa?»
 *     cal     si s'hi ha de parar atenció (js/documents/documents.js)
 *     cos     textos i blocs (BLOCS); les línies són a js/motor/linia.js. {id} és un
 *             nombre del document; {id:6}, el mateix nombre amb sis decimals, i {id:sol},
 *             sense la unitat
 * DEPENDÈNCIES: js/motor/format.js, js/motor/linia.js, js/ui/dom.js,
 *      js/ui/nombres.js, js/ui/grafics.js, js/ui/soroll.js, js/ui/foto.js
 * ============================================================================
 */
'use strict';

const Paper = (() => {
    const { el, icona, omplePlantilla } = Dom;

    /** Si es mira tot un full: 'full1', 'full2'. */
    const esFull = on => /^full\d$/.test(on);

    /** On és un node dins de la cara, en píxels del paper: ni la càmera ni el gir hi compten. */
    function lloc(node, cara) {
        let [x, y] = [0, 0];
        for (let n = node; n !== cara; n = n.offsetParent) [x, y] = [x + n.offsetLeft, y + n.offsetTop];
        return { x, y, w: node.offsetWidth, h: node.offsetHeight };
    }

    /** El rectangle més petit que els conté tots. */
    function uneix(llocs) {
        const [x, y] = ['x', 'y'].map(clau => Math.min(...llocs.map(l => l[clau])));
        const w = Math.max(...llocs.map(l => l.x + l.w)) - x;
        const h = Math.max(...llocs.map(l => l.y + l.h)) - y;
        return { x, y, w, h };
    }

    function crea(doc, model) {
        const { descripcio, foto: quina, cares: fulls } = doc.paper(model);
        const nombres = Nombres.crea(model);
        const grafics = [];
        const zones = {}; // id → { id, node, cara, lupa, nom, que, cal, linies }
        let imprimint; // la zona on van a parar les línies que s'imprimeixen

        // ── Imprimir ───────────────────────────────────────────────────────
        const imprimeix = plantilla =>
            omplePlantilla(plantilla, marca => {
                const [id, com] = marca.split(':');
                const ambDecimals = m => Format.text(m.valor(id), { ...doc.nodes[id], decimals: Number(com) });
                return nombres.escrit(id, com === 'sol' ? m => m.numero(id) : com && ambDecimals);
            });
        /** Si en una línia no hi ha cap nombre del document, es marca el que hi digui, amb l'id de la línia. */
        const imprimeixValor = (text, { id, marques }) =>
            marques.length > 1 ? imprimeix(text) : nombres.apunta(id, el('span', { class: 'nombre' }, text), () => {});

        /** Una línia que es pot tocar: `node` és el que ocupa i `boto`, on va el focus del teclat. */
        function apunta(linia, node, boto) {
            node.classList.add('linia');
            imprimint.linies.push({ cal: imprimint.cal, ...linia, node, boto });
            return node;
        }
        /** Una fila d'una llista (div, dt i dd) o d'una taula (tr, th i td); si s'explica, és una línia. */
        function fila(dades, [etiquetaFila, etiquetaNom, etiquetaValor]) {
            const linia = Linia.llegeix(dades, doc.nodes, `${imprimint.id}-${imprimint.linies.length}`);
            const { etiqueta, valors, que, classe } = linia;
            const nom = imprimeix(etiqueta);
            const boto = que ? el('button', { type: 'button', class: 'toc' }, nom) : nom;
            const node = el(
                etiquetaFila,
                { class: classe },
                el(etiquetaNom, etiquetaNom === 'th' ? { scope: 'row' } : {}, boto),
                valors.map(text => el(etiquetaValor, {}, imprimeixValor(text, linia)))
            );
            return que ? apunta(linia, node, boto) : node;
        }
        function barra(id, escriu) {
            const linia = Linia.deNombre(id, doc.nodes);
            const nom = `${linia.nom}: ${model.text(id)}`;
            const boto = el('button', { 'type': 'button', 'class': 'barra', 'aria-label': nom });
            return nombres.apunta(id, apunta(linia, boto, boto), escriu);
        }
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
                    files.map(dades => fila(dades, ['div', 'dt', 'dd']))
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
                    files.map(dades => fila(dades, ['tr', 'th', 'td']))
                ),
            text: ({ text, classe }) => el('p', { class: classe }, imprimeix(text)),
            marca: ({ logo, nom }) => el('p', { class: 'marca' }, icona(logo), nom),
            barres: bloc => ambGrafic(Grafics.barres(bloc, barra)),
            esglaons: bloc => ambGrafic(Grafics.esglaons(bloc)),
        };

        // ── Les zones: columnes de blocs, com a les factures de debò ───────
        function zona({ id, estil = id, titol, nom = titol, que, cal, cos }, cara) {
            imprimint = zones[id] = { id, cara, nom, que, cal, linies: [] };
            imprimint.lupa = el('button', { 'type': 'button', 'class': 'lupa', 'aria-label': nom });
            imprimint.node = el(
                'section',
                { class: `zona zona-${estil}` },
                imprimint.lupa,
                titol && el('h2', {}, titol),
                cos.map(bloc => (typeof bloc === 'string' ? el('p', {}, imprimeix(bloc)) : BLOCS[bloc.tipus](bloc)))
            );
            return imprimint.node;
        }
        const cares = fulls.map(({ marca: empresa, estil = '', franges }) => {
            const cara = el('div', { class: `cara ${estil} de-${empresa}` });
            const columna = zonesSeves =>
                el(
                    'div',
                    {},
                    zonesSeves.map(dades => zona(dades, cara))
                );
            cara.append(
                ...franges.map(columnes =>
                    el('div', { class: `franja columnes-${columnes.length}` }, columnes.map(columna))
                )
            );
            return cara;
        });
        const totes = Object.values(zones);

        // ── Mirar ──────────────────────────────────────────────────────────
        const foto = Foto.crea(cares, gest, quina);
        let vista; // el que es mira: { deProp, clares, enquadra }
        let quanToquen = null;
        let quanAllunyin = null;
        let perLinies = true;
        let enlaire = false; // si algú s'ha allunyat amb la roda, només per veure on era

        function mira(on, nomesAquestes) {
            const full = esFull(on) && cares[on.slice(4) - 1];
            const deProp = on !== 'tot' && !full;
            const mirades = deProp
                ? [on].flat().map(id => zones[id])
                : totes.filter(({ cara }) => !full || cara === full);
            const clares = nomesAquestes ? mirades.filter(({ id }) => nomesAquestes.includes(id)) : mirades;
            vista = {
                deProp,
                clares,
                enquadra: () => (deProp ? acosta(mirades) : foto.sencers(full ? [full] : cares)),
            };
            foto.node.classList.toggle('de-prop', deProp);
            foto.node.classList.toggle('tot', on === 'tot');
            for (const zona of totes) {
                const clara = clares.includes(zona);
                zona.node.classList.toggle('clara', clara);
                zona.node.setAttribute('aria-hidden', !clara); // el lector de pantalla tampoco no s'hi entreté
                zona.lupa.tabIndex = clara ? 0 : -1;
            }
            torna();
        }
        function acosta(mirades) {
            const { cara } = mirades[0];
            const marcats = mirades.flatMap(({ node }) => [...node.querySelectorAll('[data-marca]')]);
            foto.aProp({
                cara,
                lloc: uneix(mirades.map(({ node }) => lloc(node, cara))),
                fila: marcats.length ? uneix(marcats.map(node => lloc(node, cara))) : undefined,
            });
        }
        /** Torna on s'era després d'haver-se allunyat. */
        function torna() {
            enlaire = false;
            prepara();
            vista.enquadra();
        }

        // ── Tocar ──────────────────────────────────────────────────────────
        /** Què es pot tocar ara: de lluny, les zones; de prop, totes les línies. */
        function prepara() {
            const actiu = Boolean(quanToquen) && !enlaire;
            for (const zona of totes) {
                const clara = actiu && vista.clares.includes(zona);
                zona.lupa.hidden = vista.deProp && quanAllunyin ? clara : !clara || vista.deProp;
                for (const { node, boto } of zona.linies) {
                    boto.disabled = !clara || !vista.deProp || !perLinies;
                    node.classList.toggle('tocable', !boto.disabled);
                }
            }
            foto.node.classList.toggle('enlaire', enlaire);
            // Si només es mira de lluny, per al lector de pantalla és una imatge
            const imatge = !vista.deProp && !quanToquen;
            foto.escena.inert = imatge;
            foto.node.setAttribute('role', imatge ? 'img' : 'region');
            foto.node.setAttribute('aria-label', imatge ? descripcio : 'El paper');
        }
        function toca(target) {
            const zona = (quanAllunyin ? totes : vista.clares).find(({ node }) => node.contains(target));
            if (quanToquen && zona)
                quanToquen({ zona, linia: zona.linies.find(l => !l.boto.disabled && l.node.contains(target)) });
        }
        foto.node.addEventListener('click', ({ target }) => (enlaire ? torna() : toca(target)));

        function gest(cap, target) {
            if (cap === 'prop') {
                if (enlaire) torna();
                else if (!vista.deProp) toca(target);
            } else if (vista.deProp && !enlaire) {
                if (quanAllunyin) return quanAllunyin();
                enlaire = true;
                prepara();
                foto.sencers(cares);
            }
        }

        function pinta(nou = model) {
            grafics.forEach(grafic => grafic.pinta(nou));
            nombres.pinta(nou);
        }

        pinta();
        return {
            node: foto.node,
            pinta,
            mira,
            marca: nombres.marca,
            amaga: nombres.amaga,
            escolta(fes, { allunya, linies = true } = {}) {
                [quanToquen, quanAllunyin, perLinies] = [fes, allunya, linies];
                if (vista) prepara();
            },
            hiCabenTots: foto.hiCabenTots,
            esFull,
            nomDe: full => fulls[full - 1].nom,
            /** La zona d'aquest lloc ('full2', per exemple) on hi ha una línia amb un d'aquests ids. */
            onEs: ids => vista.clares.find(({ linies }) => linies.some(l => l.ids.some(id => ids.includes(id)))),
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
