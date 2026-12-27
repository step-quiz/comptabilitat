/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/documents.js
 * ROL: La llista de documents i el que cal per escriure'ls. Cada fitxer d'aquesta
 *      carpeta hi afegeix un document, que només són dades:
 *        nom, grup  com surt al menú, i a quin grup: 'casa', 'banc' o 'deutes'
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

/** Un nombre que surt d'uns altres. `altres`: { decimals, que }, si calen. */
const opera = (nom, unitat, op, de, altres) => ({ nom, unitat, op, de, ...altres });

/** Un tant per cent en tant per u, com s'escriu a les fórmules: 6,5 → «0,065». */
const tantPerU = (x, decimals) => Format.numero(x / 100, { decimals });

/** El que ha de passar amb un mando: que es compleixi `prova` i que un `pas` enrere encara no. */
const primerCop = (id, pas, prova) => m => prova(m) && !prova(m.amb({ [id]: m.valor(id) + pas }));

/** Una fila de la còpia neta amb l'operació sencera: els nombres d'on surt `id` i el resultat. */
const filaDe = (nodes, nom, id) => ({ nom, nombres: [...nodes[id].de, id] });

/** Un import que es paga per mes: el preu de cada mes i el que surt. */
const quotaMensual = ({ id, preuId, nom, preu, que, mesos = 'mesos' }) => ({
    [preuId]: { nom: 'Preu de cada mes', unitat: '€/mes', valor: preu },
    [id]: { nom, unitat: '€', op: 'producte', de: [mesos, preuId], que },
});

/** El que marcava el comptador fa dos mesos i el que marca ara. */
const lecturesDelComptador = (abans, ara) => ({
    lecturaAbans: {
        nom: 'Lectura anterior',
        unitat: 'm³',
        valor: abans,
        que: 'És el nombre que marcava el comptador fa dos mesos, quan començava aquesta factura.',
    },
    lecturaAra: {
        nom: 'Lectura actual',
        unitat: 'm³',
        valor: ara,
        que: 'És el nombre que marca ara el comptador. No és el que has gastat aquests dos mesos, sinó tot el que s’ha gastat a casa teva des que hi ha aquest comptador.',
    },
});

/**
 * L'últim any d'una factura que arriba cada dos mesos: les cinc d'abans (`valors`) i la d'ara, que
 * és el node `ara`. Dona els nodes (de cada una, del total i de la mitjana) i les barres del gràfic.
 * `que`: el que es gasta («Aigua»); `total`: { id, que } del node amb la suma.
 */
function ultimAny({ prefix, que, unitat, valors, ara, total }) {
    const BIMESTRES = [
        ['Des-Gen', 'de desembre i gener'],
        ['Feb-Mar', 'de febrer i març'],
        ['Abr-Mai', 'd’abril i maig'],
        ['Jun-Jul', 'de juny i juliol'],
        ['Ago-Set', 'd’agost i setembre'],
    ];
    const idDe = etiqueta => prefix + etiqueta.replace('-', '');
    const barres = [
        ...BIMESTRES.map(([etiqueta]) => ({ id: idDe(etiqueta), etiqueta })),
        { id: ara, etiqueta: 'Oct-Nov' },
    ];
    const nodes = {
        ...perCada(BIMESTRES, ([etiqueta, quan], i) => ({
            [idDe(etiqueta)]: {
                nom: `${que} gastada ${quan}`,
                unitat,
                valor: valors[i],
                que: `Com més alta és la barra, més ${que.toLowerCase()} vas gastar en aquells dos mesos.`,
            },
        })),
        [total.id]: {
            nom: `${que} gastada en 12 mesos`,
            unitat,
            op: 'suma',
            de: barres.map(({ id }) => id),
            que: total.que,
        },
        facturesAny: { nom: 'Factures en un any', unitat: 'factures', valor: barres.length },
        mitjana: {
            nom: 'Mitjana de cada factura',
            unitat,
            op: 'quocient',
            de: [total.id, 'facturesAny'],
            que: 'És el que hauries gastat en cada factura, si totes les factures fossin iguals. Al gràfic, la mitjana és la ratlla horitzontal.',
        },
    };
    return { nodes, barres };
}

/**
 * «On van els teus diners»: les parts d'un total, en euros i en tant per cent.
 * Cada part: { id, pct, nom }, amb `id` el node de l'import i `pct` el del tant per cent.
 * `total`: el node que se suma amb totes les parts.
 */
