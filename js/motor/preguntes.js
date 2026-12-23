/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/motor/preguntes.js
 * ROL: Una ronda de preguntes sobre un document: quina toca, si la resposta és
 *      bona, els intents i el resultat de cada una. Sense pantalla.
 *   Tipus de pregunta (als documents, `practica`):
 *     { toca: ['total', …] }           tocar un d'aquests nombres al full
 *     { falta: 'iva' }                 el nombre s'amaga i s'ha de calcular
 *     { escriu: m => …, unitat: '€' }  escriure un nombre que no és al full
 *     { tria: ['bona', 'dolenta', …] } triar; la primera opció és la bona
 *   Totes porten `pista` (surt mentre queda un intent; no diu la resposta) i
 *   `perque` (l'explicació del final). Amb `mira`, el paper s'obre per aquell lloc.
 * DEPENDÈNCIES: js/motor/format.js
 * ============================================================================
 */
'use strict';

const Preguntes = (() => {
    const INTENTS = 2;
    const TIPUS = ['toca', 'falta', 'escriu', 'tria'];
    const tipus = pregunta => TIPUS.find(t => t in pregunta);

    /** El nombre que s'ha d'escriure (`falta` o `escriu`), amb la unitat i els decimals. */
    const esperat = (p, model) =>
        p.falta ? { valor: model.valor(p.falta), node: model.nodes[p.falta] } : { valor: p.escriu(model), node: p };

    /** Escriure un nombre: es dona per bo amb un cèntim (o l'últim decimal) de diferència, pels arrodoniments. */
    function nombreBo(p, x, model) {
        const { valor, node } = esperat(p, model);
        return Math.abs(x - valor) < 1.5 * 10 ** -Format.decimals(node);
    }

    const ES_BONA = {
        toca: (p, id) => p.toca.includes(id),
        falta: nombreBo,
        escriu: nombreBo,
        tria: (p, opcio) => opcio === p.tria[0],
    };

    function crea(llista, model) {
        const errors = llista.map(() => 0);
        const resolta = llista.map(() => false);
        let actual = 0;

        return {
            get index() {
                return actual;
            },
            get pregunta() {
                return llista[actual];
            },
            get acabada() {
                return actual === llista.length;
            },
            /** Com ha anat cada pregunta: 'primera', 'segona', 'fallada' o, si no s'ha resolt, ''. */
            get resultats() {
                return errors.map((n, i) => (resolta[i] ? ['primera', 'segona', 'fallada'][n] : ''));
            },
            get resolta() {
                return resolta[actual];
            },
            /** → 'be', 'pista' (queda un intent) o 'solucio' (ja no en queda cap). */
            respon(resposta) {
                const be = ES_BONA[tipus(llista[actual])](llista[actual], resposta, model);
                if (!be) errors[actual]++;
                resolta[actual] = be || errors[actual] === INTENTS;
                return be ? 'be' : resolta[actual] ? 'solucio' : 'pista';
            },
            seguent() {
                actual++;
            },
        };
    }

    return { crea, tipus, esperat };
})();
