/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/enllac.js
 * ROL: L'enllaç per passar una activitat a una classe, com a «operacions»: es tria què s'ha
 *      de fer, de quin nivell i per quina pregunta es comença, i es copia. Qui l'obre va
 *      directament a les preguntes, i el nivell ja no el pot canviar.
 * DEPENDÈNCIES: js/motor/preguntes.js, js/motor/adreca.js, js/ui/dom.js, js/ui/marc.js,
 *      js/ui/paper.js. L'adreça del web surt de <link rel="canonical">.
 * ============================================================================
 */
'use strict';

const ModeEnllac = (() => {
    const { el, boto } = Dom;
    const WEB = document.querySelector('link[rel="canonical"]').href;

    /**
     * `activitats`: [{ pantalla, nom, preguntes(nivell) }]; `preguntes` són els textos, si en té;
     * `nivells`: els que té el paper.
     */
    function crea({ id, paper, marc, activitats, nivells }) {
        const enllac = el('output', { class: 'enllac' });
        const obre = el('a', { class: 'boto' }, 'Obre');
        const copia = boto('Copia', copiaEnllac, 'principal');

        const fila = (nom, opcions) => {
            const tria = el('select', { onchange: actualitza });
            omple(tria, opcions);
            return { tria, node: el('label', {}, el('span', {}, nom), tria) };
        };
        const omple = (tria, opcions) =>
            tria.replaceChildren(...opcions.map((text, i) => el('option', { value: i }, text)));
        const que = fila(
            'Activitat',
            activitats.map(({ nom }) => nom)
        );
        const nivell = fila(
            'Nivell',
            nivells.map(n => Preguntes.NIVELLS[n - 1])
        );
        const nivellTriat = () => nivells[nivell.tria.value];
        const pregunta = fila('Comença per', []);
        const adreca = () =>
            Adreca.escriu({
                id,
                pantalla: activitats[que.tria.value].pantalla,
                nivell: nivells.length > 1 && nivellTriat(),
                pregunta: Number(pregunta.tria.value) + 1,
            });

        function actualitza({ target } = {}) {
            const preguntes = activitats[que.tria.value].preguntes?.(nivellTriat()) ?? [];
            if (target !== pregunta.tria) {
                const abans = pregunta.tria.value;
                omple(
                    pregunta.tria,
                    preguntes.map((text, i) => `${i + 1}. ${text}`)
                );
                if (abans < preguntes.length && target !== que.tria) pregunta.tria.value = abans || 0;
            }
            nivell.node.hidden = nivells.length < 2 || !preguntes.length;
            pregunta.node.hidden = !preguntes.length;
            obre.href = adreca();
            enllac.textContent = WEB + adreca();
            copia.textContent = 'Copia';
        }
        async function copiaEnllac() {
            try {
                await navigator.clipboard.writeText(enllac.textContent);
                copia.textContent = 'Copiat';
            } catch {
                getSelection().selectAllChildren(enllac); // si no hi ha permís, queda a punt per copiar-lo a mà
                copia.textContent = 'Copia’l a mà';
            }
        }

        return {
            entra() {
                actualitza();
                marc.posa(
                    [
                        el('h2', { tabindex: -1 }, 'Un enllaç per a la classe'),
                        el('p', {}, 'L’alumnat que obri aquest enllaç anirà directament a les preguntes.'),
                        el('div', { class: 'formulari' }, que.node, nivell.node, pregunta.node),
                        enllac,
                    ],
                    [obre, copia]
                );
                paper.mira('tot');
            },
        };
    }

    return { crea };
})();
