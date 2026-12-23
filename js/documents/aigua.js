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
 * DEPENDÈNCIES: js/motor/format.js, js/documents/documents.js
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
        { id: 'companyia', pct: 'pctCompanyia', nom: 'Companyia' },
        { id: 'tributs', pct: 'pctTributs', nom: 'Cànon i residus' },
        { id: 'iva', pct: 'pctIva', nom: 'IVA' },
    ];
    const claus = (prefix, tarifa) => TRAMS[tarifa].map((_, i) => `${prefix}${tarifa}${i + 1}`);
    const euros = x => Format.text(x, { unitat: '€' });

    // Les factures d'abans; l'última barra del gràfic és el consum d'ara
    const BIMESTRES = [
        ['Des-Gen', 'de desembre i gener', 19],
        ['Feb-Mar', 'de febrer i març', 18],
        ['Abr-Mai', 'd’abril i maig', 20],
        ['Jun-Jul', 'de juny i juliol', 25],
        ['Ago-Set', 'd’agost i setembre', 16],
    ];
    const idBarra = etiqueta => `m3${etiqueta.replace('-', '')}`;
    const barres = [
        ...BIMESTRES.map(([etiqueta]) => ({ id: idBarra(etiqueta), etiqueta })),
        { id: 'consum', etiqueta: 'Oct-Nov' },
    ];

    /** Els nodes d'una tarifa: de cada tram, on acaba, quants m³ hi cauen, el preu i l'import. */
    const nodesDeTarifa = (tarifa, del) =>
        perCada(TRAMS[tarifa], ({ limit, extra, preu }, i) => {
            const n = i + 1;
            const [abans, aqui] = [`limit${tarifa}${i}`, `limit${tarifa}${n}`];
            const quants =
                i === 0
                    ? { op: 'finsA', de: ['consum', aqui] }
                    : limit
                      ? { op: 'entre', de: ['consum', abans, aqui] }
                      : { op: 'mesDe', de: ['consum', abans] };
            return {
                [`m3${tarifa}${n}`]: { nom: `m³ que cauen al tram ${n}`, unitat: 'm³', ...quants },
                [`preu${tarifa}${n}`]: { nom: `Preu de cada m³ al tram ${n}`, unitat: '€/m³', valor: preu },
                [`import${tarifa}${n}`]: {
                    nom: `Tram ${n} ${del}`,
                    unitat: '€',
                    op: 'producte',
                    de: [`m3${tarifa}${n}`, `preu${tarifa}${n}`],
                    que:
                        i === 0
                            ? 'Els primers m³, que són els més barats.'
                            : `Els m³ que ja no caben al tram ${i}. Només aquests es paguen més cars, no tots.`,
                },
                ...(limit && {
                    [aqui]: {
                        nom: `On s’acaba el tram ${n}`,
                        unitat: 'm³',
                        op: 'ampliat',
                        de: [`base${tarifa}${n}`, 'persones', `extra${tarifa}${n}`],
                    },
                    [`base${tarifa}${n}`]: { nom: `Límit per a tres persones`, unitat: 'm³', valor: limit },
                    [`extra${tarifa}${n}`]: { nom: `Ampliació per persona`, unitat: 'm³', valor: extra },
                }),
            };
        });

    /** Un import que es paga per mes, amb el seu preu: la quota, la part fixa del cànon i la taxa. */
    const nodesFixos = ({ id, preuId, nom, preu, que }) => ({
        [preuId]: { nom: 'Preu de cada mes', unitat: '€/mes', valor: preu },
        [id]: { nom, unitat: '€', op: 'producte', de: ['mesos', preuId], que },
    });

    const nodes = {
        mesos: {
            nom: 'Mesos facturats',
            unitat: 'mesos',
            valor: 2,
            que: 'L’aigua se sol pagar cada dos mesos. Si la vols comparar amb la llum, que es paga cada mes, divideix per dos.',
        },
        persones: {
            nom: 'Persones a casa',
            unitat: 'persones',
            valor: 3,
            que: 'Les que consten al contracte. Si sou més de tres, els trams s’allarguen i pagueu menys, però ho heu de demanar.',
        },

        // El comptador
        lecturaAbans: {
            nom: 'Lectura anterior',
            unitat: 'm³',
            valor: 1284,
            que: 'El que marcava el comptador fa dos mesos.',
        },
        lecturaAra: {
            nom: 'Lectura actual',
            unitat: 'm³',
            valor: 1306,
            que: 'El que marca ara el comptador. No és el que has gastat aquests dos mesos: és el que s’ha gastat des que el van instal·lar.',
        },
        consum: {
            nom: 'Aigua gastada',
            unitat: 'm³',
            op: 'resta',
            de: ['lecturaAra', 'lecturaAbans'],
            que: 'La diferència entre les dues lectures. 1 m³ són 1.000 litres: més o menys, quinze dutxes.',
        },

        // La part fixa
        ...perCada(
            [
                {
                    id: 'quota',
                    preuId: 'preuQuota',
                    nom: 'Quota de servei',
                    preu: 10.58,
                    que: 'El que pagues per tenir l’aigua a punt, en gastis o no. Depèn de l’habitatge: com més aixetes, més quota.',
                },
                {
                    id: 'canonFix',
                    preuId: 'preuCanonFix',
                    nom: 'Part fixa del cànon',
                    preu: 1,
                    que: 'El cànon té una part que no depèn del consum. Es paga des del 2026.',
                },
                {
                    id: 'residus',
                    preuId: 'preuResidus',
                    nom: 'Taxa de residus',
                    preu: 5.5,
                    que: 'No és aigua: paga la recollida de les escombraries. Alguns municipis la cobren amb aquesta factura.',
                },
            ],
            nodesFixos
        ),
        fix: { nom: 'Part fixa', unitat: '€', op: 'suma', de: ['quota', 'canonFix', 'residus'] },

        // El consum, per trams
        ...nodesDeTarifa('Aigua', 'de l’aigua'),
        aigua: {
            nom: 'Import de l’aigua gastada',
            unitat: '€',
            op: 'suma',
            de: claus('import', 'Aigua'),
            que: 'El que pagues pels m³ que has gastat, cada un al preu del seu tram.',
        },
        ...nodesDeTarifa('Canon', 'del cànon'),
        canon: { nom: 'Import del cànon pels m³', unitat: '€', op: 'suma', de: claus('import', 'Canon') },

        // IVA i total
        baseIva: { nom: 'Tot, menys la taxa de residus', unitat: '€', op: 'suma', de: ['companyia', 'canonTotal'] },
        tipusIva: { nom: 'Tant per cent de l’IVA', unitat: '%', decimals: 0, valor: 10 },
        iva: {
            nom: 'IVA',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusIva', 'baseIva'],
            que: 'L’aigua té un IVA més baix que la llum. La taxa de residus no en porta.',
        },
        total: {
            nom: 'Total a pagar',
            unitat: '€',
            op: 'suma',
            de: ['companyia', 'canonTotal', 'residus', 'iva'],
            que: 'El que has de pagar pels dos mesos, amb tot inclòs. És la suma de quatre imports.',
        },
        perMes: { nom: 'Cost de cada mes', unitat: '€', op: 'quocient', de: ['total', 'mesos'] },
        preuMitja: {
            nom: 'Cost mitjà de cada m³',
            unitat: '€/m³',
            op: 'quocient',
            de: ['total', 'consum'],
            que: 'El que t’ha costat cada m³ si hi comptes tota la factura. Són 1.000 litres.',
        },

        // El consum de l'últim any
        ...perCada(BIMESTRES, ([etiqueta, quan, valor]) => ({
            [idBarra(etiqueta)]: {
                nom: `Aigua gastada ${quan}`,
                unitat: 'm³',
                valor,
                que: 'Com més alta és la barra, més aigua vas gastar en aquells dos mesos.',
            },
        })),
        m3Any: {
            nom: 'Aigua gastada en 12 mesos',
            unitat: 'm³',
            op: 'suma',
            de: barres.map(({ id }) => id),
            que: 'La suma de les sis barres del gràfic.',
        },
        facturesAny: { nom: 'Factures en un any', unitat: 'factures', valor: barres.length },
        mitjana: {
            nom: 'Mitjana de cada factura',
            unitat: 'm³',
            op: 'quocient',
            de: ['m3Any', 'facturesAny'],
            que: 'El que hi hauria a cada factura si totes fossin iguals. Al gràfic és la ratlla.',
        },

        // Les parts de la factura i on van els diners
        companyia: {
            nom: 'Subministrament d’aigua',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'aigua'],
            que: 'El que cobra l’empresa per portar-te l’aigua: una quota fixa i els m³ que has gastat.',
        },
        canonTotal: {
            nom: 'Cànon de l’aigua',
            unitat: '€',
            op: 'suma',
            de: ['canonFix', 'canon'],
            que: 'Un impost de la Generalitat que paga depuradores i embassaments. L’empresa el cobra i l’hi passa.',
        },
        tributs: { nom: 'Cànon i residus', unitat: '€', op: 'suma', de: ['canonTotal', 'residus'] },
        ...PartsDelTotal.nodes(PARTS),
    };

    const investiga = {
        obre: {
            titol: 'Ha arribat la factura de l’aigua',
            text: 'Hi ha més de {nombres} nombres, i un preu que canvia a mitja factura. En {passos} preguntes sabràs per què no tots els m³ costen igual.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'Quant has de pagar?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros.',
                perque: 'Has de pagar {total}. Abans de dir si és molt o poc, cal saber quants mesos hi ha a la factura.',
            },
            {
                text: 'Quants mesos cobreix aquesta factura?',
                toca: ['mesos', 'periode'],
                mira: 'dades',
                pista: 'No és cap data sola. Busca un nombre de mesos.',
                perque: 'Cobreix {mesos}: surt a {perMes} cada mes. L’aigua se sol pagar cada dos mesos, i la llum, cada mes.',
                blau: ['total'],
            },
            {
                text: 'Quanta aigua has gastat en aquests dos mesos?',
                toca: ['consum'],
                mira: 'lectures',
                pista: 'Cap de les dues lectures no ho diu: el comptador no torna mai a zero.',
                perque: 'Has gastat {consum}: el que marca ara el comptador menys el que marcava fa dos mesos. 1 m³ són 1.000 litres.',
                blau: ['lecturaAra', 'lecturaAbans'],
            },
            {
                text: 'El total és la suma de quatre imports. Quin és el més gros?',
                toca: ['companyia'],
                mira: 'resum',
                pista: 'Compara els quatre imports que hi ha a sobre del total.',
                perque: 'El subministrament: {companyia}. És el que cobra l’empresa per portar-te l’aigua.',
            },
            {
                text: 'Troba una línia que no depengui de l’aigua que gastes.',
                toca: ['quota', 'canonFix', 'residus'],
                mira: ['detallAigua', 'detallCanon', 'detallResidus'],
                pista: 'Els m³ són l’aigua que gastes. Busca una línia que no en porti.',
                perque: 'La quota, la part fixa del cànon i la taxa de residus es paguen per mes, gastis el que gastis. Aquí sumen {fix}.',
            },
            {
                text: 'Cada tram d’aigua té un preu. Quin és el preu més alt que has arribat a pagar?',
                toca: ['preuAigua3'],
                mira: 'detallAigua',
                pista: 'Compara els tres preus que porten €/m³.',
                perque: 'El del tram 3, {preuAigua3}. Però només el paguen els últims {m3Aigua3}. Els {m3Aigua1} primers costen {preuAigua1}.',
                blau: ['m3Aigua3'],
            },
            {
                text: 'Al dibuix, l’àrea pintada és el que pagues per l’aigua. Si gastessis 1 m³ més, quant costaria?',
                tria: m => ['preuAigua3', 'preuAigua1', 'aigua'].map(id => euros(m.valor(id))),
                mira: 'dibuix',
                pista: 'La part pintada creixeria una mica cap a la dreta. A quin esglaó?',
                perque: 'El tram 3 encara no és ple, i aquest m³ hi cauria. Com més gastes, més car surt cada m³ nou.',
            },
            {
                text: 'Quin dels quatre imports és un impost que només es paga per l’aigua?',
                toca: ['canonTotal'],
                mira: 'resum',
                pista: 'Ha de ser de l’aigua, però no de l’empresa.',
                perque: 'El cànon de l’aigua: {canonTotal}. És de la Generalitat, i paga depuradores i embassaments.',
            },
        ],
        final: {
            titol: 'Ja la saps llegir',
            text: 'Quan te n’arribi una, mira quants mesos cobreix i fins a quin tram has arribat. El que ara es veu fluix és per fer gestions, o te’l pots saltar.',
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'consum',
                mira: 'lectures',
                pista: 'Resta les dues lectures del comptador.',
            },
            {
                text: 'La factura arriba fins al tram 3. A quin preu es paga l’aigua?',
                tria: [
                    'Cada m³, al preu del seu tram',
                    'Tots els m³, al preu del tram 3',
                    'Tots els m³, al preu del tram 1',
                ],
                mira: 'detallAigua',
                pista: 'Mira quants m³ hi ha a cada tram.',
                perque: 'Els {m3Aigua1} primers van a {preuAigua1}, i només els {m3Aigua3} últims van a {preuAigua3}.',
                groc: ['m3Aigua1', 'm3Aigua2', 'm3Aigua3'],
                blau: ['preuAigua1', 'preuAigua2', 'preuAigua3'],
            },
            {
                falta: 'importAigua2',
                mira: 'detallAigua',
                pista: 'Multiplica els m³ del tram pel seu preu.',
            },
            {
                text: 'En aquesta factura no tot és aigua. Quin import paga les escombraries?',
                toca: ['residus'],
                mira: 'resum',
                pista: 'Escombraries i residus són el mateix.',
                perque: 'La taxa de residus: {residus}. És del municipi, i alguns la cobren amb la factura de l’aigua.',
            },
            {
                text: 'Ara sou cinc a casa i voleu que us allarguin els trams. A quin telèfon truqueu?',
                toca: ['telGestions'],
                mira: 'telefons',
                pista: 'No s’ha espatllat res: s’ha de canviar una dada del contracte.',
                perque: 'A gestions. L’empresa no sap quantes persones hi viviu si no l’hi dieu.',
            },
            {
                text: 'Quantes persones es pensa l’empresa que viviu a casa?',
                toca: ['persones'],
                mira: 'full2',
                pista: 'És una dada del contracte.',
                perque: 'Hi consten {persones}. D’aquest nombre depèn on s’acaba cada tram.',
            },
            {
                falta: 'iva',
                mira: 'detallIva',
                pista: m => `El ${m.text('tipusIva')} d’un nombre és aquest nombre dividit entre 10.`,
            },
            {
                text: 'Quant et costa l’aigua cada mes, de mitjana?',
                escriu: m => m.valor('perMes'),
                unitat: '€',
                mira: 'dades',
                pista: 'Mira quants mesos cobreix la factura.',
                perque: '{total} entre {mesos} són {resposta}. Per comparar dues factures, mira primer quants mesos cobreix cada una.',
                blau: ['total', 'mesos'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si a casa teniu cap factura de l’aigua, mira-hi quants mesos cobreix i fins a quin tram arriba.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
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
    const prova = {
        nom: 'I si gastes més?',
        capcalera: {
            logo: 'aigua',
            emissor: 'Aigües Tranquil·les',
            titol: 'La factura, passada a net',
            detall: 'De l’1 d’octubre al 30 de novembre de 2026',
        },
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
                tipus: 'esglaons',
                id: 'dibuixTrams',
                titol: 'Aigua gastada, per trams',
                clau: 'Amplada: m³. Altura: €/m³. Àrea pintada: el que pagues.',
                trams: TRAMS.Aigua.map((_, i) => ({
                    preu: `preuAigua${i + 1}`,
                    limit: TRAMS.Aigua[i].limit && `limitAigua${i + 1}`,
                })),
                gastat: 'consum',
                fins: 50,
                columnes: COLUMNES_TARIFA,
                files: filesDeTarifa('Aigua', 'aigua'),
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
            {
                tipus: 'barres',
                titol: 'Consum de l’últim any, en m³',
                barres,
                mitjana: 'mitjana',
                files: [
                    { nom: 'Total de l’any', nombres: ['m3Any'] },
                    { nom: 'Mitjana de cada factura', nombres: ['mitjana'] },
                ],
            },
            PartsDelTotal.bloc(PARTS),
        ],
        preguntes: [
            {
                text: 'Gasta el doble d’aigua, 44 m³. L’import també es fa el doble?',
                ajuda: 'És la mateixa factura, passada a net: aquí els nombres es poden canviar.',
                mou: {
                    nom: 'Aigua gastada',
                    unitat: 'm³',
                    min: 1,
                    max: 50,
                    pas: 1,
                    inici: m => m.valor('consum'),
                    canvia: (m3, inicial) => ({ lecturaAra: inicial.valor('lecturaAbans') + m3 }),
                },
                groc: ['consum'],
                fet: (m, inicial) => m.valor('consum') === 2 * inicial.valor('consum'),
                fins: 44,
                resultats: [{ id: 'aigua', nom: 'Només l’aigua' }],
                mira: 'dibuixTrams',
                perque: 'No: passa de {abans} a {aigua}, més del triple. Els m³ de més han caigut als trams cars.',
            },
            {
                text: 'Gasteu el mateix que al principi, però ara sou cinc a casa. Què passa amb el total?',
                mou: {
                    nom: 'Persones a casa',
                    unitat: 'persones',
                    min: 1,
                    max: 8,
                    pas: 1,
                    inici: m => m.valor('persones'),
                    canvia: persones => ({ persones }),
                },
                fet: m => m.valor('persones') === 5,
                fins: 5,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'dibuixTrams',
                perque: 'Els trams s’allarguen, i el total baixa de {abans} a {total}. Però l’empresa no ho fa sola: ho heu de demanar.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els m³ que gastes, sobretot si arriben als trams cars, i quantes persones consten al contracte.',
        },
    };

    return { nom: 'La factura de l’aigua', nodes, investiga, practica, prova };
})();
