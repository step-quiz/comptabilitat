/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/full.js
 * ROL: El full: el paper de la factura o de les ofertes. Dibuixa els blocs del
 *      document i cada nombre és un botó. No sap res dels modes; només:
 *        pinta(model)                    posa al dia els nombres i els gràfics
 *        marca({ groc, blau, … }, mira)  hi passa el retolador i va fins a `mira`
 *        amaga(id)                       esborra un nombre (hi queda un «?»)
 *        activa(si)                      si els nombres es poden tocar
 * DEPENDÈNCIES: js/ui/dom.js, js/ui/grafics.js
 * ============================================================================
 */
'use strict';

const Full = (() => {
    const { el, icona } = Dom;
    const DIU_UNITAT = /[€%]|kWh|m³/;

    function crea(doc, modelInicial, quanToca = () => {}) {
        let model = modelInicial;
        let amagat = null;
        const botons = []; // { id, boto, escriu }: un mateix nombre pot sortir més d'un cop al full
        const grafics = [];
        const blocs = {}; // les seccions que tenen `id`

        /** El botó d'un nombre. `escriu(model)` el posa al dia. */
        function nombre(id, escriu, classe = '') {
            const boto = el('button', { type: 'button', class: `nombre ${classe}`, onclick: () => quanToca(id) });
            botons.push({ id, boto, escriu });
            return boto;
        }

        /** Un nombre escrit. Si la columna ja diu la unitat (kWh, €), hi va el nombre sol. */
        function cella(id, ambUnitat) {
            const text = el('span');
            const boto = nombre(
                id,
                m => (text.textContent = id === amagat ? '?' : ambUnitat ? m.text(id) : m.numero(id))
            );
            boto.append(text);
            return boto;
        }

        // ── Blocs ──────────────────────────────────────────────────────────
        function taula({ columnes, files }) {
            const ambUnitat = !columnes?.some(columna => DIU_UNITAT.test(columna));
            const quantes = Math.max(...files.map(({ nombres }) => nombres.length));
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
            const fila = ({ nom, nombres, destaca, suma }) =>
                el(
                    'tr',
                    { class: destaca ? 'destaca' : suma && 'suma' },
                    el('th', { scope: 'row' }, nom),
                    nombres.map(id => el('td', {}, id && cella(id, ambUnitat)))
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
            barres: bloc => ambGrafic(Grafics.barres(bloc, nombre), bloc),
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
            model = nou;
            grafics.forEach(grafic => grafic.pinta(model)); // primer els gràfics: fixen l'escala de les barres
            for (const { id, boto, escriu } of botons) {
                escriu(model);
                boto.classList.toggle('amagat', id === amagat);
                boto.setAttribute(
                    'aria-label',
                    `${model.nodes[id].nom}: ${id === amagat ? 'esborrat' : model.text(id)}`
                );
            }
        }

        function marca(retoladors = {}, mira) {
            const colorDe = id => Object.keys(retoladors).find(color => retoladors[color].includes(id));
            for (const { id, boto } of botons) {
                const color = colorDe(id);
                if (color) boto.dataset.marca = color;
                else delete boto.dataset.marca;
            }
            node.classList.toggle('amb-marques', Object.keys(retoladors).length > 0);
            if (mira) vesA(mira);
        }

        /** Porta el full fins a un bloc sencer, si `on` n'és l'id, o fins a un nombre. */
        function vesA(on) {
            const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
            if (on in blocs) blocs[on].scrollIntoView({ block: 'start', behavior });
            else botons.find(({ id }) => id === on)?.boto.scrollIntoView({ block: 'center', behavior });
        }

        function amaga(id) {
            amagat = id;
            pinta();
        }

        const activa = si => botons.forEach(({ boto }) => (boto.disabled = !si));

        pinta();
        return { node, pinta, marca, amaga, activa };
    }

    return { crea };
})();
