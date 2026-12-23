/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/app.js
 * ROL: Les adreces i la portada. L'adreça ho diu tot:
 *        (res)            la portada
 *        #llum            un document, en mode «Llegeix»
 *        #llum-practica   el mateix document en un altre mode
 *      Així el professorat pot enllaçar directament a unes preguntes.
 * DEPENDÈNCIES: tots els altres fitxers de js/ (l'ordre és a index.html).
 * ============================================================================
 */
'use strict';

(() => {
    const { el, icona, ambValors } = Dom;
    const pagina = document.getElementById('pagina');
    const sessions = {}; // el que cada document ha de recordar en canviar de mode

    const MODES = {
        lectura: { nom: 'Llegeix', mode: ModeLectura },
        practica: { nom: 'Practica', mode: ModePractica },
        prova: { nom: 'I si…?', mode: ModeProva },
    };
    const adreca = (id, mode) => (mode === 'lectura' ? `#${id}` : `#${id}-${mode}`);

    // ── La portada: els papers sobre la taula ──────────────────────────────
    function obrePortada() {
        const paper = ([id, doc]) => {
            const { pregunta, groc } = doc.portada;
            const model = Model.crea(doc.nodes);
            const full = Full.crea(doc, model);
            full.marca({ groc });
            return el(
                'article',
                { class: 'paper' },
                el('h2', {}, el('a', { href: adreca(id, 'lectura') }, doc.nom)),
                el('p', {}, ambValors(pregunta, model.text)),
                el('div', { class: 'miniatura', inert: true }, full.node)
            );
        };
        const pendents = `${EN_PREPARACIO.slice(0, -1).join(', ')} i ${EN_PREPARACIO.at(-1)}`;
        document.title = 'Comptes clars · Step Quiz';
        pagina.replaceChildren(
            el(
                'main',
                { class: 'portada' },
                el('h1', {}, 'Comptes clars'),
                el('p', { class: 'lema' }, 'Tria un paper i toca els nombres: veuràs d’on surt cada un.'),
                el('div', { class: 'papers' }, Object.entries(Documents).map(paper)),
                el('p', {}, `En preparació: ${pendents}.`)
            )
        );
    }

    // ── Un document: el full i el panell, amb una pestanya per mode ────────
    function obreDocument(id, nomMode) {
        const doc = Documents[id];
        const model = Model.crea(doc.nodes);
        const full = Full.crea(doc, model, tocat => mode.toca(tocat));
        const sessio = (sessions[id] ??= {});
        const vesAMode = clau => (location.hash = adreca(id, clau));
        const mode = MODES[nomMode].mode.crea({ doc, model, full, sessio, vesAMode });
        const pestanya = ([clau, { nom }]) =>
            el('a', { 'href': adreca(id, clau), 'aria-current': clau === nomMode && 'page' }, nom);

        document.title = `${doc.nom} · Comptes clars`;
        pagina.replaceChildren(
            el(
                'main',
                { class: 'taula' },
                el('a', { class: 'torna', href: '#' }, icona('enrere'), 'Comptes clars'),
                full.node,
                el(
                    'section',
                    { 'class': 'panell', 'aria-label': 'Explicació' },
                    el('nav', { 'aria-label': 'Què vols fer' }, Object.entries(MODES).map(pestanya)),
                    mode.node
                )
            )
        );
        mode.comenca();
    }

    function navega() {
        const [id, nomMode = 'lectura'] = location.hash.slice(1).split('-');
        scrollTo(0, 0);
        if (Object.hasOwn(Documents, id) && Object.hasOwn(MODES, nomMode)) obreDocument(id, nomMode);
        else obrePortada();
    }

    addEventListener('hashchange', navega);
    navega();
})();
