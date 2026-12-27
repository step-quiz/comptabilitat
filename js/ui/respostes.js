/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/respostes.js
 * ROL: Les maneres de respondre una pregunta, una per tipus (js/motor/preguntes.js):
 *      tocar una línia del paper, escriure un nombre, triar o moure un mando. Cada una rep
 *        p, model, paper        la pregunta i on es fa
 *        respon(resposta, errada)  la dona per contestada; si encara queda un intent,
 *                               crida errada()
 *        encaraNo(…text)        diu l'error i, tot seguit, la pista
 *        demana(text)           canvia el que es demana, si la resposta va per parts
 *        lliure                 si el paper es mira per lliure (js/ui/explora.js)
 *      i torna { demana, controls, toca, acaba }: què s'ha de fer, on es fa, què s'ha de fer
 *      quan es toca una línia, si es mira per lliure, i, quan ja està contestada, el que en
 *      queda a la pissarra i el que n'han de saber els textos.
 * DEPENDÈNCIES: js/motor/, js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Respostes = (() => {
    const { el, boto } = Dom;

    /** Si es mira tot un full, primer s'ha de trobar la zona (sense penalització) i després la línia. */
    function toca({ p, paper, respon, encaraNo, demana, lliure }) {
        function linia({ linia: tocada }) {
            if (!tocada) return;
            respon(tocada.ids, () => {
                paper.marca({ rosa: tocada.marques });
                encaraNo(`Has tocat «${tocada.nom}».`);
            });
        }
        function zona({ zona: tocada }) {
            if (tocada !== paper.onEs(p.toca)) return encaraNo(`Això és «${tocada.nom}».`);
            demana('La resposta és en aquesta part. Ara toca-la.');
            paper.escolta(linia);
            paper.mira(tocada.id);
        }
        if (lliure) return { demana: 'Busca la resposta al paper, i toca-la.', toca: linia };
        const perZones = paper.esFull(p.mira);
        paper.escolta(perZones ? zona : linia);
        return { demana: perZones ? 'Toca la part del paper on creus que és.' : 'Toca la resposta al paper.' };
    }

    function escriu({ p, model, respon, encaraNo }) {
        const { valor, node } = Preguntes.esperat(p, model);
        const camp = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off' });
        function envia(e) {
            e.preventDefault();
            const nombre = Format.llegeix(camp.value);
            if (Number.isNaN(nombre)) return camp.focus();
            respon(nombre, () => {
                encaraNo(); // el nombre que ha escrit encara és a la casella
                camp.select();
            });
        }
        return {
            demana: p.falta && `Al lloc del «?» hi ha d’haver aquest nombre: «${node.nom}».`,
            controls: [el('form', { onsubmit: envia }, camp, node.unitat, el('button', { class: 'boto' }, 'Comprova'))],
            camp,
            acaba: () => ({ textos: { resposta: Format.text(valor, node) } }),
        };
    }

    function tria({ p, model, respon, encaraNo }) {
        const llista = [...Preguntes.opcions(p, model)];
        // Al document, la primera és la bona: a la pantalla van per ordre alfabètic
        if (p.tria) llista.sort((a, b) => a.localeCompare(b, 'ca', { numeric: true }));
        const opcio = text => {
            const node = boto(text, () =>
                respon(text, () => {
                    node.disabled = true;
                    encaraNo();
                })
            );
            return node;
        };
        return { controls: [el('div', { class: 'opcions' }, llista.map(opcio))] };
    }

    /** Es mou un nombre i el paper es torna a calcular sencer: groc, el que es mou; blau, el que canvia de retruc. */
    function mou({ p, model, paper, respon }) {
        const { nom, min, max, pas, inici, canvia, punt } = p.mou;
        const camp = el('input', { type: 'range', min, max, step: pas, oninput: mostra, onchange: comprova });
        const posicio = el('output');
        const totals = p.resultats.map(({ id, nom: deQue }) => {
            const [ara, abans] = [el('b'), el('span', { 'class': 'petit', 'data-sense-frases': '' })];
            return { id, ara, abans, node: el('p', {}, el('span', {}, `${deQue} `, abans), ara) };
        });
        let nou = model;

        function mostra() {
            const canvis = canvia(Number(camp.value), model);
            nou = model.amb(canvis);
            const canviat = id => nou.valor(id) !== model.valor(id);
            const mogut = id => id in canvis || p.groc?.includes(id);
            const tots = Object.keys(model.nodes).filter(canviat);
            paper.pinta(nou);
            paper.marca({ groc: tots.filter(mogut), blau: tots.filter(id => !mogut(id)) });
            posicio.textContent = Format.text(Number(camp.value), p.mou);
            camp.setAttribute('aria-valuetext', posicio.textContent);
            for (const { id, ara, abans } of totals) {
                ara.textContent = nou.text(id);
                abans.textContent = canviat(id) && !punt ? `(abans, ${model.text(id)})` : '';
            }
        }
        /** Només quan es deixa anar: passar-hi per sobre no compta. */
        function comprova() {
            if (p.fet(nou, model)) respon(nou);
        }

        camp.value = inici(model);
        mostra();
        const controls = [
            el('label', { class: 'mando' }, nom, posicio, camp),
            el(
                'div',
                { class: 'totals' },
                totals.map(({ node }) => node)
            ),
        ];
        return {
            controls,
            acaba() {
                if (!p.fet(nou, model)) {
                    camp.value = p.fins;
                    mostra();
                }
                camp.disabled = true;
                return { model: nou, queda: controls, textos: { abans: model.text(p.resultats[0].id) } };
            },
        };
    }

    return { toca, falta: escriu, escriu, tria, vota: tria, mou };
})();
