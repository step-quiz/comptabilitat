/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/documents.js
 * ROL: La llista de documents i el que cal per escriure'ls. Cada fitxer d'aquesta
 *      carpeta hi afegeix un document, que només són dades:
 *        nom, portada, capcalera   com es presenta
 *        nodes     els nombres: { nom, que, unitat, valor + font | op + de }
 *        full      els blocs del paper: taules, barres, esglaons i parts
 *        lectura   els passos de «Investiga»
 *        practica  les preguntes (tipus: js/motor/preguntes.js)
 *        prova     els mandos i els reptes de «I si…?»
 *      Als textos, {id} és el valor d'un node i {resposta}, el de la pregunta. `mira` diu
 *      fins on va el full: un node o un bloc que tingui `id`.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Documents = {};

/** Els documents que vindran, per a la portada. */
const EN_PREPARACIO = ['la factura del gas', 'la hipoteca', 'el refinançament'];

/** `font`: qui decideix una dada que no surt de cap operació. */
const FONTS = {
    banc: 'És a l’oferta del banc.',
    calendari: 'Surt del calendari.',
    comptador: 'El mesura el comptador.',
    contracte: 'És al contracte amb la companyia.',
    declarat: 'És el que heu dit a la companyia.',
    estat: 'El fixa l’Estat: és igual per a tothom.',
    generalitat: 'El fixa la Generalitat.',
    municipi: 'És a la tarifa del teu municipi.',
    tu: 'El decideixes tu.',
};

/** Nodes que es repeteixen (tres períodes, dos bancs…): uneix els que `fes` dona per a cada element. */
const perCada = (llista, fes) => Object.assign({}, ...llista.map(fes));

/** Una fila del full amb l'operació sencera: els nombres d'on surt `id` i el resultat. */
const filaDe = (nodes, nom, id) => ({ nom, nombres: [...nodes[id].de, id] });

/**
 * «On van els teus diners»: les parts d'un total, en euros i en tant per cent.
 * Cada part: { id, pct, nom, que }, amb `id` el node de l'import i `pct` el del tant per cent.
 */
const PartsDelTotal = {
    nodes: parts =>
        perCada(parts, ({ id, pct, que }) => ({
            [pct]: {
                nom: `Tant per cent que són ${que}`,
                unitat: '%',
                decimals: 1,
                op: 'proporcio',
                de: [id, 'total'],
                que: 'De cada 100 € de la factura, els euros que van a parar aquí.',
            },
        })),
    bloc: parts => ({
        tipus: 'parts',
        titol: 'On van els teus diners',
        columnes: ['€', '%'],
        barres: [{ parts: parts.map(({ id }) => id) }],
        files: parts.map(({ id, pct, nom }) => ({ nom, nombres: [id, pct] })),
    }),
};
