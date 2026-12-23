/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/mode-practica.js
 * ROL: «Practica»: les preguntes del document, d'una en una i amb dos intents. Al
 *      primer error, una pista que no diu la resposta; al segon, la solució.
 * DEPENDÈNCIES: js/motor/format.js, js/motor/preguntes.js, js/ui/dom.js, js/ui/formula.js
 * ============================================================================
 */
'use strict';

const ModePractica = (() => {
    const { el, boto, ambValors, progres } = Dom;
    const AMB_RATOLI = matchMedia('(hover: hover)').matches;

    function crea({ doc, model, full, sessio, vesAMode }) {
        // La ronda es desa a la sessió: es pot anar a «Investiga» i tornar sense perdre-la
        const novaRonda = () => (sessio.ronda = Preguntes.crea(doc.practica, model));
        if (!sessio.ronda) novaRonda();
        if (sessio.ronda.resolta) sessio.ronda.seguent();

        const cos = el('div', { class: 'cos', tabindex: -1 });
        const resposta = el('div', { class: 'resposta' });
        const missatge = el('div', { 'class': 'missatge', 'aria-live': 'polite' });
        const punts = progres('Pregunta');
        const seguent = boto(
            'Següent',
            () => {
                sessio.ronda.seguent();
                mostra();
            },
            'principal'
        );
        const accions = el('div', { class: 'accions' });

        // ── Com es respon cada tipus de pregunta ───────────────────────────
        function escriure(unitat) {
            const camp = el('input', {
                'id': 'resposta',
                'type': 'text',
                'inputmode': 'decimal',
                'autocomplete': 'off',
                'aria-label': 'La teva resposta',
            });
            const envia = event => {
                event.preventDefault();
                const x = Format.llegeix(camp.value);
                if (Number.isNaN(x)) camp.focus();
                else respon(x);
            };
            return el('form', { onsubmit: envia }, camp, unitat, el('button', { class: 'boto' }, 'Comprova'));
        }
        // Per ordre alfabètic: als documents la bona és la primera, i aquí no s'ha de notar.
        // Una opció que no és bona desapareix: deixa lloc a la pista i no es pot tornar a triar.
        const triar = opcions =>
            [...opcions].sort().map(opcio => {
                const node = boto(opcio, () => {
                    node.remove();
                    respon(opcio);
                });
                return node;
            });
        const CONTROLS = {
            toca: () => [],
            falta: p => [escriure(model.nodes[p.falta].unitat)],
            escriu: p => [escriure(p.unitat)],
            tria: p => triar(p.tria),
        };

        // ── Una pregunta ───────────────────────────────────────────────────
        function mostra() {
            const { ronda } = sessio;
            if (ronda.acabada) return acaba();
            const p = ronda.pregunta;
            full.amaga(p.falta ?? null);
            full.activa(Boolean(p.toca)); // els nombres només es toquen quan la resposta és un nombre del full
            full.marca(p.falta ? { groc: [p.falta] } : {}, p.mira ?? p.falta ?? 'tot'); // si s'ha de buscar, de lluny
            resposta.replaceChildren(...CONTROLS[Preguntes.tipus(p)](p));
            missatge.replaceChildren();
            cos.replaceChildren(
                el('h2', {}, p.text ?? `S’ha esborrat un nombre: «${model.nodes[p.falta].nom}». Quin és?`),
                ...(p.toca && full.busca ? [el('p', { class: 'petit' }, full.busca)] : []),
                resposta,
                missatge
            );
            accions.replaceChildren(punts.node, seguent);
            pintaProgres();
            const camp = AMB_RATOLI && resposta.querySelector('input'); // amb el dit, el teclat taparia el full
            (camp || cos).focus({ preventScroll: true });
        }

        function pintaProgres() {
            punts.pinta(sessio.ronda.resultats, sessio.ronda.index);
            seguent.hidden = !sessio.ronda.resolta;
        }

        function respon(que) {
            const { ronda } = sessio;
            if (ronda.resolta) return;
            const p = ronda.pregunta;
            const estat = ronda.respon(que);
            if (estat === 'pista') {
                if (p.toca) full.marca({ rosa: [que] });
                diu('rosa', p.toca ? `Això és «${model.nodes[que].nom}».` : 'Encara no.', p.pista);
                return;
            }
            const be = estat === 'be';
            const bones = p.toca ?? (p.falta ? [p.falta] : []);
            full.amaga(null);
            const blau = p.falta ? model.origen(p.falta) : [];
            if (bones.length) full.marca({ verd: bones, blau }, !be && (p.mira ?? bones[0]));
            if (p.tria) resposta.replaceChildren(el('p', {}, el('b', { class: 'tros verd' }, p.tria[0])));
            resposta.querySelectorAll('input, button').forEach(control => (control.disabled = true));
            if (be) diu('verd', 'Molt bé!', explicacio(p));
            else diu('rosa', 'La resposta és en verd.', explicacio(p));
            pintaProgres();
            seguent.focus({ preventScroll: true });
        }

        function explicacio(p) {
            if (p.falta) return Formula.crea(model, p.falta, { color: 'verd' });
            const [abans, despres] = p.perque.split('{resposta}');
            if (despres === undefined) return ambValors(abans, model.text);
            const { valor, node } = Preguntes.esperat(p, model);
            return [
                ambValors(abans, model.text),
                el('b', { class: 'tros verd' }, Format.text(valor, node)),
                ambValors(despres, model.text),
            ];
        }

        function diu(color, titol, text) {
            missatge.replaceChildren(el('p', {}, el('b', { class: `tros ${color}` }, titol)), el('div', {}, text));
            missatge.scrollIntoView({ block: 'nearest' });
        }

        // ── El final de la ronda ───────────────────────────────────────────
        function acaba() {
            const { resultats } = sessio.ronda;
            const quantes = resultat => resultats.filter(r => r === resultat).length;
            full.marca();
            full.activa(false);
            cos.replaceChildren(
                el('h2', {}, `${quantes('primera')} de ${resultats.length} a la primera`),
                el(
                    'p',
                    {},
                    quantes('fallada')
                        ? 'Fes un cop d’ull a «Investiga» i torna-hi. Les preguntes són les mateixes.'
                        : 'Ja saps llegir aquest document. Ara prova de canviar-ne els nombres.'
                )
            );
            const tornaHi = () => {
                novaRonda();
                mostra();
            };
            accions.replaceChildren(
                boto('Torna-hi', tornaHi),
                boto('I si…?', () => vesAMode('prova'), 'principal')
            );
            cos.focus({ preventScroll: true });
        }

        return { node: [cos, accions], comenca: mostra, toca: respon };
    }

    return { crea };
})();
