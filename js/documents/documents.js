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
        que: 'El que marcava el comptador fa dos mesos.',
    },
    lecturaAra: {
        nom: 'Lectura actual',
        unitat: 'm³',
        valor: ara,
        que: 'El que marca ara el comptador. No és el que has gastat aquests dos mesos: és el que s’ha gastat des que el van instal·lar.',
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
            que: 'El que hi hauria a cada factura si totes fossin iguals. Al gràfic és la ratlla.',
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
                que: 'De cada 100 €, els que van a parar aquí.',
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
    dosMesos: {
        id: 'periode',
        que: 'Del primer a l’últim dia que cobreix la factura: tot l’octubre i tot el novembre.',
    },
    lecturaReal: {
        que: 'Vol dir que han llegit el comptador. Si hi digués «estimada», el consum seria aproximat, i el corregirien en una altra factura.',
        cal: 'sempre',
    },
    finalContracte: {
        que: 'El dia que s’acaba el contracte. Si no dius res, es renova un any més, potser amb uns altres preus.',
    },
    permanencia: {
        id: 'permanencia',
        que: 'Vol dir que pots canviar d’empresa quan vulguis. Si hi digués que sí, et podrien cobrar una penalització per marxar abans d’hora.',
    },
    reclamacions: {
        id: 'telReclamacions',
        que: 'Si creus que la factura està malament. Demana un número de reclamació: és la prova que has reclamat.',
    },
    // Els que són l'explicació d'un nombre
    totalDosMesos: { que: 'El que has de pagar pels dos mesos, amb tot inclòs. És la suma de quatre imports.' },
    ivaGeneral: {
        que: 'El mateix que pagues quan compres roba o un mòbil. Es calcula sobre tota la resta, fins i tot sobre l’altre impost.',
    },
    impostos: { que: 'L’empresa els cobra i els passa a Hisenda: no se’ls queda.' },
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
        /** El codi que porta al comparador oficial. `convida`: el que hi ha imprès al costat. */
        comparador: convida => ({
            id: 'comparador',
            titol: 'Informació per al consumidor',
            que: 'A les factures de debò, aquest codi porta al comparador oficial de la CNMC, que et diu si una altra tarifa et sortiria més barata. El d’aquí és de mostra i no porta enlloc.',
            cos: [{ tipus: 'qr' }, convida, 'comparador.cnmc.gob.es'],
        }),
        /** `preus`: què diu l'empresa dels preus que té el contracte. */
        avisos: preus => ({
            id: 'avisos',
            titol: 'Informació del teu producte',
            que: 'Fins quan et mantenen els preus. Si t’avisen que els canvien, és un bon moment per comparar ofertes.',
            cal: 'gestions',
            cos: [text('petita', preus)],
        }),
        drets: (...altres) => ({
            id: 'drets',
            titol: 'Drets i reclamacions',
            que: 'Què pots fer si creus que la factura està malament: primer, reclamar a l’empresa; si no et respon bé, anar a l’oficina de consum.',
            cal: 'gestions',
            cos: [
                'Si no estàs d’acord amb la factura, reclama primer a la comercialitzadora. Si no et respon a temps, o la resposta no et convenç, pots anar a l’oficina de consum del teu municipi o a l’Agència Catalana del Consum.',
                ...altres,
            ].map(paragraf => text('petita', paragraf)),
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
