/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/full.js
 * ROL: El full: la còpia neta de la factura o de les ofertes. Dibuixa els blocs
 *      del document. No sap res dels modes; només:
 *        pinta(model)                    posa al dia els nombres i els gràfics
 *        marca({ groc, blau, … }, mira)  hi passa el retolador i va fins a `mira`
 *        amaga(id)                       esborra un nombre (hi queda un «?»)
 *        activa(si)                      si els nombres es poden tocar
 *        ajuda                           què s'hi pot fer, en una frase
 * DEPENDÈNCIES: js/ui/dom.js, js/ui/nombres.js, js/ui/grafics.js
 * ============================================================================
 */
'use strict';

const Full = (() => {
    const { el, icona } = Dom;
    const DIU_UNITAT = /[€%]|kWh|m³/;

    function crea(doc, model, quanToca) {
        const nombres = Nombres.crea(model, quanToca);
        const grafics = [];
        const blocs = {}; // les seccions que tenen `id`

        // ── Blocs ──────────────────────────────────────────────────────────
        function taula({ columnes, files }) {
            // Si la columna ja diu la unitat (kWh, €), hi va el nombre sol
            const ambUnitat = !columnes?.some(columna => DIU_UNITAT.test(columna));
            const cella = id => nombres.escrit(id, m => (ambUnitat ? m.text(id) : m.numero(id)));
            const quantes = Math.max(...files.map(fila => fila.nombres.length));
            const capcalera = () =>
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
            const fila = ({ nom, nombres: ids, destaca, suma }) =>
                el(
                    'tr',
                    { class: destaca ? 'destaca' : suma && 'suma' },
                    el('th', { scope: 'row' }, nom),
                    ids.map(id => el('td', {}, id && cella(id)))
                );
            return el(
                'table',
                { class: `columnes-${quantes}` },
                columnes && capcalera(),
                el('tbody', {}, files.map(fila))
            );
        }

        /** Un gràfic, com es llegeix (si cal) i la taula amb els seus nombres. */
        function ambGrafic(grafic, bloc) {
            grafics.push(grafic);
            return [grafic.node, bloc.clau && el('p', { class: 'clau' }, bloc.clau), taula(bloc)];
        }

        const BLOCS = {
            taula,
            barres: bloc => ambGrafic(Grafics.barres(bloc, nombres.boto), bloc),
            esglaons: bloc => ambGrafic(Grafics.esglaons(bloc), bloc),
            parts: bloc => ambGrafic(Grafics.parts(bloc), bloc),
        };

        const { logo, emissor, titol, detall, avis } = doc.capcalera;
        const node = el(
            'article',
            { 'class': 'full', 'aria-label': doc.nom },
            el(
                'header',
                {},
                icona(logo),
                el('p', { class: 'emissor' }, emissor),
                el('h1', {}, titol),
                el('p', {}, detall)
            ),
            doc.full.map(bloc => {
                const seccio = el(
                    'section',
                    { class: `bloc-${bloc.tipus}` },
                    bloc.titol && el('h2', {}, bloc.titol),
                    BLOCS[bloc.tipus](bloc)
                );
                if (bloc.id) blocs[bloc.id] = seccio;
                return seccio;
            }),
            el('p', { class: 'avis' }, avis)
        );

        // ── El que en fan els modes ────────────────────────────────────────
        function pinta(nou = model) {
            grafics.forEach(grafic => grafic.pinta(nou)); // primer els gràfics: fixen l'escala de les barres
            nombres.pinta(nou);
        }

        function marca(retoladors = {}, mira) {
            nombres.marca(retoladors);
            node.classList.toggle('amb-marques', Object.keys(retoladors).length > 0);
            if (mira) vesA(mira);
        }

        /** Porta el full fins a un bloc sencer, si `on` n'és l'id, o fins a un nombre. */
        function vesA(on) {
            const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
            if (on in blocs) blocs[on].scrollIntoView({ block: 'start', behavior });
            else nombres.botonsDe(on)[0]?.scrollIntoView({ block: 'center', behavior });
        }

        pinta();
        return {
            node,
            pinta,
            marca,
            amaga: nombres.amaga,
            activa: nombres.activa,
            ajuda: 'Toca qualsevol nombre del full i veuràs d’on surt.',
        };
    }

    return { crea };
})();
