/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/documents.js
 * ROL: La llista de documents i el que cal per escriure'ls. Cada fitxer d'aquesta
 *      carpeta hi afegeix un document, que només són dades:
 *        nom        com surt al menú
 *        nodes      els nombres: { nom, que?, unitat, valor | op + de }
 *        paper      el paper tal com arriba a casa (…-paper.js)
 *        investiga  { obre: { titol, text, accio }, preguntes, final: { titol, text } }
 *        practica   { preguntes }
 *        prova      «I si…?»: { nom, preguntes, … } i la còpia neta on es fa
 *      Els tipus de pregunta són a js/motor/preguntes.js, i el que se'n veu a la
 *      pantalla, a js/ui/ronda.js. Als textos, {id} és el valor d'un node.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Documents = {};

/** Nodes que es repeteixen (tres períodes, dos bancs…): uneix els que `fes` dona per a cada element. */
const perCada = (llista, fes) => Object.assign({}, ...llista.map(fes));

/** Una fila de la còpia neta amb l'operació sencera: els nombres d'on surt `id` i el resultat. */
const filaDe = (nodes, nom, id) => ({ nom, nombres: [...nodes[id].de, id] });

/**
 * «On van els teus diners»: les parts d'un total, en euros i en tant per cent.
 * Cada part: { id, pct, nom }, amb `id` el node de l'import i `pct` el del tant per cent.
 */
const PartsDelTotal = {
    nodes: parts =>
        perCada(parts, ({ id, pct, nom }) => ({
            [pct]: {
                nom: `${nom}, en tant per cent`,
                unitat: '%',
                decimals: 1,
                op: 'proporcio',
                de: [id, 'total'],
                que: 'De cada 100 € que pagues, els que van a parar aquí.',
            },
        })),
    bloc: parts => ({
        tipus: 'parts',
        id: 'parts',
        titol: 'On van els teus diners',
        columnes: ['€', '%'],
        barres: [{ parts: parts.map(({ id }) => id) }],
        files: parts.map(({ id, pct, nom }) => ({ nom, nombres: [id, pct] })),
    }),
};

/**
 * El que volen dir les línies que surten a gairebé totes les factures. `cal` diu si s'hi ha
 * de parar atenció: 'sempre', 'gestions' (només quan en facis alguna) o 'no'.
 */
const COMUNES = {
    numFactura: {
        id: 'numFactura',
        que: 'Cada factura té el seu, i no n’hi ha cap de repetit. Te’l demanaran si reclames.',
        cal: 'gestions',
    },
    emissio: { que: 'El dia que l’empresa va fer la factura.', cal: 'no' },
    carrec: { que: 'El dia que els diners sortiran del teu compte.', cal: 'no' },
    domiciliacio: { que: 'El banc paga la factura automàticament: no has de fer res.', cal: 'no' },
    entitat: { que: 'El banc on tens el compte que paga la factura.', cal: 'no' },
    iban: {
        id: 'iban',
        que: 'El número del compte que paga la factura. Hi ha xifres tapades perquè no el pugui copiar ningú.',
        cal: 'gestions',
    },
    mandat: {
        id: 'mandat',
        que: 'El número del permís que vas donar a l’empresa perquè pugui cobrar del teu compte. No t’ha de preocupar: surt a totes les factures que paga el banc.',
        cal: 'no',
    },
    titular: {
        que: 'La persona que va signar el contracte. Si et mudes a un pis nou, el contracte ha de passar al teu nom.',
        cal: 'gestions',
    },
    nif: { que: 'El DNI del titular, amb xifres tapades.', cal: 'no' },
    numComptador: {
        id: 'numComptador',
        que: 'És el que hi ha escrit al comptador de casa teva. Si no fos el mateix, estaries pagant el consum d’un altre pis.',
        cal: 'gestions',
    },
    web: { que: 'El web de l’empresa. Aquest és inventat.', cal: 'no' },
};

/** Les peces que es repeteixen als papers (els blocs són a js/ui/paper.js). */
const Impres = (() => {
    const files = (...llista) => ({ tipus: 'files', files: llista });
    const text = (classe, contingut) => ({ tipus: 'text', classe, text: contingut });
    return {
        files,
        text,
        /** Una línia del detall: tot el que es multiplica i, al final, l'import. */
        linia: (nom, factors, id) => [`${nom} ${factors.map(factor => `{${factor}}`).join(' × ')}`, `{${id}}`],
        adreca: (codi, xifres) => ({
            id: 'adreca',
            nom: 'A qui va la factura',
            que: 'El nom i l’adreça del titular. Els números i les ratlles de dalt són per a la impremta i per a Correus.',
            cal: 'no',
            cos: [
                text('petita', codi),
                { tipus: 'codi', xifres },
                text('postal', 'NOM COGNOM COGNOM'),
                text('postal', 'C. DE LA MOSTRA, 12, 3R 2A'),
                text('postal', '00000 VILAEXEMPLE'),
            ],
        }),
        capcalera: (marca, numFactura) => ({
            id: 'cap2',
            nom: 'La capçalera del segon full',
            que: 'L’empresa i el número de factura es repeteixen a cada full, per si es barregen amb els d’una altra.',
            cal: 'no',
            cos: [marca, text('petita', `Factura ${numFactura} · Full 2 de 2`)],
        }),
        peu: (id, ...altres) => ({
            id,
            nom: 'L’avís de mostra',
            que: 'Aquesta factura no és de ningú: és feta per aprendre.',
            cal: 'no',
            cos: [
                text(
                    'mostra',
                    'Paper de mostra, fet per aprendre. Les empreses, els preus, els codis i les persones són inventats.'
                ),
                ...altres.map(altre => text('petita', altre)),
            ],
        }),
    };
})();
