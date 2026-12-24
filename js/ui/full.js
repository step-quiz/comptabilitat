/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/full.js
 * ROL: La còpia neta de la factura o de les ofertes. Només es fa servir a «I si…?»,
 *      perquè els nombres d'un paper imprès no poden canviar i els d'aquest, sí.
 *      Té les mateixes funcions que el paper de la foto (paper.js):
 *        pinta(model)          posa al dia els nombres i els gràfics
 *        marca({ groc, … })    hi passa el retolador
 *        mira(bloc)            va fins a un bloc que tingui `id`; amb 'tot', a dalt
 *      Un bloc amb `nivell: 2` només hi és a partir de Batxillerat, com les preguntes.
 * DEPENDÈNCIES: js/motor/preguntes.js, js/ui/dom.js, js/ui/nombres.js, js/ui/grafics.js
 * ============================================================================
 */
'use strict';

const Full = (() => {
    const { el, icona } = Dom;
    const DIU_UNITAT = /[€%]|kWh|m³/;

    function crea(doc, model, nivell) {
        const { capcalera } = doc.prova;
        const full = Preguntes.delNivell(doc.prova.full, nivell);
        const nombres = Nombres.crea(model);
        const grafics = [];
        const blocs = {}; // les seccions que tenen `id`

        // ── Blocs ──────────────────────────────────────────────────────────
        function taula({ columnes, files }) {
            // Si la columna ja diu la unitat (kWh, €), hi va el nombre sol
            const ambUnitat = !columnes?.some(columna => DIU_UNITAT.test(columna));
            const cella = id => nombres.escrit(id, m => (ambUnitat ? m.text(id) : m.numero(id)));
            const quantes = Math.max(...files.map(fila => fila.nombres.length));
            const noms = () =>
                el(
                    'thead',
                    {},
                    el(
                        'tr',
                        {},
                        el('td'),
                        columnes.map(nom => el('th', { scope: 'col' }, nom))
                    )
                );
            const fila = ({ nom, nombres: ids, destaca, suma, corba }) =>
                el(
                    'tr',
                    { 'class': destaca ? 'destaca' : suma && 'suma', 'data-corba': corba },
                    el('th', { scope: 'row' }, nom),
                    ids.map(id => el('td', {}, id && cella(id)))
                );
            return el('table', { class: `columnes-${quantes}` }, columnes && noms(), el('tbody', {}, files.map(fila)));
        }

        /** Un gràfic, com es llegeix (si cal) i la taula amb els seus nombres. */
        function ambGrafic(grafic, bloc) {
            grafics.push(grafic);
            return [grafic.node, bloc.clau && el('p', { class: 'clau' }, bloc.clau), taula(bloc)];
        }
        const barra = (id, escriu) => nombres.apunta(id, el('div', { class: 'barra' }), escriu);

        const BLOCS = {
            taula,
            barres: bloc => ambGrafic(Grafics.barres(bloc, barra), bloc),
            esglaons: bloc => ambGrafic(Grafics.esglaons(bloc), bloc),
            parts: bloc => ambGrafic(Grafics.parts(bloc), bloc),
            corbes: bloc => ambGrafic(Grafics.corbes(bloc), bloc),
        };

        const { logo, emissor, titol, detall } = capcalera;
        const paper = el(
            'article',
            { 'class': 'full', 'aria-label': titol },
            el(
                'header',
                {},
                icona(logo),
                el('p', { class: 'emissor' }, emissor),
                el('h2', { class: 'titol' }, titol),
                el('p', {}, detall)
            ),
            full.map(bloc => {
                const seccio = el(
                    'section',
                    { class: `bloc-${bloc.tipus}` },
                    bloc.titol && el('h3', {}, bloc.titol),
                    BLOCS[bloc.tipus](bloc)
                );
                if (bloc.id) blocs[bloc.id] = seccio;
                return seccio;
            })
        );

        function pinta(nou = model) {
            grafics.forEach(grafic => grafic.pinta(nou)); // primer els gràfics: fixen l'escala de les barres
            nombres.pinta(nou);
        }
        function marca(retoladors = {}) {
            nombres.marca(retoladors);
            paper.classList.toggle(
                'amb-marques',
                Object.values(retoladors).some(ids => ids.length)
            );
        }

        pinta();
        return {
            // El paper és més llarg que la pantalla: es desplaça a dins del seu lloc
            node: el('div', { 'class': 'safata', 'tabindex': 0, 'role': 'region', 'aria-label': 'El paper' }, paper),
            pinta,
            marca,
            mira(bloc) {
                const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
                (blocs[bloc] ?? paper).scrollIntoView({ block: 'start', behavior });
            },
        };
    }

    return { crea };
})();
