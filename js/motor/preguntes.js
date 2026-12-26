/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/preguntes.js
 * ROL: Una ronda de preguntes sobre un document: quina toca, si la resposta és
 *      bona, els intents i el resultat de cada una. Sense pantalla. La fan servir
 *      «Investiga» i «Practica».
 *   Tipus de pregunta:
 *     { toca: ['total', …] }           tocar la línia del paper on hi ha un d'aquests
 *     { falta: 'iva' }                 el nombre s'esborra del paper i s'ha de calcular
 *     { escriu: m => …, unitat: '€' }  escriure un nombre que no és al paper (`marge`: quant se'n
 *                                      pot allunyar, si no és l'últim decimal)
 *     { tria: ['bona', 'dolenta', …] } triar; la primera opció és la bona
 *     { vota: ['una', 'altra'] }       dir què es faria a primera vista: tot val
 *     { mou: …, fet: (m, inicial) => … } moure un nombre fins que passi una cosa
 *   Amb `tria` i `vota`, la llista també pot ser una funció del model.
 *   NIVELLS. Una pregunta és de l'ESO si no diu res; `nivell: 2` és de Batxillerat i
 *   `nivell: 3`, d'universitat. S'acumulen: a cada nivell hi ha les seves i les d'abans. Un
 *   document pot no tenir-ne d'algun nivell.
 * DEPENDÈNCIES: js/motor/format.js
 * ============================================================================
 */
'use strict';

const Preguntes = (() => {
    const NIVELLS = ['ESO', 'Batxillerat', 'Universitat'];
    const INTENTS = 2;
    const TIPUS = ['toca', 'falta', 'escriu', 'tria', 'vota', 'mou'];
    const tipus = pregunta => TIPUS.find(t => t in pregunta);

    /** De quin nivell és una pregunta o un bloc de la còpia neta. */
    const nivellDe = ({ nivell = 1 }) => nivell;
    const delNivell = (llista, nivell) => llista.filter(p => nivellDe(p) <= nivell);
    /** Els nivells que té un document: [1, 2, 3], o menys, si n'hi ha cap que no hi afegeix res. */
    const nivellsDe = ({ investiga, practica, prova }) =>
        [...new Set([investiga, practica, prova].flatMap(({ preguntes }) => preguntes.map(nivellDe)))].sort();

    const opcions = (p, model) => {
        const llista = p.tria ?? p.vota;
        return typeof llista === 'function' ? llista(model) : llista;
    };

    /** El nombre que s'ha d'escriure (`falta` o `escriu`), amb la unitat i els decimals. */
    const esperat = (p, model) =>
        p.falta ? { valor: model.valor(p.falta), node: model.nodes[p.falta] } : { valor: p.escriu(model), node: p };

    /** Com es demana, en una línia i sense cap valor per omplir. */
    const titolDe = (p, model) => {
        const text = typeof p.text === 'function' ? p.text(model) : p.text;
        return (
            text?.replace(/\{(\w+)\}/g, (_, id) => model.text(id)) ?? `Quin nombre falta? ${model.nodes[p.falta].nom}`
        );
    };

    /**
     * Escriure un nombre: es dona per bo amb un cèntim (o l'últim decimal) de diferència, pels
     * arrodoniments. Si no té decimals, ha de ser exacte. Una pregunta pot demanar un altre `marge`, si
     * el resultat depèn de com s'ha arrodonit pel camí.
     */
    function nombreBo(p, x, model) {
        const { valor, node } = esperat(p, model);
        const decimals = Format.decimals(node);
        return Math.abs(x - valor) < (p.marge ?? (decimals ? 1.5 * 10 ** -decimals : 0.5));
    }

    const ES_BONA = {
        toca: (p, ids) => ids.some(id => p.toca.includes(id)), // tot el que hi ha a la línia tocada
        falta: nombreBo,
        escriu: nombreBo,
        tria: (p, opcio, model) => opcio === opcions(p, model)[0],
        vota: () => true,
        mou: (p, nou, model) => p.fet(nou, model),
    };

    /** `des`: per quina es comença (1, 2, 3…), si no és la primera. */
    function crea(llista, model, des = 1) {
        const errors = llista.map(() => 0);
        const resolta = llista.map(() => false);
        let actual = Math.min(des, llista.length) - 1;

        return {
            llista,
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
                return errors.map((n, i) => (resolta[i] ? ['primera', 'segona', 'fallada'][Math.min(n, INTENTS)] : ''));
            },
            get resolta() {
                return resolta[actual];
            },
            /** → 'be', 'pista' (queda un intent) o 'solucio' (ja no en queda cap). */
            respon(resposta) {
                const p = llista[actual];
                const be = ES_BONA[tipus(p)](p, resposta, model);
                if (!be) errors[actual]++;
                resolta[actual] = be || errors[actual] >= INTENTS;
                return be ? 'be' : resolta[actual] ? 'solucio' : 'pista';
            },
            /** «No ho sé»: es dona la solució. */
            rendeix() {
                errors[actual] = INTENTS;
                resolta[actual] = true;
            },
            seguent() {
                actual++;
            },
        };
    }

    return { NIVELLS, nivellDe, delNivell, nivellsDe, crea, tipus, opcions, esperat, titolDe };
})();
