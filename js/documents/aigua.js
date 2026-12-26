/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/aigua.js
 * ROL: La factura de l'aigua, amb preus per trams. L'empresa i el consum són
 *      inventats; la tarifa és la de l'àrea de Barcelona del 2026, arrodonida al
 *      cèntim (BOPB del 23/2/2026 i, per al cànon, Decret llei 3/2026), i els trams
 *      s'amplien des de la quarta persona. Tot és per a dos mesos.
 *      Simplificat: la taxa de residus és fixa (de debò depèn de l'habitatge i del
 *      consum) i no hi ha clavegueram, que només es paga en alguns municipis.
 *      A Batxillerat, l'import és una funció a trossos, i el preu n'és el pendent; a la
 *      universitat, si la tarifa és justa: a qui convé, i a qui no.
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

    const any = ultimAny({
        prefix: 'm3',
        que: 'Aigua',
        unitat: 'm³',
        valors: [19, 18, 20, 25, 16],
        ara: 'consum',
        total: { id: 'm3Any', que: 'La suma de les sis barres del gràfic.' },
    });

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
        ...lecturesDelComptador(1284, 1306),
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
            quotaMensual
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
            ...COMUNES.totalDosMesos,
        },
        perMes: { nom: 'Cost de cada mes', unitat: '€', op: 'quocient', de: ['total', 'mesos'] },
        preuMitja: {
            nom: 'Cost mitjà de cada m³',
            unitat: '€/m³',
            op: 'quocient',
            de: ['total', 'consum'],
            que: 'El que t’ha costat cada m³ si hi comptes tota la factura. Són 1.000 litres.',
        },

        ...any.nodes,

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

        // ── I si tots els m³ valguessin igual? ─────────────────────────────
        perTrams: opera('Aigua i cànon, per trams', '€', 'suma', ['aigua', 'canon']),
        preuUnic: { nom: 'Un sol preu per a tots els m³', unitat: '€/m³', valor: 2.01 },
        ambPreuUnic: opera('Aigua i cànon, amb un sol preu', '€', 'producte', ['consum', 'preuUnic']),
    };

    // ── La factura d'una altra casa: uns altres m³ i unes altres persones ───
    const casa = (m, m3, persones = m.valor('persones')) =>
        m.amb({ lecturaAra: m.valor('lecturaAbans') + m3, persones });
    const MES = 1; // m³, els d'una aixeta que degota
    const MENYS = 5; // m³, els que estalvia un capçal de dutxa nou
    const PRESSUPOST = 60; // €
    const [DUES, TRES, CINC] = [15, 22, 37]; // els m³ de dues, tres i cinc persones
    const ivaDe = m => 1 + m.valor('tipusIva') / 100;
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    /** Els m³ que es poden gastar sense passar d'un total. */
    const maximAmb = euros => m => {
        let m3 = 0;
        while (casa(m, m3 + 1).valor('total') <= euros) m3++;
        return m3;
    };
    /** Gastar un 10 % menys: els m³, que cauen tots als trams d'ara, i els euros. */
    function sequera(m) {
        const m3 = 0.1 * m.valor('consum');
        return { m3, estalvi: m3 * (m.valor('preuAigua3') + m.valor('preuCanon2')) * ivaDe(m) };
    }
    /** Fins on arriben els trams d'una casa de cinc persones, que el paper no diu. */
    const tramsDeCinc = m => ({
        columnes: ['Aigua', 'Cànon'],
        files: [1, 2, 3].map(n => [
            `Tram ${n}, fins a`,
            ...['Aigua', 'Canon'].map(tarifa => casa(m, CINC, 5).text(`limit${tarifa}${n}`)),
        ]),
    });
    const TOTA_LA_FACTURA = ['detallAigua', 'detallCanon', 'detallResidus', 'detallIva'];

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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una aixeta que degota pot perdre 1 m³ en dos mesos. Si haguessis gastat 1 m³ més, quant hauria pujat el total?',
                ajuda: 'Amb el cànon i l’IVA. Toca el paper per acostar-t’hi.',
                escriu: m => casa(m, m.valor('consum') + MES).valor('total') - m.valor('total'),
                unitat: '€',
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: 'Aquest m³ cauria al tram 3 de l’aigua i al tram 2 del cànon. I, a tot això, s’hi afegeix l’IVA.',
                perque: m =>
                    `Hauria pujat {resposta}. En canvi, el primer m³ només costa ${dec((m.valor('preuAigua1') + m.valor('preuCanon1')) * ivaDe(m))} €. Com més aigua gastes, més car et surt cada m³ nou.`,
                formula: m =>
                    `(${m.numero('preuAigua3')} + ${m.numero('preuCanon2')}) · ${dec(ivaDe(m))} = ${dec((m.valor('preuAigua3') + m.valor('preuCanon2')) * ivaDe(m))}`,
                blau: ['preuAigua3', 'preuCanon2', 'tipusIva'],
            },
            {
                nivell: 2,
                text: 'El preu de cada m³ puja com una escala. Quina gràfica fa l’import que pagues, segons els m³ que gastes?',
                tria: [
                    'Una línia trencada, cada vegada més inclinada',
                    'Una escala, amb un salt a cada tram',
                    'Una recta que passa per l’origen',
                ],
                mira: 'full2',
                mostra: 'dibuix',
                pista: 'Dins d’un mateix tram, cada m³ de més costa igual. Quina gràfica puja sempre el mateix?',
                perque: 'Dins de cada tram, la gràfica és una recta, i el preu n’és el pendent. Quan canvies de tram, l’import no fa cap salt: comença a pujar més de pressa.',
            },
            {
                nivell: 2,
                text: 'Fas un full de càlcul que diu què costarà l’aigua, sense el cànon. Si x són els m³ i en gastes entre 18 i 30, quina fórmula hi va?',
                tria: ['19,74 + 2,56 · (x − 18)', '2,56 · x', '19,74 + 2,56 · x'],
                mira: 'full2',
                mostra: 'detallAigua',
                pista: 'Els 18 primers m³ es paguen als preus dels trams 1 i 2. Quants en queden per pagar al preu del tram 3?',
                perque: 'Els 18 primers m³ costen 19,74 €, i només els altres es paguen a {preuAigua3}. Amb els teus {consum}, surt {aigua}. És una funció definida a trossos:',
                formula: [
                    'f(x) = 0,82x,  si x ≤ 12',
                    'f(x) = 9,84 + 1,65(x − 12),  si 12 < x ≤ 18',
                    'f(x) = 19,74 + 2,56(x − 18),  si 18 < x ≤ 30',
                ],
                blau: ['importAigua1', 'importAigua2', 'preuAigua3'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Per què els primers m³ són els més barats?',
                tria: [
                    'Perquè l’aigua necessària sigui barata, i malgastar-la, cara',
                    'Perquè portar els primers m³ costa menys',
                    'Perquè l’empresa vol que en gastis més',
                ],
                mira: 'tot',
                mostra: 'tarifes',
                pista: 'Compara el preu del primer tram amb el de l’últim. Què et fa fer, aquesta diferència?',
                perque: 'És una decisió política: portar l’últim m³ costa, més o menys, com portar el primer. La llei europea demana que el preu de l’aigua animi a no malgastar-la.',
                font: 'Directiva 2000/60/CE, la directiva marc de l’aigua, article 9.',
                blau: ['preuAigua1', 'preuAigua5'],
            },
            {
                nivell: 3,
                text: 'Si tots els m³ valguessin igual, quin preu faria que paguessis el mateix que ara per l’aigua i el cànon, sense la part fixa?',
                ajuda: 'Amb dos decimals. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('perTrams') / m.valor('consum'),
                unitat: '€/m³',
                mira: 'tot',
                mostra: ['detallAigua', 'detallCanon'],
                pista: 'Suma els imports de tots els trams, els de l’aigua i els del cànon, i reparteix-ho entre els m³.',
                perque: '{resposta}. Amb un sol preu, qui gasta menys que tu pagaria més que ara, i qui gasta més, menys. Els trams fan el contrari.',
                formula: m =>
                    `{${m.numero('aigua')} + ${m.numero('canon')}}/{${m.numero('consum')}} = ${dec(m.valor('perTrams') / m.valor('consum'))}`,
                blau: ['importAigua1', 'importAigua2', 'importAigua3', 'importCanon1', 'importCanon2'],
            },
            {
                nivell: 3,
                text: 'La companyia et cobra el cànon de l’aigua, però no se’l queda. A qui el dona?',
                tria: ['A l’Agència Catalana de l’Aigua', 'A l’ajuntament del teu municipi', 'A l’Estat, amb l’IVA'],
                mira: 'tot',
                mostra: 'normativa',
                pista: 'És a la lletra petita del segon full, on parla dels tributs.',
                perque: 'És un impost de la Generalitat, i paga depuradores, embassaments i la neteja dels rius. En canvi, la taxa de residus és de l’ajuntament, i l’IVA el recapta l’Estat.',
                font: 'Decret legislatiu 3/2003, el text refós de la llei d’aigües de Catalunya.',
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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'No vols pagar més de 60 € cada dos mesos. Quants m³ pots gastar, com a màxim?',
                ajuda: 'Compta-hi tota la factura. Toca el paper per acostar-t’hi.',
                escriu: maximAmb(PRESSUPOST),
                unitat: 'm³',
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: 'Comença pel final: resta la taxa de residus, treu l’IVA i resta les dues quotes fixes. El que queda és per als m³.',
                perque: m => {
                    const maxim = maximAmb(PRESSUPOST)(m);
                    return `Com a màxim, {resposta}: pagaries ${casa(m, maxim).text('total')}. Amb un m³ més ja passaries de 60 €: serien ${casa(m, maxim + 1).text('total')}.`;
                },
                formula: m => {
                    const perAlsM3 =
                        (PRESSUPOST - m.valor('residus')) / ivaDe(m) - m.valor('quota') - m.valor('canonFix');
                    const [tram1, tram2] = [1, 2].map(n => m.valor(`preuAigua${n}`) + m.valor('preuCanon1'));
                    return [
                        `{${PRESSUPOST} − ${dec(m.valor('residus'), 0)}}/{${dec(ivaDe(m))}} − ${m.numero('quota')} − ${m.numero('canonFix')} = ${dec(perAlsM3)}`,
                        `12 + {${dec(perAlsM3)} − 12 · ${dec(tram1)}}/{${dec(tram2)}} = ${dec(12 + (perAlsM3 - 12 * tram1) / tram2, 1)}`,
                    ];
                },
                blau: ['quota', 'canonFix', 'residus', 'tipusIva', 'preuAigua1', 'preuAigua2', 'preuCanon1'],
            },
            {
                nivell: 2,
                text: 'Amb un capçal de dutxa nou, a casa gasteu 5 m³ menys en dos mesos. Quant baixa el total?',
                ajuda: 'Amb el cànon i l’IVA. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('total') - casa(m, m.valor('consum') - MENYS).valor('total'),
                unitat: '€',
                mira: 'full2',
                mostra: 'dibuix',
                pista: 'Els que t’estalvies són els últims: 4 són del tram 3 de l’aigua, i un, del tram 2.',
                perque: 'Baixa {resposta}, perquè els m³ que t’estalvies són els més cars. Si p(x) és el preu del m³ amb el cànon i l’IVA, és l’àrea que hi ha sota la gràfica entre 17 i 22 m³:',
                formula: m => {
                    const [tram2, tram3] = [
                        m.valor('preuAigua2') + m.valor('preuCanon1'),
                        m.valor('preuAigua3') + m.valor('preuCanon2'),
                    ];
                    return `∫_{17}^{22} p(x) dx = (1 · ${dec(tram2)} + 4 · ${dec(tram3)}) · ${dec(ivaDe(m))}`;
                },
                blau: ['aigua'],
            },
            {
                nivell: 2,
                text: 'Hi ha sequera, i us demanen gastar un 10 % menys d’aigua. Quin tant per cent baixaria el total?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => (100 * sequera(m).estalvi) / m.valor('total'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: m =>
                    `Un 10 % de {consum} són ${dec(sequera(m).m3, 1)} m³. Quant pagues ara per cada un d’aquests, amb el cànon i l’IVA?`,
                perque: 'Un {resposta}, més del 10 %. La part fixa no baixa, però els m³ que deixes de gastar són els més cars de tots.',
                formula: m =>
                    `{${dec(sequera(m).m3, 1)} · (${m.numero('preuAigua3')} + ${m.numero('preuCanon2')}) · ${dec(ivaDe(m))}}/{${m.numero('total')}} = ${dec(sequera(m).estalvi / m.valor('total'), 3)}`,
                blau: ['preuAigua3', 'preuCanon2', 'tipusIva', 'total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `En un pis, dues persones gasten ${DUES} m³; en un altre, tres persones en gasten ${TRES}. Si visquessin totes cinc juntes i gastessin el mateix, quant s’estalviarien?`,
                ajuda: 'Ho pots fer amb un full de càlcul. Per a cinc persones, els trams s’allarguen:',
                dada: tramsDeCinc,
                escriu: m =>
                    casa(m, DUES, 2).valor('total') + casa(m, TRES, 3).valor('total') - casa(m, CINC, 5).valor('total'),
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: ['tarifes', 'tarifesCanon'],
                pista: `Fes les tres factures senceres: la de ${DUES} m³, la de ${TRES} m³ i la de ${CINC} m³, amb els trams allargats.`,
                perque: '{resposta} cada dos mesos. En un sol pis es paga una sola quota de servei i una sola taxa de residus, i els trams són més llargs. Per això, compartir pis surt més barat.',
                blau: ['preuAigua1', 'preuAigua2', 'preuAigua3', 'preuCanon1', 'preuCanon2'],
            },
            {
                nivell: 3,
                text: m =>
                    `A casa sou cinc i gasteu ${CINC} m³, però al contracte hi consten tres persones. Amb els trams per a cinc, pagaríeu ${casa(m, CINC, 5).text('total')}. Quant perdeu en un any?`,
                ajuda: 'Ho pots fer amb un full de càlcul.',
                escriu: m => 6 * (casa(m, CINC, 3).valor('total') - casa(m, CINC, 5).valor('total')),
                unitat: '€',
                marge: 0.1,
                mira: 'tot',
                mostra: ['tarifes', 'tarifesCanon'],
                pista: `Primer, què pagueu ara per ${CINC} m³, amb els trams d’aquest paper? I cada factura és de dos mesos.`,
                perque: m =>
                    `{resposta}: cada factura us surt ${dec(casa(m, CINC, 3).valor('total') - casa(m, CINC, 5).valor('total'))} € més cara. L’empresa no sap quants sou: demaneu l’ampliació de trams, amb el volant de convivència de l’ajuntament.`,
                blau: [
                    'preuAigua1',
                    'preuAigua2',
                    'preuAigua3',
                    'preuAigua4',
                    'preuAigua5',
                    'preuCanon1',
                    'preuCanon4',
                ],
            },
            {
                nivell: 3,
                text: 'Una família no pot pagar la factura de l’aigua. Què ha de fer la companyia abans de tallar-l’hi?',
                tria: [
                    'Demanar un informe als serveis socials',
                    'Enviar-li dos avisos, i ja és suficient',
                    'Res: la pot tallar l’endemà mateix',
                ],
                mira: 'tot',
                mostra: 'drets',
                pista: 'És a la lletra petita, al costat d’on diu com es reclama.',
                perque: 'Si l’informe diu que la família és vulnerable, no la pot deixar sense aigua. A Catalunya, la mateixa llei també val per a la llum i el gas.',
                font: 'Llei 24/2015, contra l’emergència en l’habitatge i la pobresa energètica, article 6.',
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
    const mouConsum = {
        nom: 'Aigua gastada',
        unitat: 'm³',
        min: 1,
        max: 50,
        pas: 1,
        inici: m => m.valor('consum'),
        canvia: (m3, inicial) => ({ lecturaAra: inicial.valor('lecturaAbans') + m3 }),
    };
    const prova = {
        nom: 'I si gastes més?',
        capcalera: {
            logo: 'aigua',
            emissor: 'Aigües de Vilaexemple',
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
                barres: any.barres,
                mitjana: 'mitjana',
                files: [
                    { nom: 'Total de l’any', nombres: ['m3Any'] },
                    { nom: 'Mitjana de cada factura', nombres: ['mitjana'] },
                ],
            },
            PartsDelTotal.bloc(PARTS),
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaTotal',
                titol: 'El total, segons els m³',
                x: { id: 'consum', fins: 50, pas: 1, marques: [0, 12, 18, 30, 36, 50] },
                eix: 50,
                corbes: [{ id: 'total', nom: 'Total', on: 46 }],
                files: [
                    { nom: 'Aigua gastada', nombres: ['consum'] },
                    { nom: 'Total', nombres: ['total'], corba: 1 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaMitja',
                titol: 'El que et surt cada m³, de mitjana',
                x: { id: 'consum', des: 4, fins: 50, pas: 1, marques: [12, 18, 30, 36, 50] },
                eix: 2,
                corbes: [{ id: 'preuMitja', nom: 'De mitjana', on: 44 }],
                files: [
                    { nom: 'Aigua gastada', nombres: ['consum'] },
                    { nom: 'Cada m³, de mitjana', nombres: ['preuMitja'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaPreuUnic',
                titol: 'Aigua i cànon: per trams o amb un sol preu',
                x: { id: 'consum', fins: 50, pas: 1, marques: [0, 12, 18, 30, 36, 50] },
                eix: 50,
                corbes: [
                    { id: 'perTrams', nom: 'Amb els trams', on: 45 },
                    { id: 'ambPreuUnic', nom: 'Amb un sol preu', on: 34 },
                ],
                files: [
                    { nom: 'Aigua gastada', nombres: ['consum'] },
                    { nom: 'Amb els trams', nombres: ['perTrams'], corba: 1 },
                    { nom: 'Amb un sol preu', nombres: ['ambPreuUnic'], corba: 2 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Gasta el doble d’aigua, 44 m³. L’import també es fa el doble?',
                ajuda: 'És la mateixa factura, passada a net: aquí els nombres es poden canviar.',
                mou: mouConsum,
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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Amb quin consum et surt més barat cada m³, de mitjana?',
                mou: mouConsum,
                fet: m => m.valor('consum') === 18,
                fins: 18,
                resultats: [{ id: 'preuMitja', nom: 'Cada m³, de mitjana' }],
                mira: 'corbaMitja',
                perque: 'Amb {consum}, just abans de canviar de tram. Si en gastes menys, la part fixa es reparteix entre pocs m³; si en gastes més, els últims són més cars. Si T(x) és el total, el gràfic és el de:',
                formula: '{T(x)}/{x}',
            },
            {
                nivell: 2,
                text: 'T’arriba una factura de gairebé 150 €, i no has fet res de diferent: tens una fuita. Quants m³ hi ha comptats?',
                mou: mouConsum,
                fet: m => Math.abs(m.valor('total') - 150) < 2,
                fins: 34,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'corbaTotal',
                perque: 'Són {consum}: 12 més que de costum, gairebé 200 litres cada dia. Una cisterna que perd aigua els pot gastar. A partir de 30 m³, la gràfica puja molt de pressa.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Amb un sol preu, {preuUnic}, a partir de quants m³ pagaries menys que amb els trams?',
                mou: mouConsum,
                fet: primerCop('lecturaAra', -1, m => m.valor('ambPreuUnic') < m.valor('perTrams')),
                fins: 23,
                resultats: [
                    { id: 'perTrams', nom: 'Amb els trams' },
                    { id: 'ambPreuUnic', nom: 'Amb un sol preu' },
                ],
                mira: 'corbaPreuUnic',
                perque: 'A partir de {consum}. Amb un sol preu hi surt guanyant qui gasta molta aigua, i hi surt perdent qui en gasta poca. Per això la tarifa va per trams.',
            },
            {
                nivell: 3,
                text: 'A casa teva, el preu mitjà de l’aigua és de {preuMitja}. Amb quin consum seria més del doble?',
                mou: mouConsum,
                fet: (m, inicial) =>
                    primerCop('lecturaAra', 1, x => x.valor('preuMitja') > 2 * inicial.valor('preuMitja'))(m),
                fins: 5,
                resultats: [{ id: 'preuMitja', nom: 'Cada m³, de mitjana' }],
                mira: 'corbaMitja',
                perque: 'Amb {consum}, el preu mitjà és de {preuMitja}, perquè gairebé tot és part fixa. Li passa a qui viu en un pis petit i gasta poc. Els trams l’ajuden; en canvi, les quotes fixes, no.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els m³ que gastes, sobretot si arriben als trams cars, i quantes persones consten al contracte.',
        },
    };

    return { nom: 'La factura de l’aigua', grup: 'casa', nodes, investiga, practica, prova };
})();
