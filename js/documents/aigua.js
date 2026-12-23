/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/aigua.js
 * ROL: La factura de l'aigua, amb preus per trams. L'empresa i el consum són
 *      inventats; la tarifa és la de l'àrea de Barcelona del 2026, arrodonida al
 *      cèntim (BOPB del 23/2/2026 i, per al cànon, Decret llei 3/2026), i els trams
 *      s'amplien des de la quarta persona. Tot és per a dos mesos.
 *      Simplificat: la taxa de residus és fixa (de debò depèn de l'habitatge i del
 *      consum) i no hi ha clavegueram, que només es paga en alguns municipis.
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.aigua = (() => {
    // `limit` és on acaba el tram, en m³ i per a dos mesos; `extra`, el que s'allarga per cada persona de més
    const TRAMS = {
        Aigua: [
            { limit: 12, extra: 4, preu: 0.82 },
            { limit: 18, extra: 6, preu: 1.65 },
            { limit: 30, extra: 10, preu: 2.56 },
            { limit: 36, extra: 12, preu: 3.41 },
            { preu: 4.27 },
        ],
        Canon: [
            { limit: 18, extra: 6, preu: 0.52 },
            { limit: 30, extra: 10, preu: 1.21 },
            { limit: 36, extra: 12, preu: 3.62 },
            { preu: 4.82 },
        ],
    };
    const PARTS = [
        { id: 'companyia', pct: 'pctCompanyia', nom: 'Companyia', que: 'la companyia de l’aigua' },
        { id: 'tributs', pct: 'pctTributs', nom: 'Cànon i residus', que: 'el cànon i la taxa de residus' },
        { id: 'iva', pct: 'pctIva', nom: 'IVA', que: 'l’IVA' },
    ];
    const claus = (prefix, tarifa) => TRAMS[tarifa].map((_, i) => `${prefix}${tarifa}${i + 1}`);

    /** Els nodes d'una tarifa: de cada tram, on acaba, quants m³ hi cauen, el preu i l'import. */
    const nodesDeTarifa = (tarifa, del, font) =>
        perCada(TRAMS[tarifa], ({ limit, extra, preu }, i) => {
            const tram = `tram ${i + 1} ${del}`;
            const [abans, aqui] = [`limit${tarifa}${i}`, `limit${tarifa}${i + 1}`];
            const quants =
                i === 0
                    ? { op: 'finsA', de: ['consum', aqui] }
                    : limit
                      ? { op: 'entre', de: ['consum', abans, aqui] }
                      : { op: 'mesDe', de: ['consum', abans] };
            return {
                [`m3${tarifa}${i + 1}`]: {
                    nom: `Consum del ${tram}`,
                    unitat: 'm³',
                    ...quants,
                    que: 'Els m³ omplen els trams per ordre: primer el 1, després el 2…',
                },
                [`preu${tarifa}${i + 1}`]: {
                    nom: `Preu del ${tram}`,
                    unitat: '€/m³',
                    valor: preu,
                    font,
                    que: 'Només el paguen els m³ que cauen en aquest tram.',
                },
                [`import${tarifa}${i + 1}`]: {
                    nom: `Import del ${tram}`,
                    unitat: '€',
                    op: 'producte',
                    de: [`m3${tarifa}${i + 1}`, `preu${tarifa}${i + 1}`],
                    que: 'Els m³ d’aquest tram, al seu preu.',
                },
                ...(limit && {
                    [aqui]: {
                        nom: `Límit del ${tram}`,
                        unitat: 'm³',
                        op: 'ampliat',
                        de: [`base${tarifa}${i + 1}`, 'persones', `extra${tarifa}${i + 1}`],
                        que: 'El m³ on s’acaba el tram. El següent ja és més car.',
                    },
                    [`base${tarifa}${i + 1}`]: {
                        nom: `Límit del ${tram} per a tres persones`,
                        unitat: 'm³',
                        valor: limit,
                        font,
                        que: 'És per a dos mesos: cada mes, la meitat.',
                    },
                    [`extra${tarifa}${i + 1}`]: {
                        nom: `Ampliació del ${tram} per persona`,
                        unitat: 'm³',
                        valor: extra,
                        font,
                        que: 'El que s’allarga el tram, cada dos mesos, per cada persona des de la quarta.',
                    },
                }),
            };
        });

    /** Un import que es paga per mes, amb el seu preu: la quota, la part fixa del cànon i la taxa. */
    const nodesFixos = ({ id, preuId, nom, preu, font, que, quePreu }) => ({
        [preuId]: { nom: `${nom}, cada mes`, unitat: '€/mes', valor: preu, font, que: quePreu },
        [id]: { nom, unitat: '€', op: 'producte', de: ['mesos', preuId], que },
    });

    const nodes = {
        mesos: {
            nom: 'Mesos facturats',
            unitat: 'mesos',
            valor: 2,
            font: 'calendari',
            que: 'L’aigua se sol pagar cada dos mesos. Tingues-ho present si la compares amb la llum.',
        },
        persones: {
            nom: 'Persones a casa',
            unitat: 'persones',
            valor: 3,
            font: 'declarat',
            que: 'Si sou més de tres, els trams s’allarguen i pagueu menys. Però ho heu de demanar.',
        },

        // El comptador
        lecturaAbans: {
            nom: 'Lectura anterior',
            unitat: 'm³',
            valor: 1284,
            font: 'comptador',
            que: 'El que marcava el comptador fa dos mesos.',
        },
        lecturaAra: {
            nom: 'Lectura actual',
            unitat: 'm³',
            valor: 1306,
            font: 'comptador',
            que: 'El que marca ara. El comptador no torna mai a zero: per això cal restar.',
        },
        consum: {
            nom: 'Aigua consumida',
            unitat: 'm³',
            op: 'resta',
            de: ['lecturaAra', 'lecturaAbans'],
            que: '1 m³ són 1.000 litres: més o menys, quinze dutxes.',
        },

        // La part fixa
        ...perCada(
            [
                {
                    id: 'quota',
                    preuId: 'preuQuota',
                    nom: 'Quota de servei',
                    preu: 10.58,
                    font: 'municipi',
                    que: 'El que pagues per tenir l’aigua a punt, en gastis o no.',
                    quePreu: 'Depèn de l’habitatge: un pis amb més aixetes té una quota més alta.',
                },
                {
                    id: 'canonFix',
                    preuId: 'preuCanonFix',
                    nom: 'Part fixa del cànon',
                    preu: 1,
                    font: 'generalitat',
                    que: 'El cànon de l’aigua té una part fixa i una altra que depèn del consum.',
                    quePreu: 'Es paga des del 2026.',
                },
                {
                    id: 'residus',
                    preuId: 'preuResidus',
                    nom: 'Taxa de residus',
                    preu: 5.5,
                    font: 'municipi',
                    que: 'Per a les escombraries. Alguns municipis la cobren amb la factura de l’aigua.',
                    quePreu: 'Cada municipi hi posa el seu preu.',
                },
            ],
            nodesFixos
        ),
        fix: {
            nom: 'Total de la part fixa',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'canonFix', 'residus'],
            que: 'El que es paga per mes, encara que no obris l’aixeta.',
        },

        // El consum, per trams
        ...nodesDeTarifa('Aigua', 'de l’aigua', 'municipi'),
        aigua: {
            nom: 'Total de l’aigua consumida',
            unitat: '€',
            op: 'suma',
            de: claus('import', 'Aigua'),
            que: 'La part que depèn de tu. Si gastes el doble, puja més del doble.',
        },
        ...nodesDeTarifa('Canon', 'del cànon', 'generalitat'),
        canon: {
            nom: 'Total del cànon per consum',
            unitat: '€',
            op: 'suma',
            de: claus('import', 'Canon'),
            que: 'Un impost de la Generalitat que paga depuradores i embassaments.',
        },

        // IVA i total
        baseIva: {
            nom: 'Base de l’IVA',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'canonFix', 'aigua', 'canon'],
            que: 'Tot menys la taxa de residus: les taxes públiques no porten IVA.',
        },
        tipusIva: {
            nom: 'Tipus de l’IVA',
            unitat: '%',
            decimals: 0,
            valor: 10,
            font: 'estat',
            que: 'L’aigua porta un IVA reduït. El de la llum és del 21 %.',
        },
        iva: {
            nom: 'IVA',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusIva', 'baseIva'],
            que: 'L’impost sobre gairebé tot el que comprem.',
        },
        total: {
            nom: 'Total que has de pagar',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'canonFix', 'residus', 'aigua', 'canon', 'iva'],
            que: 'La suma de tots els imports de la factura.',
        },
        perMes: {
            nom: 'Cost de cada mes',
            unitat: '€',
            op: 'quocient',
            de: ['total', 'mesos'],
            que: 'El que et costa l’aigua cada mes, de mitjana.',
        },

        // On van els diners
        companyia: {
            nom: 'Part de la companyia',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'aigua'],
            que: 'El que cobra l’empresa que porta l’aigua fins a casa.',
        },
        tributs: {
            nom: 'Cànon i residus',
            unitat: '€',
            op: 'suma',
            de: ['canonFix', 'canon', 'residus'],
            que: 'El que va a parar a la Generalitat i al municipi.',
        },
        ...PartsDelTotal.nodes(PARTS),
    };

    const fila = (nom, id) => filaDe(nodes, nom, id);
    const filesDeTarifa = (tarifa, total) => [
        ...TRAMS[tarifa].map(({ limit }, i) => ({
            nom: `Tram ${i + 1}`,
            nombres: [
                limit ? `limit${tarifa}${i + 1}` : null,
                ...['m3', 'preu', 'import'].map(prefix => `${prefix}${tarifa}${i + 1}`),
            ],
        })),
        { nom: 'Total', nombres: [null, 'consum', null, total], suma: true },
    ];
    const COLUMNES_TARIFA = ['fins a', 'm³', '× €/m³', '= €'];

    return {
        nom: 'Factura de l’aigua',
        portada: { pregunta: 'Per què 1 m³ no costa sempre igual?', groc: ['total'] },
        capcalera: {
            logo: 'aigua',
            emissor: 'Aigües Tranquil·les',
            titol: 'Factura de l’aigua',
            detall: 'De l’1 d’octubre al 30 de novembre de 2026',
            avis: 'Exemple per aprendre: l’empresa és inventada i els preus són aproximats.',
        },
        nodes,

        full: [
            {
                tipus: 'taula',
                files: [
                    { nom: 'Mesos facturats', nombres: ['mesos'] },
                    { nom: 'Persones a casa', nombres: ['persones'] },
                    { nom: 'Total', nombres: ['total'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Lectura del comptador',
                columnes: ['ara', '− abans', '= m³'],
                files: [fila('Consum', 'consum')],
            },
            {
                tipus: 'taula',
                titol: 'Part fixa',
                columnes: ['mesos', '× €/mes', '= €'],
                files: [
                    fila('Quota de servei', 'quota'),
                    fila('Cànon de l’aigua', 'canonFix'),
                    fila('Taxa de residus', 'residus'),
                    { nom: 'Total', nombres: [null, null, 'fix'], suma: true },
                ],
            },
            {
                tipus: 'esglaons',
                id: 'dibuixTrams',
                titol: 'Aigua consumida, per trams',
                clau: 'Amplada: m³. Altura: €/m³. Àrea pintada: el que pagues.',
                trams: TRAMS.Aigua.map(({ limit }, i) => ({
                    preu: `preuAigua${i + 1}`,
                    limit: limit && `limitAigua${i + 1}`,
                })),
                gastat: 'consum',
                fins: 50,
                columnes: COLUMNES_TARIFA,
                files: filesDeTarifa('Aigua', 'aigua'),
            },
            {
                tipus: 'taula',
                titol: 'Cànon de l’aigua, per trams',
                columnes: COLUMNES_TARIFA,
                files: filesDeTarifa('Canon', 'canon'),
            },
            {
                tipus: 'taula',
                titol: 'Impostos',
                columnes: ['%', 'de', '= €'],
                files: [fila('IVA', 'iva')],
            },
            { tipus: 'taula', files: [{ nom: 'Total', nombres: ['total'], destaca: true }] },
            PartsDelTotal.bloc(PARTS),
        ],

        lectura: [
            {
                titol: 'Quant has de pagar?',
                text: 'Has de pagar {total}, però compte: la factura és de {mesos}. Cada mes et surt per {perMes}.',
                groc: ['total', 'mesos'],
            },
            {
                titol: 'Quanta aigua has gastat?',
                text: 'Abans el comptador marcava {lecturaAbans} i ara marca {lecturaAra}. La diferència és el que has gastat: {consum}.',
                groc: ['consum'],
                blau: ['lecturaAra', 'lecturaAbans'],
            },
            {
                titol: 'Què pagues encara que no obris l’aixeta?',
                text: 'La quota de servei, la part fixa del cànon i la taxa de residus. Es paguen per mes i sumen {fix}.',
                groc: ['quota', 'canonFix', 'residus', 'fix'],
            },
            {
                titol: 'Què són els trams?',
                text: 'Els primers {m3Aigua1} són barats. Els que venen després cauen en trams més cars. Només paguen més els m³ que passen, no tots.',
                groc: ['m3Aigua1', 'm3Aigua2', 'm3Aigua3'],
                blau: ['preuAigua1', 'preuAigua2', 'preuAigua3'],
                mira: 'm3Aigua2',
            },
            {
                titol: 'Com es veu al dibuix?',
                text: 'Cada esglaó és un tram: l’amplada són els m³ i l’altura, el preu. L’àrea pintada és el que pagues per l’aigua, {aigua}.',
                groc: ['aigua'],
                blau: nodes.aigua.de,
                mira: 'dibuixTrams',
            },
            {
                titol: 'Què és el cànon de l’aigua?',
                text: 'Un impost de la Generalitat per a les depuradores i els embassaments. També va per trams: aquí puja {canon}.',
                groc: ['canon'],
                blau: nodes.canon.de,
            },
            {
                titol: 'I el total, d’on surt?',
                text: 'De sumar tots els imports, amb un IVA del {tipusIva}. La taxa de residus no en porta.',
                groc: ['total'],
                blau: nodes.total.de,
                mira: 'iva',
            },
        ],

        practica: [
            {
                falta: 'consum',
                pista: 'Resta les dues lectures del comptador.',
            },
            {
                text: 'Quin és el preu més alt que has arribat a pagar per 1 m³ d’aigua? Toca’l.',
                toca: ['preuAigua3'],
                pista: 'No és el més car de la llista: mira fins a quin tram ha arribat el teu consum.',
                perque: 'Has arribat al tram 3: {preuAigua3}. Als trams 4 i 5 no hi ha caigut cap m³.',
            },
            {
                falta: 'importAigua2',
                pista: 'Multiplica els m³ del tram pel seu preu.',
            },
            {
                text: 'El teu consum ha arribat al tram 3. A quin preu pagues l’aigua?',
                tria: [
                    'Cada m³, al preu del seu tram',
                    'Tots els m³, al preu del tram 3',
                    'Tots els m³, al preu del tram 1',
                ],
                pista: 'Mira quants m³ hi ha a cada fila de la taula.',
                perque: 'Els primers {m3Aigua1} van a {preuAigua1}, i només els últims {m3Aigua3} van a {preuAigua3}.',
            },
            {
                text: 'Si gastessis 1 m³ més, quant pujaria l’import de l’aigua, sense comptar el cànon ni l’IVA?',
                escriu: m => m.valor('preuAigua3'),
                unitat: '€',
                pista: 'A quin tram cauria aquest m³ de més?',
                perque: 'Cauria al tram 3, que encara no és ple. Costaria {resposta}.',
            },
            {
                text: 'En aquesta factura no tot és aigua. Toca l’import que paga les escombraries.',
                toca: ['residus'],
                pista: 'És un dels imports de la part fixa.',
                perque: 'És la taxa de residus, {residus}. Alguns municipis la cobren amb l’aigua.',
            },
            {
                falta: 'iva',
                pista: 'El 10 % d’un nombre és la desena part.',
            },
            {
                text: 'Quant et costa l’aigua cada mes, de mitjana?',
                escriu: m => m.valor('perMes'),
                unitat: '€',
                pista: 'Mira quants mesos cobreix aquesta factura.',
                perque: '{total} : 2 = {resposta}. Per comparar dues factures, mira primer quants mesos cobreix cada una.',
            },
        ],

        prova: {
            mira: 'dibuixTrams',
            resultats: [
                { id: 'aigua', nom: 'Només l’aigua' },
                { id: 'total', nom: 'Total' },
            ],
            mandos: [
                {
                    id: 'consum',
                    nom: 'Aigua que gastes',
                    min: 1,
                    max: 50,
                    pas: 1,
                    canvia: (m3, inicial) => ({ lecturaAra: inicial.valor('lecturaAbans') + m3 }),
                },
                { id: 'persones', nom: 'Persones a casa', min: 1, max: 8, pas: 1 },
            ],
            reptes: [
                {
                    text: 'Gasta el doble d’aigua: 44 m³. L’import de l’aigua també es fa el doble?',
                    fet: (m, inicial) => m.valor('consum') === 2 * inicial.valor('consum'),
                    perque: 'No: ara l’aigua costa {aigua}. Els m³ de més han caigut als trams cars.',
                },
                {
                    text: 'Ara sou cinc a casa i gasteu el mateix. Posa-hi les persones i mira el total.',
                    fet: (m, inicial) => m.valor('persones') === 5 && m.valor('consum') === inicial.valor('consum'),
                    perque: 'Els trams s’allarguen i el total baixa a {total}. Per això val la pena demanar-ho.',
                },
            ],
        },
    };
})();
