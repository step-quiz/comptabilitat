/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/mode-prova.js
 * ROL: «I si…?»: es mouen uns quants nombres i el full es torna a calcular sencer.
 *      Groc, el que has canviat; blau, tot el que canvia de retruc. Els reptes
 *      donen un motiu per moure els mandos.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const ModeProva = (() => {
    const { el, boto, ambValors } = Dom;

    function crea({ doc, model: inicial, full }) {
        const { mandos, resultats, reptes, mira = mandos[0].id } = doc.prova;
        let model = inicial;
        let repte = 0;
        let superat = false;

        const enunciat = el('h2', { 'class': 'repte', 'aria-live': 'polite' });
        const nouRepte = boto(
            'Repte següent',
            () => {
                repte++;
                superat = false;
                torna();
            },
            'principal'
        );

        const totals = resultats.map(({ id, nom }) => {
            const valor = el('b');
            const abans = el('span', { class: 'petit' });
            return { id, valor, abans, node: el('p', {}, nom, abans, valor) };
        });

        // Per defecte, un mando canvia el seu nombre; amb `canvia`, les dades que digui el document
        const controls = mandos.map(({ id, nom, min, max, pas, canvia = x => ({ [id]: x }) }) => {
            const mou = () => {
                model = model.amb(canvia(Number(camp.value), inicial));
                pinta();
            };
            const valor = el('output');
            const camp = el('input', { id: `mando-${id}`, type: 'range', min, max, step: pas, oninput: mou });
            const dades = Object.keys(canvia(inicial.valor(id), inicial));
            return { id, dades, camp, valor, node: el('label', { class: 'mando' }, nom, valor, camp) };
        });
        const delsMandos = controls.flatMap(({ id, dades }) => [id, ...dades]);

        function pinta() {
            const canviat = id => model.valor(id) !== inicial.valor(id);
            const canvis = Object.keys(model.nodes).filter(canviat);
            full.pinta(model);
            const mogut = id => delsMandos.includes(id);
            full.marca(canvis.length ? { groc: canvis.filter(mogut), blau: canvis.filter(id => !mogut(id)) } : {});

            for (const { id, camp, valor } of controls) {
                valor.textContent = model.text(id);
                camp.setAttribute('aria-valuetext', model.text(id));
            }
            for (const { id, valor, abans } of totals) {
                valor.textContent = model.text(id);
                abans.textContent = canviat(id) ? `abans, ${inicial.text(id)}` : '';
            }
            pintaRepte();
        }

        function pintaRepte() {
            const { text, fet, perque } = reptes[repte];
            const ara = fet(model, inicial);
            superat ||= ara; // un cop fet, el botó del repte següent ja no se'n va
            nouRepte.hidden = !superat || repte === reptes.length - 1;
            enunciat.replaceChildren(
                ...(ara ? [el('span', { class: 'tros verd' }, 'Fet!'), ' ', ...ambValors(perque, model.text)] : [text])
            );
        }

        function torna() {
            model = inicial;
            controls.forEach(({ id, camp }) => (camp.value = inicial.valor(id)));
            pinta();
        }

        return {
            node: [
                el(
                    'div',
                    { class: 'cos' },
                    enunciat,
                    el(
                        'div',
                        { class: 'totals' },
                        totals.map(({ node }) => node)
                    ),
                    controls.map(({ node }) => node)
                ),
                el('div', { class: 'accions' }, boto('Torna al principi', torna), nouRepte),
            ],
            comenca() {
                full.activa(false);
                torna();
                full.marca({}, mira);
            },
            toca: () => {},
        };
    }

    return { crea };
})();