const PartsDelTotal = {
    nodes: (parts, total = 'total') =>
        perCada(parts, ({ id, pct, nom }) => ({
            [pct]: {
                nom: `${nom}, en tant per cent`,
                unitat: '%',
                decimals: 1,
                op: 'proporcio',
                de: [id, total],
                que: 'De cada 100 €, aquests són els euros que van a parar aquí.',
            },
        })),
    bloc: (parts, titol = 'On van els teus diners') => ({
        tipus: 'parts',
        id: 'parts',
        titol,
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
        que: 'Cada factura té un número diferent. Si has de reclamar, l’empresa et demanarà aquest número.',
        cal: 'gestions',
    },
    emissio: { que: 'És el dia en què l’empresa va fer la factura.', cal: 'no' },
    carrec: { que: 'És el dia en què els diners sortiran del teu compte.', cal: 'no' },
    domiciliacio: {
        que: 'Vol dir que el banc paga la factura automàticament. Per tant, no has de fer res.',
        cal: 'no',
    },
    entitat: { que: 'És el banc on tens el compte que paga la factura.', cal: 'no' },
    iban: {
        id: 'iban',
        que: 'És el número del compte que paga la factura. Hi ha xifres tapades, perquè ningú no el pugui copiar.',
        cal: 'gestions',
    },
    mandat: {
        id: 'mandat',
        que: 'Quan vas signar el contracte, vas donar permís a l’empresa per cobrar directament del teu compte. Aquest és el número d’aquell permís. No et preocupis, perquè surt a totes les factures que paga el banc.',
        cal: 'no',
    },
    titular: {
        que: 'És la persona que va signar el contracte. Si et mudes a un altre pis, has de demanar que el contracte d’aquell pis passi al teu nom.',
        cal: 'gestions',
    },
    nif: {
        que: 'És el DNI de la persona que va signar el contracte. Hi ha xifres tapades, perquè ningú no el pugui copiar.',
        cal: 'no',
    },
    numComptador: {
        id: 'numComptador',
        que: 'Aquest número també el trobaràs escrit al comptador de casa teva. Si els dos números són diferents, reclama, perquè estàs pagant el consum d’un altre pis.',
        cal: 'gestions',
    },
    web: { que: 'És el web de l’empresa. Aquest web és inventat.', cal: 'no' },
    dosMesos: {
        id: 'periode',
        que: 'És el primer dia i l’últim dia que cobreix la factura. En aquest cas, cobreix tot l’octubre i tot el novembre.',
    },
    lecturaReal: {
        que: 'Vol dir que l’empresa ha llegit el comptador. En canvi, si hi digués «estimada», el consum seria aproximat, i l’empresa el corregiria en una altra factura.',
        cal: 'sempre',
    },
    finalContracte: {
        que: 'És el dia en què s’acaba el contracte. Si no dius res, el contracte es renova un any més, però potser amb uns altres preus.',
    },
    permanencia: {
        id: 'permanencia',
        que: 'Vol dir que pots canviar d’empresa quan vulguis. En canvi, si el contracte tingués permanència, l’empresa et podria cobrar una penalització per marxar abans d’hora.',
    },
    reclamacions: {
        id: 'telReclamacions',
        que: 'Truca a aquest telèfon si creus que la factura està malament. Demana sempre un número de reclamació, perquè és la prova que has reclamat.',
    },
    // Els que són l'explicació d'un nombre
    totalDosMesos: { que: 'És tot el que has de pagar per aquests dos mesos. Surt de sumar quatre imports.' },
    ivaGeneral: {
        que: 'És el mateix impost que pagues quan compres roba o un mòbil. Es calcula sobre tota la resta de la factura: fins i tot sobre l’altre impost.',
    },
    impostos: { que: 'L’empresa et cobra els impostos, però no se’ls queda: després els ha de pagar a Hisenda.' },
};

/** Les peces que es repeteixen als papers (els blocs són a js/ui/paper.js). */
const Impres = (() => {
    const files = (...llista) => ({ tipus: 'files', files: llista });
    const taula = (capcalera, ...llista) => ({ tipus: 'taula', files: [capcalera, ...llista] });
    const text = (classe, contingut) => ({ tipus: 'text', classe, text: contingut });
    return {
        files,
        taula,
        text,
        /** Una línia del detall: tot el que es multiplica i, al final, l'import. */
        linia: (nom, factors, id) => [`${nom} ${factors.map(factor => `{${factor}}`).join(' × ')}`, `{${id}}`],
        adreca: (codi, xifres) => ({
            id: 'adreca',
            nom: 'A qui va la factura',
            que: 'És el nom i l’adreça de la persona que va signar el contracte. Els números i les ratlles de dalt només els fan servir la impremta i Correus.',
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
            que: 'El nom de l’empresa i el número de la factura es repeteixen a cada full. Així, si es barregen els fulls de dues factures, pots saber de quina factura és cada full.',
            cal: 'no',
            cos: [marca, text('petita', `Factura ${numFactura} · Full 2 de 2`)],
        }),
        /** El codi que porta al comparador oficial. `convida`: el que hi ha imprès al costat. */
        comparador: convida => ({
            id: 'comparador',
            titol: 'Informació per al consumidor',
            que: 'A les factures de veritat, aquest codi et porta a un web oficial, el comparador de la CNMC, que et diu si pagaries menys amb una altra tarifa. Aquest codi és de mostra, i no et porta enlloc.',
            cos: [{ tipus: 'qr' }, convida, 'comparador.cnmc.gob.es'],
        }),
        /** `preus`: què diu l'empresa dels preus que té el contracte. */
        avisos: preus => ({
            id: 'avisos',
            titol: 'Informació del teu producte',
            que: 'Aquí diu fins quin dia l’empresa et manté els preus. Si t’avisen que els preus canviaran, és un bon moment per comparar ofertes d’altres empreses.',
            cal: 'gestions',
            cos: [text('petita', preus)],
        }),
        drets: (...altres) => ({
            id: 'drets',
            titol: 'Drets i reclamacions',
            que: 'Aquí diu què pots fer si creus que la factura està malament. En primer lloc, has de reclamar a l’empresa. Si la resposta no et convenç, pots anar a l’oficina de consum.',
            cal: 'gestions',
            cos: [
                'Si no estàs d’acord amb la factura, reclama primer a la comercialitzadora. Si no et respon a temps, o la resposta no et convenç, pots anar a l’oficina de consum del teu municipi o a l’Agència Catalana del Consum.',
                ...altres,
            ].map(paragraf => text('petita', paragraf)),
        }),
        peu: (id, ...altres) => ({
            id,
            nom: 'L’avís de mostra',
            que: 'Aquesta factura no és de ningú: l’hem inventada perquè aprenguis a llegir les factures de veritat.',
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
