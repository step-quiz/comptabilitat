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
        total: { id: 'm3Any', que: 'És la suma de les sis barres del gràfic.' },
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
                            ? 'Són els primers m³ que has gastat, i també són els més barats.'
                            : `Són els m³ que ja no caben al tram ${i}. Només pagues més cars aquests m³, i no tots els m³ que has gastat.`,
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
            que: 'La factura de l’aigua sol arribar cada dos mesos. En canvi, la factura de la llum sol arribar cada mes. Per comparar-les, divideix el total de l’aigua entre dos.',
        },
        persones: {
            nom: 'Persones a casa',
            unitat: 'persones',
            valor: 3,
            que: 'Són les persones que consten al contracte. Si a casa teva viviu més de tres persones, els trams poden ser més llargs i pagareu menys, però ho heu de demanar.',
        },

        // El comptador
        ...lecturesDelComptador(1284, 1306),
        consum: {
            nom: 'Aigua gastada',
            unitat: 'm³',
            op: 'resta',
            de: ['lecturaAra', 'lecturaAbans'],
            que: 'És la diferència entre les dues lectures del comptador. Un metre cúbic (1 m³) són 1.000 litres d’aigua: més o menys, quinze dutxes.',
        },

        // La part fixa
        ...perCada(
            [
                {
                    id: 'quota',
                    preuId: 'preuQuota',
                    nom: 'Quota de servei',
                    preu: 10.58,
                    que: 'És el que pagues per tenir aigua a casa, encara que no en gastis gens. Depèn de l’habitatge: com més aixetes hi ha, més alta és la quota.',
                },
                {
                    id: 'canonFix',
                    preuId: 'preuCanonFix',
                    nom: 'Part fixa del cànon',
                    preu: 1,
                    que: 'El cànon té una part fixa, que no depèn de l’aigua que gastes. Aquesta part es paga des del 2026.',
                },
                {
                    id: 'residus',
                    preuId: 'preuResidus',
                    nom: 'Taxa de residus',
                    preu: 5.5,
                    que: 'Aquest import no té res a veure amb l’aigua: serveix per pagar la recollida de les escombraries. Alguns municipis el cobren a la factura de l’aigua.',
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
            que: 'És el que pagues pels m³ que has gastat. Cada m³ es paga al preu del seu tram.',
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
            que: 'L’IVA de l’aigua és d’un {tipusIva}, més baix que l’IVA de la llum. La taxa de residus no porta IVA.',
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
            que: 'És el que t’ha costat cada m³ (1.000 litres d’aigua), si comptes tota la factura. Surt de dividir el total entre els m³ que has gastat.',
        },

        ...any.nodes,

        // Les parts de la factura i on van els diners
        companyia: {
            nom: 'Subministrament d’aigua',
            unitat: '€',
            op: 'suma',
            de: ['quota', 'aigua'],
            que: 'És el que cobra l’empresa per portar l’aigua fins a casa teva: una quota fixa, i els m³ que has gastat.',
        },
        canonTotal: {
            nom: 'Cànon de l’aigua',
            unitat: '€',
            op: 'suma',
            de: ['canonFix', 'canon'],
            que: 'És un impost de la Generalitat, que serveix per pagar depuradores i embassaments. L’empresa te’l cobra, però no se’l queda: després l’ha de pagar a la Generalitat.',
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
            text: 'Hi ha un munt de nombres, i el preu de l’aigua canvia a mitja factura. T’ensenyarem, en uns quants passos, per què no tots els m³ d’aigua costen el mateix.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'En primer lloc, has de saber quants euros has de pagar. En quina línia ho diu?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros. El total acostuma a tenir les xifres més grosses de tota la factura.',
                perque: 'Has de pagar {total}. Per saber si és molt o és poc, també has de saber quants mesos cobreix la factura.',
            },
            {
                text: 'Quants mesos d’aigua estàs pagant en aquesta factura?',
                toca: ['mesos', 'periode'],
                mira: 'dades',
                pista: 'No busquis una data sola, sinó un nombre de mesos. Llegeix el nom de cada línia.',
                perque: 'La factura cobreix {mesos}. Per tant, l’aigua et costa {perMes} cada mes. La factura de l’aigua sol arribar cada dos mesos. En canvi, la factura de la llum sol arribar cada mes.',
                blau: ['total'],
            },
            {
                text: 'Quants metres cúbics (m³) d’aigua has gastat en aquests dos mesos?',
                toca: ['consum'],
                mira: 'lectures',
                pista: 'Les dues lectures diuen què marcava el comptador en dos dies diferents. El comptador no torna mai a zero. Per tant, el que has gastat és la diferència entre les dues lectures.',
                perque: 'Has gastat {consum}. Surt de restar dos nombres: el que marca ara el comptador, menys el que marcava fa dos mesos. Cada m³ són 1.000 litres d’aigua.',
                blau: ['lecturaAra', 'lecturaAbans'],
            },
            {
                text: 'El total surt de sumar quatre imports. Quin d’aquests quatre imports és el més gran?',
                toca: ['companyia'],
                mira: 'resum',
                pista: 'Mira els quatre imports que hi ha just a sobre del total, i compara’ls.',
                perque: 'L’import més gran és el subministrament, {companyia}. És el que cobra l’empresa per portar l’aigua fins a casa teva.',
            },
            {
                text: 'Hi ha coses que has de pagar encara que no gastis gens d’aigua. Troba una d’aquestes línies.',
                toca: ['quota', 'canonFix', 'residus'],
                mira: ['detallAigua', 'detallCanon', 'detallResidus'],
                pista: 'L’aigua que gastes es mesura en m³. Per tant, busca una línia on no hi hagi cap quantitat de m³.',
                perque: 'La quota de servei, la part fixa del cànon i la taxa de residus es paguen cada mes, gastis l’aigua que gastis. En aquesta factura, són {fix} en total.',
            },
            {
                text: 'L’aigua es paga per trams: els primers m³ són més barats, i els últims són més cars. Quin és el preu més alt que has arribat a pagar?',
                toca: ['preuAigua3'],
                mira: 'detallAigua',
                pista: 'A cada línia hi ha el preu d’un tram: és el nombre que acaba en €/m³. Compara els tres preus.',
                perque: 'El preu més alt és {preuAigua3}, que és el preu del tram 3. Però només has pagat aquest preu pels últims {m3Aigua3}. En canvi, els primers {m3Aigua1} t’han costat {preuAigua1}.',
                blau: ['m3Aigua3'],
            },
            {
                text: 'Al dibuix, cada esglaó és un tram, i l’àrea pintada és el que pagues per l’aigua. Si gastessis 1 m³ més, quant et costaria aquest m³?',
                tria: m => ['preuAigua3', 'preuAigua1', 'aigua'].map(id => euros(m.valor(id))),
                mira: 'dibuix',
                pista: 'Si gastes més aigua, la part pintada creix cap a la dreta. Mira en quin esglaó s’ha acabat la part pintada, i busca el preu d’aquest esglaó.',
                perque: 'Al tram 3 encara hi caben més m³. Per tant, aquest m³ el pagaries al preu del tram 3. Com més aigua gastes, més car et surt cada m³ nou.',
            },
            {
                text: 'Un d’aquests quatre imports és un impost que només pagues per l’aigua. Quin és?',
                toca: ['canonTotal'],
                mira: 'resum',
                pista: 'Hi ha dos imports que porten la paraula «aigua». Un import és el que cobra l’empresa per portar-te-la, i l’altre import és l’impost.',
                perque: 'És el cànon de l’aigua, {canonTotal}. Aquests diners van a parar a la Generalitat, i serveixen per pagar depuradores i embassaments.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una aixeta que degota pot perdre 1 m³ en dos mesos. Si haguessis gastat aquest m³ de més, quants euros hauria pujat el total?',
                ajuda: 'Compta també el cànon i l’IVA. Pots tocar el paper per acostar-t’hi.',
                escriu: m => casa(m, m.valor('consum') + MES).valor('total') - m.valor('total'),
                unitat: '€',
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: 'Pagaries aquest m³ al preu del tram 3 de l’aigua i, a més, al preu del tram 2 del cànon. Suma aquests dos preus, i afegeix-hi l’IVA.',
                perque: m =>
                    `El total hauria pujat {resposta}. En canvi, el primer m³ que gastes només costa ${dec((m.valor('preuAigua1') + m.valor('preuCanon1')) * ivaDe(m))} €. Com més aigua gastes, més car et surt cada m³ nou.`,
                formula: m =>
                    `(${m.numero('preuAigua3')} + ${m.numero('preuCanon2')}) · ${dec(ivaDe(m))} = ${dec((m.valor('preuAigua3') + m.valor('preuCanon2')) * ivaDe(m))}`,
                blau: ['preuAigua3', 'preuCanon2', 'tipusIva'],
            },
            {
                nivell: 2,
                text: 'La gràfica del preu de cada m³ té forma d’escala. Quina forma té la gràfica de l’import que pagues, segons els m³ que gastes?',
                tria: [
                    'Una línia trencada, cada vegada més inclinada',
                    'Una escala, amb un salt a cada tram',
                    'Una recta que passa per l’origen',
                ],
                mira: 'full2',
                mostra: 'dibuix',
                pista: 'Dins d’un mateix tram, cada m³ nou fa pujar l’import la mateixa quantitat. Pensa quina gràfica puja sempre el mateix, i què li passa quan canvies de tram.',
                perque: 'Dins de cada tram, la gràfica és un tros de recta, i el pendent és el preu de cada m³. Quan canvies de tram, l’import no fa cap salt, però comença a pujar més de pressa.',
            },
            {
                nivell: 2,
                text: 'Vols fer un full de càlcul que digui quant et costarà l’aigua, sense el cànon. Si x són els m³ que gastes, i en gastes entre 18 i 30, quina fórmula hi has d’escriure?',
                tria: ['19,74 + 2,56 · (x − 18)', '2,56 · x', '19,74 + 2,56 · x'],
                mira: 'full2',
                mostra: 'detallAigua',
                pista: 'Els primers 18 m³ els pagues als preus del tram 1 i del tram 2. Per tant, al preu del tram 3 només pagues els m³ que passen de 18.',
                perque: 'Els primers 18 m³ costen 19,74 €, i només els altres m³ es paguen a {preuAigua3}. Comprova-ho amb els teus {consum}: surten {aigua}. És una funció definida a trossos:',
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
                text: 'Per què els primers m³ d’aigua són els més barats?',
                tria: [
                    'Perquè l’aigua necessària sigui barata, i malgastar-la, cara',
                    'Perquè portar els primers m³ costa menys',
                    'Perquè l’empresa vol que en gastis més',
                ],
                mira: 'tot',
                mostra: 'tarifes',
                pista: 'Compara el preu del primer tram amb el preu de l’últim tram. Pensa què faries, si haguessis de pagar tota l’aigua al preu de l’últim tram.',
                perque: 'Portar l’últim m³ costa, més o menys, el mateix que portar el primer. Per tant, els trams són una decisió política: la llei europea demana que el preu de l’aigua ajudi a no malgastar-la.',
                font: 'Directiva 2000/60/CE, la directiva marc de l’aigua, article 9.',
                blau: ['preuAigua1', 'preuAigua5'],
            },
            {
                nivell: 3,
                text: 'Imagina’t que tots els m³ valen igual. Quin hauria de ser aquest preu, perquè paguessis el mateix que ara per l’aigua i el cànon? No comptis la part fixa.',
                ajuda: 'Escriu dos decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('perTrams') / m.valor('consum'),
                unitat: '€/m³',
                mira: 'tot',
                mostra: ['detallAigua', 'detallCanon'],
                pista: 'Suma els imports de tots els trams: els trams de l’aigua i els trams del cànon. Després, divideix el resultat entre els m³ que has gastat.',
                perque: 'El preu hauria de ser de {resposta}. Amb un sol preu, qui gasta menys aigua que tu pagaria més que ara. En canvi, qui gasta més aigua que tu pagaria menys. Amb els trams, passa el contrari.',
                formula: m =>
                    `{${m.numero('aigua')} + ${m.numero('canon')}}/{${m.numero('consum')}} = ${dec(m.valor('perTrams') / m.valor('consum'))}`,
                blau: ['importAigua1', 'importAigua2', 'importAigua3', 'importCanon1', 'importCanon2'],
            },
            {
                nivell: 3,
                text: 'La companyia et cobra el cànon de l’aigua, però no es queda aquests diners. A qui els ha de donar?',
                tria: ['A l’Agència Catalana de l’Aigua', 'A l’ajuntament del teu municipi', 'A l’Estat, amb l’IVA'],
                mira: 'tot',
                mostra: 'normativa',
                pista: 'Ho diu la lletra petita del segon full. Busca la part que es diu «Tributs».',
                perque: 'El cànon és un impost de la Generalitat, i serveix per pagar depuradores, embassaments i la neteja dels rius. En canvi, la taxa de residus és per a l’ajuntament, i l’IVA el recapta l’Estat.',
                font: 'Decret legislatiu 3/2003, el text refós de la llei d’aigües de Catalunya.',
            },
        ],
        final: {
            titol: 'Ja saps llegir una factura de l’aigua',
            text: 'Quan arribi a casa teva una factura de l’aigua, mira quants mesos cobreix, i fins a quin tram has arribat. La part del paper que ara no es veu bé només et farà falta per fer gestions.',
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'consum',
                mira: 'lectures',
                pista: 'Al paper hi ha dues lectures del comptador: la lectura d’ara i la lectura de fa dos mesos. Resta la lectura més petita de la lectura més gran.',
            },
            {
                text: 'En aquesta factura has arribat fins al tram 3. A quin preu pagues l’aigua que has gastat?',
                tria: [
                    'Cada m³, al preu del seu tram',
                    'Tots els m³, al preu del tram 3',
                    'Tots els m³, al preu del tram 1',
                ],
                mira: 'detallAigua',
                pista: 'Cada línia és un tram. Mira quants m³ hi ha a cada línia, i a quin preu els pagues.',
                perque: 'Els primers {m3Aigua1} els pagues a {preuAigua1}. En canvi, els últims {m3Aigua3} els pagues a {preuAigua3}.',
                groc: ['m3Aigua1', 'm3Aigua2', 'm3Aigua3'],
                blau: ['preuAigua1', 'preuAigua2', 'preuAigua3'],
            },
            {
                falta: 'importAigua2',
                mira: 'detallAigua',
                pista: 'En aquesta línia hi ha els m³ que cauen al tram 2, i el preu de cada m³. Multiplica aquests dos nombres.',
            },
            {
                text: 'En aquesta factura no tot és aigua: també pagues la recollida de les escombraries. Quin import és?',
                toca: ['residus'],
                mira: 'resum',
                pista: 'Busca la paraula «residus», que és un altre nom de les escombraries.',
                perque: 'És la taxa de residus, {residus}. Aquests diners són per a l’ajuntament. Alguns municipis cobren aquesta taxa a la factura de l’aigua.',
            },
            {
                text: 'Ara a casa teva viviu cinc persones, i vols demanar que us allarguin els trams. A quin telèfon has de trucar?',
                toca: ['telGestions'],
                mira: 'telefons',
                pista: 'No s’ha espatllat res. Només vols canviar una dada del contracte.',
                perque: 'Has de trucar al telèfon de gestions. L’empresa no pot saber quantes persones viviu a casa, si tu no li ho dius.',
            },
            {
                text: 'Segons l’empresa, quantes persones viviu a casa teva?',
                toca: ['persones'],
                mira: 'full2',
                pista: 'Busca la part del paper on hi ha les dades del contracte.',
                perque: 'Al contracte hi consten {persones}. És un nombre important, perquè els trams són més llargs si a casa hi viu més gent.',
            },
            {
                falta: 'iva',
                mira: 'detallIva',
                pista: m =>
                    `L’IVA és el ${m.text('tipusIva')} del nombre que hi ha a la mateixa línia. Per calcular-lo, divideix aquest nombre entre 10.`,
            },
            {
                text: 'Quant et costa l’aigua cada mes, de mitjana?',
                escriu: m => m.valor('perMes'),
                unitat: '€',
                mira: 'dades',
                pista: 'Mira quants mesos cobreix la factura, i divideix el total entre aquests mesos.',
                perque: 'L’aigua et costa {resposta} cada mes: és el que surt de dividir {total} entre {mesos}. Abans de comparar dues factures, mira quants mesos cobreix cada factura.',
                blau: ['total', 'mesos'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'No vols pagar més de 60 € cada dos mesos. Quants m³ d’aigua pots gastar, com a màxim?',
                ajuda: 'Compta tota la factura, i no només l’aigua. Pots tocar el paper per acostar-t’hi.',
                escriu: maximAmb(PRESSUPOST),
                unitat: 'm³',
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: 'Comença pel final. Dels 60 €, resta’n la taxa de residus. Després, treu-ne l’IVA i les dues quotes fixes. Els euros que queden són per pagar els m³.',
                perque: m => {
                    const maxim = maximAmb(PRESSUPOST)(m);
                    return `Com a màxim, en pots gastar {resposta}, i pagaries ${casa(m, maxim).text('total')}. Si gastessis un m³ més, ja pagaries ${casa(m, maxim + 1).text('total')}.`;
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
                text: 'Has canviat el capçal de la dutxa, i ara a casa gasteu 5 m³ menys en dos mesos. Quants euros baixa el total de la factura?',
                ajuda: 'Compta també el cànon i l’IVA. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('total') - casa(m, m.valor('consum') - MENYS).valor('total'),
                unitat: '€',
                mira: 'full2',
                mostra: 'dibuix',
                pista: 'T’estalvies els últims 5 m³: quatre són del tram 3 de l’aigua, i un és del tram 2. Mira també de quins trams del cànon són aquests m³.',
                perque: 'El total baixa {resposta}, perquè els m³ que t’estalvies són els més cars. Si p(x) és el preu de cada m³, amb el cànon i l’IVA, l’estalvi és l’àrea que hi ha sota la gràfica, entre 17 i 22 m³:',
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
                text: 'Hi ha sequera, i et demanen que gastis un 10 % menys d’aigua. Si ho fas, quin tant per cent baixarà el total de la factura?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => (100 * sequera(m).estalvi) / m.valor('total'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: TOTA_LA_FACTURA,
                pista: m =>
                    `Un 10 % de {consum} són ${dec(sequera(m).m3, 1)} m³, i t’estalviaries els més cars. Calcula quants euros pagues ara per aquests m³, amb el cànon i l’IVA, i divideix el resultat entre el total.`,
                perque: 'El total baixarà un {resposta}, més d’un 10 %. La part fixa de la factura no baixa, però els m³ que deixes de gastar són els més cars de tots.',
                formula: m =>
                    `{${dec(sequera(m).m3, 1)} · (${m.numero('preuAigua3')} + ${m.numero('preuCanon2')}) · ${dec(ivaDe(m))}}/{${m.numero('total')}} = ${dec(sequera(m).estalvi / m.valor('total'), 3)}`,
                blau: ['preuAigua3', 'preuCanon2', 'tipusIva', 'total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `En un pis viuen dues persones, que gasten ${DUES} m³. En un altre pis viuen tres persones, que gasten ${TRES} m³. Si visquessin totes cinc al mateix pis, amb el mateix consum, quants euros s’estalviarien?`,
                ajuda: 'Pots fer servir un full de càlcul. Si al contracte hi consten cinc persones, els trams són més llargs:',
                dada: tramsDeCinc,
                escriu: m =>
                    casa(m, DUES, 2).valor('total') + casa(m, TRES, 3).valor('total') - casa(m, CINC, 5).valor('total'),
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: ['tarifes', 'tarifesCanon'],
                pista: `Calcula tres factures senceres: la de ${DUES} m³, la de ${TRES} m³ i, amb els trams més llargs, la de ${CINC} m³. Després, compara la tercera factura amb la suma de les altres dues.`,
                perque: 'S’estalviarien {resposta} cada dos mesos. En un sol pis només es paga una quota de servei i una taxa de residus i, a més, els trams són més llargs. Per això, compartir pis surt més a compte.',
                blau: ['preuAigua1', 'preuAigua2', 'preuAigua3', 'preuCanon1', 'preuCanon2'],
            },
            {
                nivell: 3,
                text: m =>
                    `A casa teva viviu cinc persones i gasteu ${CINC} m³, però al contracte només hi consten tres persones. Si hi constessin totes cinc, pagaríeu ${casa(m, CINC, 5).text('total')}. Quants euros perdeu en un any?`,
                ajuda: 'Pots fer servir un full de càlcul.',
                escriu: m => 6 * (casa(m, CINC, 3).valor('total') - casa(m, CINC, 5).valor('total')),
                unitat: '€',
                marge: 0.1,
                mira: 'tot',
                mostra: ['tarifes', 'tarifesCanon'],
                pista: `Calcula què pagueu ara per ${CINC} m³, amb els trams d’aquest paper, i compara-ho amb el que pagaríeu. Després, multiplica la diferència per les factures que arriben en un any.`,
                perque: m =>
                    `Perdeu {resposta}, perquè cada factura us costa ${dec(casa(m, CINC, 3).valor('total') - casa(m, CINC, 5).valor('total'))} € més. L’empresa no sap quantes persones viviu a casa. Per això, has de demanar l’ampliació de trams, amb el volant de convivència de l’ajuntament.`,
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
                text: 'Una família no pot pagar la factura de l’aigua. Abans de deixar-la sense aigua, què ha de fer la companyia?',
                tria: [
                    'Demanar un informe als serveis socials',
                    'Enviar dos avisos a la família',
                    'Res: pot tallar l’aigua l’endemà mateix',
                ],
                mira: 'tot',
                mostra: 'drets',
                pista: 'Ho diu la lletra petita del segon full. Busca la part que explica com has de reclamar.',
                perque: 'Si l’informe diu que la família és vulnerable, la companyia no la pot deixar sense aigua. A Catalunya, aquesta llei també serveix per a la llum i per al gas.',
                font: 'Llei 24/2015, contra l’emergència en l’habitatge i la pobresa energètica, article 6.',
            },
        ],
        final: {
            titol: 'Ja saps fer servir una factura de l’aigua',
            text: 'Si a casa teva teniu una factura de l’aigua, mira quants mesos cobreix, i fins a quin tram heu arribat.',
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
                text: 'Imagina’t que gastes el doble d’aigua. Posa-hi 44 m³, i mira si l’import de l’aigua també és el doble.',
                ajuda: 'Aquesta és la mateixa factura, passada a net. Aquí pots canviar els nombres, i veuràs com canvia el total.',
                mou: mouConsum,
                groc: ['consum'],
                fet: (m, inicial) => m.valor('consum') === 2 * inicial.valor('consum'),
                fins: 44,
                resultats: [{ id: 'aigua', nom: 'Només l’aigua' }],
                mira: 'dibuixTrams',
                perque: 'No pagues el doble, sinó més del triple: passes de pagar {abans} a pagar {aigua}. Els m³ que has gastat de més han caigut als trams més cars.',
            },
            {
                text: 'Gasteu la mateixa aigua que al principi, però ara a casa teva viviu cinc persones. Posa-hi 5 persones, i mira què passa amb el total.',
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
                perque: 'Ara els trams són més llargs, i el total baixa de {abans} a {total}. Però l’empresa no ho fa automàticament: ho has de demanar.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Quants m³ has de gastar perquè cada m³ et surti tan barat com sigui possible, de mitjana?',
                mou: mouConsum,
                fet: m => m.valor('consum') === 18,
                fins: 18,
                resultats: [{ id: 'preuMitja', nom: 'Cada m³, de mitjana' }],
                mira: 'corbaMitja',
                perque: 'Has de gastar {consum}. Si gastes menys, la part fixa es reparteix entre pocs m³. En canvi, si gastes més, els últims m³ són més cars. Si T(x) és el total, aquest és el gràfic de la funció:',
                formula: '{T(x)}/{x}',
            },
            {
                nivell: 2,
                text: 'T’arriba una factura de gairebé 150 €, i tu no has fet res de diferent. Per tant, deu haver-hi una fuita d’aigua. Quants m³ ha comptat el comptador?',
                mou: mouConsum,
                fet: m => Math.abs(m.valor('total') - 150) < 2,
                fins: 34,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'corbaTotal',
                perque: 'N’ha comptat {consum}: 12 m³ més que sempre, que són gairebé 200 litres cada dia. Una cisterna que perd aigua els pot gastar. A partir de 30 m³, la gràfica puja molt de pressa.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Imagina’t que tots els m³ valen igual, {preuUnic}. A partir de quants m³ pagaries menys que amb els trams?',
                mou: mouConsum,
                fet: primerCop('lecturaAra', -1, m => m.valor('ambPreuUnic') < m.valor('perTrams')),
                fins: 23,
                resultats: [
                    { id: 'perTrams', nom: 'Amb els trams' },
                    { id: 'ambPreuUnic', nom: 'Amb un sol preu' },
                ],
                mira: 'corbaPreuUnic',
                perque: 'Pagaries menys a partir de {consum}. Amb un sol preu, hi surt guanyant qui gasta molta aigua. En canvi, hi surt perdent qui gasta poca aigua. Per això la tarifa va per trams.',
            },
            {
                nivell: 3,
                text: 'A casa teva, el preu mitjà de cada m³ és de {preuMitja}. Baixa el consum a poc a poc. Amb quants m³ el preu mitjà ja és més del doble?',
                mou: mouConsum,
                fet: (m, inicial) =>
                    primerCop('lecturaAra', 1, x => x.valor('preuMitja') > 2 * inicial.valor('preuMitja'))(m),
                fins: 5,
                resultats: [{ id: 'preuMitja', nom: 'Cada m³, de mitjana' }],
                mira: 'corbaMitja',
                perque: 'Amb {consum}, el preu mitjà és de {preuMitja}, perquè gairebé tot el que pagues és la part fixa. Els trams ajuden la gent que gasta poca aigua. En canvi, les quotes fixes la perjudiquen.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total de la factura',
            text: 'El total depèn dels m³ que gastes, sobretot si arribes als trams més cars. També depèn de les persones que consten al contracte.',
        },
    };

    return { nom: 'La factura de l’aigua', grup: 'casa', nodes, investiga, practica, prova };
})();
