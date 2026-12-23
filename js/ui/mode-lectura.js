/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/mode-lectura.js
 * ROL: «Investiga»: el document pas a pas (`lectura`). En qualsevol moment, tocar un
 *      nombre del full n'obre la fitxa: què és, d'on surt i per a què serveix.
 *      Un pas pot portar:
 *        apunts  el que ja s'ha trobat, posat a la pissarra per comparar-ho
 *        tria    opcions per triar-ne una a primera vista; més endavant, un altre pas
 *                ho recull amb un `text` per a cada opció: { opció: text, cap: text }
 *      Tots els modes tenen la mateixa forma: crea(context) → { node, comenca, toca }.
 *        node       el que va dins del panell
 *        comenca()  quan el full i el panell ja són a la pàgina
 *        toca(id)   quan es toca un nombre del full
 *        mira(zona) quan es toca una zona de la foto (només aquí): se'n veu la fitxa
 * DEPENDÈNCIES: js/ui/dom.js, js/ui/formula.js
 * ============================================================================
 */
'use strict';

const ModeLectura = (() => {
    const { el, boto, ambValors, progres } = Dom;

    function crea({ doc, model, full, sessio, vesAMode }) {
        const passos = doc.lectura;
        const ultim = passos.length - 1;
        let pas = 0;

        const cos = el('div', { 'class': 'cos', 'aria-live': 'polite' });
        const punts = progres('Pas');
        const enrere = boto('Enrere', () => vesA(pas - 1));
        const seguent = boto('Següent', () => (pas < ultim ? vesA(pas + 1) : vesAMode('practica')), 'principal');
        const torna = boto('Torna als passos', () => vesA(pas), 'principal');

        function mostra(esFitxa, ...fills) {
            cos.replaceChildren(...fills);
            cos.scrollTop = 0;
            torna.hidden = !esFitxa;
            for (const node of [enrere, punts.node, seguent]) node.hidden = esFitxa;
        }

        function vesA(nou) {
            pas = nou;
            const { titol, text, mira, apunts, tria, ...retoladors } = passos[pas];
            const deLluny = mira === 'tot' || mira === 'net';
            const escrit = typeof text === 'string' ? text : text[sessio.triada ?? 'cap'];
            full.marca(retoladors, mira ?? retoladors.groc[0]);
            mostra(
                false,
                el('h2', {}, titol),
                el('p', {}, ambValors(escrit, model.text)),
                ...(tria ? [opcions(tria)] : []),
                apunts ? taulaApunts(apunts) : el('p', { class: 'petit' }, deLluny ? full.busca : full.ajuda)
            );
            punts.pinta(
                passos.map((_, i) => (i < pas ? 'fet' : '')),
                pas
            );
            enrere.disabled = pas === 0;
            seguent.textContent = pas < ultim ? 'Següent' : 'Practica';
        }

        function opcions(tria) {
            const botons = tria.map(opcio =>
                boto(opcio, () => {
                    sessio.triada = opcio;
                    pinta();
                })
            );
            const pinta = () =>
                botons.forEach((node, i) => node.setAttribute('aria-pressed', tria[i] === sessio.triada));
            pinta();
            return el('div', { class: 'opcions' }, botons);
        }

        /** `apunts`: { columnes: [noms], files: [[nom, id, id…]] } */
        function taulaApunts({ columnes, files }) {
            return el(
                'table',
                { class: 'apunts' },
                el(
                    'tr',
                    {},
                    el('td'),
                    columnes.map(nom => el('th', { scope: 'col' }, nom))
                ),
                files.map(([nom, ...ids]) =>
                    el(
                        'tr',
                        {},
                        el('th', { scope: 'row' }, nom),
                        ids.map(id => el('td', {}, model.text(id)))
                    )
                )
            );
        }

        /** La fitxa d'un nombre. `mira`: porta el full fins al nombre (quan s'hi arriba des del panell). */
        function fitxa(id, mira) {
            const { nom, que, dada } = model.nodes[id];
            const desti = model.desti(id);
            const estira = altre => fitxa(altre, true);
            const seccio = (titol, contingut) => [el('h3', {}, titol), contingut];
            full.marca({ groc: [id], blau: model.origen(id) }, mira && id);
            mostra(
                true,
                el('h2', {}, `${nom}: `, el('span', { class: 'tros groc' }, model.text(id))),
                el('p', {}, que),
                ...(dada ? [] : seccio('D’on surt', Formula.crea(model, id, { quanToca: estira }))),
                ...(desti.length
                    ? seccio(
                          'Serveix per calcular',
                          el(
                              'div',
                              { class: 'destins' },
                              desti.map(altre => boto(model.nodes[altre].nom, () => estira(altre)))
                          )
                      )
                    : [])
            );
        }

        return {
            node: [cos, el('div', { class: 'accions' }, enrere, punts.node, seguent, torna)],
            comenca: () => vesA(0),
            toca: id => fitxa(id),
            mira: ({ nom, que }) =>
                mostra(true, el('h2', {}, nom), el('p', {}, que), el('p', { class: 'petit' }, full.ajuda)),
        };
    }

    return { crea };
})();
