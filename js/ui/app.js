/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/app.js
 * ROL: Les adreces i la portada. L'adreça ho diu tot:
 *        (res)            la portada, amb la foto de la primera factura
 *        #aigua-portada   la mateixa portada, amb la foto d'un altre document
 *        #llum            un document, en mode «Investiga»
 *        #llum-practica   el mateix document en un altre mode
 *      Així el professorat pot enllaçar directament a unes preguntes.
 * DEPENDÈNCIES: tots els altres fitxers de js/ (l'ordre és a index.html).
 * ============================================================================
 */
'use strict';

(() => {
    const { el, icona, omplePlantilla } = Dom;
    const pagina = document.getElementById('pagina');
    const sessions = {}; // el que cada document ha de recordar en canviar de mode

    const MODES = {
        lectura: { nom: 'Investiga', mode: ModeLectura },
        practica: { nom: 'Practica', mode: ModePractica },
        prova: { nom: 'I si…?', mode: ModeProva },
    };
    const adreca = (id, mode) => (mode === 'lectura' ? `#${id}` : `#${id}-${mode}`);

    /** Una pantalla: el paper a la taula i la pissarra al costat (al mòbil, a sota). */
    function munta(titol, { torna, paper, nomPanell, panell }) {
        document.title = titol;
        pagina.replaceChildren(
            el(
                'main',
                { class: `taula ${paper.matches('.foto') ? 'amb-foto' : ''}` },
                torna,
                el('section', { 'class': 'panell', 'aria-label': nomPanell }, panell),
                paper
            )
        );
    }

    // ── La portada: ha arribat una factura ─────────────────────────────────
    function obrePortada(id) {
        const doc = Documents[id];
        const altres = Object.entries(Documents).filter(([altre]) => altre !== id);
        const paper = Paper.crea(doc, Model.crea(doc.nodes));
        const dades = { nombres: Math.floor(paper.quants() / 10) * 10, passos: doc.lectura.length };
        const comenca = adreca(id, 'lectura');
        const pendents = `${EN_PREPARACIO.slice(0, -1).join(', ')} i ${EN_PREPARACIO.at(-1)}`;

        paper.node.addEventListener('click', () => (location.hash = comenca));
        munta('Comptes clars · Step Quiz', {
            torna: el('h1', { class: 'torna' }, 'Comptes clars'),
            paper: paper.node,
            nomPanell: 'Per començar',
            panell: el(
                'div',
                { class: 'cos obertura' },
                el('h2', {}, doc.portada.titol),
                el(
                    'p',
                    {},
                    omplePlantilla(doc.portada.text, clau => String(dades[clau]))
                ),
                el('a', { class: 'boto principal', href: comenca }, doc.portada.accio),
                el('h3', {}, 'També hi ha'),
                el(
                    'div',
                    { class: 'destins' },
                    altres.map(([altre, { nom }]) => el('a', { class: 'boto', href: adreca(altre, 'portada') }, nom))
                ),
                el('p', { class: 'petit' }, `En preparació: ${pendents}.`)
            ),
        });
    }

    // ── Un document: el paper i el panell, amb una pestanya per mode ───────
    function obreDocument(id, nomMode) {
        const doc = Documents[id];
        const model = Model.crea(doc.nodes);
        // Es llegeix i es practica amb la factura de debò; per canviar-ne els nombres cal la còpia neta
        const Tipus = doc.paper && nomMode !== 'prova' ? Paper : Full;
        const full = Tipus.crea(
            doc,
            model,
            tocat => mode.toca(tocat),
            zona => mode.mira?.(zona)
        );
        const sessio = (sessions[id] ??= {});
        const vesAMode = clau => (location.hash = adreca(id, clau));
        const mode = MODES[nomMode].mode.crea({ doc, model, full, sessio, vesAMode });
        const pestanya = ([clau, { nom }]) =>
            el('a', { 'href': adreca(id, clau), 'aria-current': clau === nomMode && 'page' }, nom);

        munta(`${doc.nom} · Comptes clars`, {
            torna: el('a', { class: 'torna', href: adreca(id, 'portada') }, icona('enrere'), 'Comptes clars'),
            paper: full.node,
            nomPanell: 'Explicació',
            panell: [el('nav', { 'aria-label': 'Què vols fer' }, Object.entries(MODES).map(pestanya)), mode.node],
        });
        mode.comenca();
    }

    function navega() {
        const [id, nomMode = 'lectura'] = location.hash.slice(1).split('-');
        const existeix = Object.hasOwn(Documents, id);
        scrollTo(0, 0);
        if (existeix && Object.hasOwn(MODES, nomMode)) obreDocument(id, nomMode);
        else obrePortada(existeix ? id : Object.keys(Documents)[0]);
    }

    addEventListener('hashchange', navega);
    navega();
})();
