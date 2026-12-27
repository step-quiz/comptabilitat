/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/hipoteca.js
 * ROL: Dues ofertes d'hipoteca per comprar el mateix pis, amb els mateixos diners i
 *      els mateixos anys: una de tipus fix i una de variable, que comença molt barata.
 *      Quina surt més a compte depèn de l'euríbor, i això no ho sap ningú.
 *      Els bancs i les ofertes són inventats, amb tipus com els de desembre de 2026. Els
 *      valors de l'euríbor són els de debò (mitjana de cada novembre).
 *      A Batxillerat, la fórmula de la quota i el que hi ha a dins, mes a mes; a la
 *      universitat, els drets de la llei de les hipoteques i com es decideix sense saber el futur.
 * DEPENDÈNCIES: js/documents/documents.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.hipoteca = (() => {
    const BANCS = [
        { clau: 'Llevant', banc: 'Banc Llevant' },
        { clau: 'Tramuntana', banc: 'Banc Tramuntana' },
    ];
    const COLUMNES = BANCS.map(({ banc }) => banc);
    const deCadaBanc = id => BANCS.map(({ clau }) => id + clau);

    const quota = { nom: 'Quota de cada mes', unitat: '€', op: 'quota' };
    const euribor = { nom: 'Euríbor', unitat: '%', decimals: 3 };
    /** L'euríbor dels novembres d'abans; el d'ara és el node `euribor`. */
    const EURIBORS = {
        2019: [-0.272, 'Per sota de zero: qui tenia una hipoteca variable pagava molt pocs interessos.'],
        2020: [-0.481, 'Continuava per sota de zero, i encara baixava.'],
        2021: [-0.487, 'Gairebé el més baix que hi ha hagut mai. Molta gent es va acostumar a unes quotes petites.'],
        2022: [2.828, 'En un any va pujar més de 3 punts, i moltes quotes van pujar de cop.'],
        2023: [4.022, 'El més alt de tot el gràfic. Dos anys abans, gairebé ningú no s’ho esperava.'],
        2024: [2.506, 'Va tornar a baixar, i les quotes variables, també.'],
        2025: [2.217, 'Encara una mica més baix que l’any d’abans.'],
    };

    const nodes = {
        // ── El pis i els diners: són els mateixos als dos bancs ────────────
        valorPis: {
            nom: 'Valor del pis',
            unitat: '€',
            decimals: 0,
            valor: 200000,
            que: 'El que val el pis segons un expert, el taxador. Pot no ser el mateix que el preu que et demanen.',
        },
        pctFinancat: {
            nom: 'Tant per cent que et deixen',
            unitat: '%',
            decimals: 0,
            valor: 80,
            que: 'Per a un pis on has de viure, els bancs solen deixar, com a màxim, el 80 % del que val. La resta l’has de tenir estalviada.',
        },
        capital: {
            nom: 'Import del préstec',
            unitat: '€',
            decimals: 0,
            op: 'percentatge',
            de: ['pctFinancat', 'valorPis'],
            que: 'Els diners que et deixa el banc. Els hauràs de tornar tots i, a més, pagar-ne els interessos.',
        },
        entrada: {
            nom: 'Diners que hi poses tu',
            unitat: '€',
            decimals: 0,
            op: 'resta',
            de: ['valorPis', 'capital'],
        },
        mesos: {
            nom: 'Durada del préstec',
            unitat: 'mesos',
            valor: 300,
            que: 'Són 25 anys. Com més anys, més petita és la quota, però més interessos pagues.',
        },
        taxacio: {
            nom: 'Taxació del pis',
            unitat: '€',
            valor: 380,
            que: 'El que cobra l’expert que diu quant val el pis. La pagues tu, encara que al final no signis.',
        },
        assegurancaMes: {
            nom: 'Assegurança de la llar',
            unitat: '€/mes',
            valor: 22,
            que: 'Si el pis es cremés, pagaria els danys. L’has de tenir mentre duri la hipoteca.',
        },
        assegurances: {
            nom: 'Assegurança, tots els mesos',
            unitat: '€',
            op: 'producte',
            de: ['assegurancaMes', 'mesos'],
        },
        despeses: { nom: 'Taxació i assegurança', unitat: '€', op: 'suma', de: ['taxacio', 'assegurances'] },

        // ── La fixa ────────────────────────────────────────────────────────
        tinLlevant: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            valor: 3.2,
            que: 'El que et cobren cada any pels diners que encara deus. En una hipoteca fixa és sempre el mateix.',
        },
        quotaLlevant: {
            ...quota,
            de: ['capital', 'tinLlevant', 'mesos'],
            que: 'El que pagues cada mes. En una hipoteca fixa, l’última quota és igual que la primera.',
        },
        quotesLlevant: {
            nom: 'Suma de totes les quotes',
            unitat: '€',
            op: 'producte',
            de: ['quotaLlevant', 'mesos'],
        },
        // La primera quota, per dins: com que encara ho deus tot, és la que té més interessos
        interessosMes1: {
            nom: 'Interessos del primer mes',
            unitat: '€',
            op: 'interessosMes',
            de: ['capital', 'tinLlevant'],
        },

        // ── La variable: un primer any barat i, després, el que digui l'euríbor
        tinPrimer: {
            nom: 'TIN del primer any',
            unitat: '%',
            valor: 1.9,
            que: 'És el que surt gros a l’anunci, però només val els 12 primers mesos.',
        },
        euribor: {
            ...euribor,
            valor: 3.314,
            que: 'L’interès amb què els bancs europeus es deixen diners entre ells. Canvia cada dia, i no el decideix el teu banc.',
        },
        diferencial: {
            nom: 'Diferencial',
            unitat: '%',
            valor: 0.6,
            que: 'El que el banc afegeix a l’euríbor. Surt al contracte i no canvia mai.',
        },
        tinDespres: {
            nom: 'TIN a partir del segon any',
            unitat: '%',
            decimals: 3,
            op: 'suma',
            de: ['euribor', 'diferencial'],
            que: 'L’euríbor més el diferencial. Cada any es torna a calcular amb l’euríbor que hi hagi: aquest és el que tindries amb el d’ara.',
        },
        mesosPrimer: { nom: 'Mesos del primer any', unitat: 'mesos', valor: 12 },
        mesosDespres: { nom: 'Mesos que queden', unitat: 'mesos', op: 'resta', de: ['mesos', 'mesosPrimer'] },
        quotaPrimer: { ...quota, nom: 'Quota del primer any', de: ['capital', 'tinPrimer', 'mesos'] },
        deutePrimer: {
            nom: 'El que deus al cap d’un any',
            unitat: '€',
            op: 'queda',
            de: ['capital', 'tinPrimer', 'quotaPrimer', 'mesosPrimer'],
        },
        quotaDespres: {
            ...quota,
            nom: 'Quota a partir del segon any',
            de: ['deutePrimer', 'tinDespres', 'mesosDespres'],
        },
        pagatPrimer: { nom: 'Quotes del primer any', unitat: '€', op: 'producte', de: ['quotaPrimer', 'mesosPrimer'] },
        pagatDespres: {
            nom: 'Quotes dels altres anys',
            unitat: '€',
            op: 'producte',
            de: ['quotaDespres', 'mesosDespres'],
        },
        quotesTramuntana: {
            nom: 'Suma de totes les quotes',
            unitat: '€',
            op: 'suma',
            de: ['pagatPrimer', 'pagatDespres'],
        },
        euriborMax: { ...euribor, nom: 'Euríbor més alt dels últims 20 anys', valor: 5.393 },
        tinMax: {
            nom: 'TIN amb aquest euríbor',
            unitat: '%',
            decimals: 3,
            op: 'suma',
            de: ['euriborMax', 'diferencial'],
        },
        quotaMax: {
            ...quota,
            nom: 'Quota amb l’euríbor més alt',
            de: ['deutePrimer', 'tinMax', 'mesosDespres'],
        },
        ...perCada(Object.entries(EURIBORS), ([any, [valor, que]]) => ({
            [`euribor${any}`]: { ...euribor, nom: `Euríbor de novembre del ${any}`, valor, que },
        })),

        // ── El que diuen els dos formularis ────────────────────────────────
        ...perCada(
            [
                { clau: 'Llevant', trams: ['quotaLlevant', 'mesos'] },
                { clau: 'Tramuntana', trams: ['quotaPrimer', 'mesosPrimer', 'quotaDespres', 'mesosDespres'] },
            ],
            ({ clau, trams }) => ({
                [`interessos${clau}`]: {
                    nom: 'Interessos, en total',
                    unitat: '€',
                    op: 'resta',
                    de: [`quotes${clau}`, 'capital'],
                    que: 'El que pagues, en tots aquests anys, per haver tingut els diners d’entrada.',
                },
                [`total${clau}`]: {
                    nom: 'Import total a reemborsar',
                    unitat: '€',
                    op: 'suma',
                    de: [`quotes${clau}`, 'despeses'],
                    que: 'Tot el que hauràs pagat al final: les quotes, la taxació i l’assegurança.',
                },
                [`perEuro${clau}`]: {
                    nom: 'El que tornes per cada euro',
                    unitat: '€',
                    op: 'quocient',
                    de: [`total${clau}`, 'capital'],
                    que: 'Per cada euro que et deixen, els que hauràs pagat al final. Serveix per comparar hipoteques d’imports diferents.',
                },
                [`tae${clau}`]: {
                    nom: 'TAE, taxa anual equivalent',
                    unitat: '%',
                    op: 'taeAmbDespeses',
                    de: ['capital', 'taxacio', 'assegurancaMes', ...trams],
                    que: 'El preu del préstec en un any, amb els interessos, la taxació i l’assegurança. És el que serveix per comparar ofertes.',
                },
            })
        ),
        diferencia: {
            nom: 'Diferència entre els dos bancs',
            unitat: '€',
            op: 'resta',
            de: deCadaBanc('total').reverse(),
        },

        // ── La quota de la fixa, per dins, mes a mes ───────────────────────
        mes: { nom: 'Mesos que fa que pagues', unitat: 'mesos', valor: 1 },
        un: { nom: 'Un mes', unitat: 'mesos', valor: 1 },
        mesAbans: opera('Quotes que ja has pagat', 'mesos', 'resta', ['mes', 'un']),
        deuteMes: opera('El que deus abans de pagar-la', '€', 'queda', [
            'capital',
            'tinLlevant',
            'quotaLlevant',
            'mesAbans',
        ]),
        interessosMes: opera('Interessos de la quota', '€', 'interessosMes', ['deuteMes', 'tinLlevant']),
        capitalMes: opera('Diners que tornes', '€', 'resta', ['quotaLlevant', 'interessosMes']),

        // ── Avançar diners al cap d'un any ─────────────────────────────────
        deuteLlevant: opera('El que deus al cap d’un any', '€', 'queda', [
            'capital',
            'tinLlevant',
            'quotaLlevant',
            'mesosPrimer',
        ]),
        avanc: { nom: 'Diners que avances', unitat: '€', decimals: 0, valor: 0 },
        pctAvanc: { nom: 'Comissió per avançar diners', unitat: '%', decimals: 0, valor: 2 },
        comissioAvanc: opera('El que et cobren per avançar-los', '€', 'percentatge', ['pctAvanc', 'avanc'], {
            decimals: 0,
        }),
        deuteAvancat: opera('El que deus després d’avançar-los', '€', 'resta', ['deuteLlevant', 'avanc']),
        mesosAvancat: opera('Mesos que et queden', 'mesos', 'mesosFinsAcabar', [
            'deuteAvancat',
            'tinLlevant',
            'quotaLlevant',
        ]),
        mesosMenys: opera('Mesos que t’estalvies', 'mesos', 'resta', ['mesosDespres', 'mesosAvancat']),
    };

    // ── Les fórmules i les altres hipoteques possibles ─────────────────────
    const { QUOTA, DEUTE, LLETRES } = Credits;
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const sencer = x => Format.numero(x, {});
    /** La quota i el deute, amb els mateixos càlculs que els nodes, però sense arrodonir. */
    const { quota: laQuota, queda, capitalDe, mesosFinsAcabar, totalFinsAcabar } = Operacions;
    const quotaDe = (capital, tin, mesos) => laQuota.calcula(capital, tin, mesos);
    const ambEuribor = (m, euribor) => m.amb({ euribor }).valor('quotaDespres');
    const POTS_PAGAR = 600; // € cada mes
    const deixaria = m => capitalDe.calcula(POTS_PAGAR, m.valor('tinLlevant'), m.valor('mesos'));
    const MES_CADA_MES = 100; // € de més
    const mesosPagant = (m, quota) => mesosFinsAcabar.calcula(m.valor('capital'), m.valor('tinLlevant'), quota);
    const pujadaReal = m => {
        const [abans, ara] = [2021, 2023].map(any => ambEuribor(m, m.valor(`euribor${any}`)));
        return { abans, ara, pct: 100 * (ara / abans - 1) };
    };
    const VIDA = { quota: 31, rebaixa: 0.3 }; // €/mes de l'assegurança i punts que abaixa el TIN
    const baixaAmbVida = m =>
        m.valor('quotaLlevant') -
        Format.arrodoneix(quotaDe(m.valor('capital'), m.valor('tinLlevant') - VIDA.rebaixa, m.valor('mesos')), 2);
    const novembres = m =>
        Object.keys(EURIBORS)
            .map(any => `euribor${any}`)
            .filter(id => m.amb({ euribor: m.valor(id) }).valor('totalTramuntana') < m.valor('totalLlevant'));
    const PCT_IMPOST = 10; // % del preu del pis: el de les transmissions, a Catalunya
    const HERENCIA = 10000; // €
    /** El que estalvies en interessos si avances diners al cap d'un any: acabant abans o baixant la quota. */
    function avances(m, avanc) {
        const [tin, quota, falten] = ['tinLlevant', 'quotaLlevant', 'mesosDespres'].map(id => m.valor(id));
        const deute = m.valor('deuteLlevant');
        const mesos = -Math.log(1 - ((deute - avanc) * tin) / 1200 / quota) / Math.log(1 + tin / 1200);
        const total = quota * falten - avanc; // el que pagaries igualment, sense comptar els interessos
        return { acaba: total - quota * mesos, baixa: total - quotaDe(deute - avanc, tin, falten) * falten };
    }

    /** Les quotes de l'una i de l'altra, a la pissarra i de costat. */
    const apunts = {
        columnes: COLUMNES,
        files: [
            ['El primer any', 'quotaLlevant', 'quotaPrimer'],
            ['Amb l’euríbor d’ara', 'quotaLlevant', 'quotaDespres'],
            ['Amb el més alt', 'quotaLlevant', 'quotaMax'],
        ],
    };

    const investiga = {
        obre: {
            titol: 'Ofertes d’hipoteques per a comprar un pis',
            text: 'Vols comprar un pis i demanes informació a dos bancs diferents, per demanar un avanç de diners per poder-lo comprar. Et mostrarem, en pocs passos, què ofereix cada banc, perquè puguis decidir amb quina oferta et quedaries.',
            accio: 'Investiguem-les',
        },
        preguntes: [
            {
                text: 'A primera vista, quina hipoteca triaries?',
                vota: COLUMNES,
                mira: 'tot',
                perque: 'D’acord. Ara mirarem els dos papers de prop i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'El pis val 200.000 €. Quants diners et deixal Banc Llevant?',
                toca: ['capital'],
                mira: 'prestecLlevant',
                pista: 'No te’ls deixa tots: només una part del que val el pis.',
                perque: 'Et deixa {capital}, el {pctFinancat}. Els {entrada} que falten i els impostos de la compra els has de tenir estalviats.',
                blau: ['valorPis', 'pctFinancat'],
            },
            {
                text: 'Al cap de 25 anys, quant hauries pagat al Banc Llevant, amb tot inclòs?',
                toca: ['totalLlevant'],
                mira: 'prestecLlevant',
                pista: 'Ha de ser més que els diners que et deixen.',
                perque: 'Hauries pagat {totalLlevant}. Per cada euro que et deixen, en tornes {perEuroLlevant}: són els interessos de 25 anys.',
                blau: ['capital', 'perEuroLlevant'],
            },
            {
                text: 'El Banc Tramuntana anuncia un {tinPrimer}. Quin interès tindries a partir del segon any?',
                toca: ['tinDespres'],
                mira: 'interesTramuntana',
                pista: 'L’interès de l’anunci només és el del primer any. Busca el que ve després.',
                perque: 'El {tinDespres}: l’euríbor, que canvia cada any, més un {diferencial} que no canvia. L’euríbor és l’interès amb què els bancs es deixen diners entre ells.',
                groc: ['tinPrimer'],
                blau: ['euribor', 'diferencial'],
            },
            {
                text: 'Amb l’euríbor d’ara, quina quota pagaries a partir del segon any?',
                toca: ['quotaDespres'],
                mira: 'pagamentsTramuntana',
                pista: 'La del primer any és més petita.',
                perque: 'Passaries de {quotaPrimer} a {quotaDespres} cada mes. I cada any el banc la tornaria a calcular, amb l’euríbor d’aquell moment.',
                blau: ['quotaPrimer'],
            },
            {
                text: 'I si l’euríbor tornés al valor més alt dels últims 20 anys, quina quota pagaries?',
                toca: ['quotaMax'],
                mira: 'pagamentsTramuntana',
                pista: 'El formulari ho ha de dir. Busca «el més alt».',
                perque: 'Pagaries {quotaMax} cada mes. Va ser l’estiu del 2008. El banc t’ho ha de dir perquè pensis si podries pagar-ho.',
                blau: ['euriborMax'],
            },
            {
                text: 'I amb el Banc Llevant, quina quota pagaries si l’euríbor pugés tant?',
                tria: m => ['quotaLlevant', 'quotaMax', 'quotaDespres'].map(m.text),
                mira: 'pagamentsLlevant',
                pista: 'La seva hipoteca és fixa.',
                perque: 'És la mateixa de sempre: en una hipoteca fixa, l’euríbor no hi té res a veure, ni quan puja ni quan baixa.',
                groc: ['quotaLlevant'],
                apunts,
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Si l’euríbor puja un punt, quant puja la quota del Banc Tramuntana, a partir del segon any?',
                ajuda: 'Q és la quota; C, el que deus al cap d’un any; n, els 288 mesos que queden, i la i és l’interès d’un mes.',
                dada: QUOTA,
                escriu: m => ambEuribor(m, m.valor('euribor') + 1) - m.valor('quotaDespres'),
                unitat: '€',
                marge: 0.05,
                mira: 'full2',
                mostra: ['pagamentsTramuntana', 'quadreTramuntana'],
                pista: 'El que deus després de pagar el mes 12 és a la taula de reemborsament. La quota d’ara, al formulari.',
                perque: m =>
                    `Puja {resposta}: en un any, més de 1.000 €. El TIN passa d’un ${m.numero('tinDespres')} a un ${dec(m.valor('tinDespres') + 1, 3)} %.`,
                formula: m => [
                    `Q = {${sencer(m.valor('deutePrimer'))} · i}/{1 − (1 + i)^{−288}} = ${dec(ambEuribor(m, m.valor('euribor') + 1))}`,
                    `${dec(ambEuribor(m, m.valor('euribor') + 1))} − ${m.numero('quotaDespres')} = ${dec(ambEuribor(m, m.valor('euribor') + 1) - m.valor('quotaDespres'))}`,
                ],
                blau: ['quotaDespres', 'mes12Tramuntana'],
            },
            {
                nivell: 2,
                text: 'Quan hagis pagat 150 mesos, la meitat del temps, quin tant per cent dels diners deuràs encara al Banc Llevant?',
                ajuda: LLETRES,
                dada: DEUTE,
                escriu: m =>
                    (100 * queda.calcula(m.valor('capital'), m.valor('tinLlevant'), m.valor('quotaLlevant'), 150)) /
                    m.valor('capital'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'quadreLlevant',
                pista: 'Primer, la i: és el TIN dividit per 12. Quan tinguis el que deus, compara-ho amb el que et van deixar.',
                perque: 'Un {resposta}: més de la meitat. Al principi, més de la meitat de cada quota són interessos, i el deute baixa a poc a poc.',
                formula: m =>
                    `{D_{150}}/{C} = {${sencer(queda.calcula(m.valor('capital'), m.valor('tinLlevant'), m.valor('quotaLlevant'), 150))}}/{${m.numero('capital')}} = 0,599`,
                blau: ['mes120Llevant', 'mes240Llevant'],
            },
            {
                nivell: 2,
                text: `Pots pagar ${POTS_PAGAR} € cada mes, i no més. Quants diners et deixaria el Banc Llevant per tornar-los en 25 anys?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: deixaria,
                unitat: '€',
                decimals: 0,
                marge: 100,
                mira: 'full1',
                mostra: 'interesLlevant',
                pista: 'Aïlla la C. La i és el TIN dividit per 12, i la n són 300 mesos.',
                perque: m =>
                    `Uns {resposta}. Com que només et deixa el {pctFinancat} del que val el pis, el més car que podries comprar valdria uns ${sencer(100 * Math.round(deixaria(m) / m.valor('pctFinancat')))} €.`,
                formula: `C = ${POTS_PAGAR} · {1 − (1 + i)^{−300}}/{i}`,
                blau: ['tinLlevant'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El paper diu l’euríbor de vuit novembres. Amb quants d’ells, si no canviés mai, el Banc Tramuntana sortiria més barat que l’altre?',
                ajuda: 'Ho pots fer amb un full de càlcul: compara el que pagues en total.',
                escriu: m => novembres(m).length,
                unitat: 'novembres',
                mira: 'tot',
                mostra: 'euriborTramuntana',
                pista: 'Quin és l’euríbor amb què pagues el mateix, en total, als dos bancs?',
                perque: 'Amb {resposta}: els que són per sota del 2,70 %. Però una hipoteca dura 25 anys, i en vuit anys l’euríbor ha anat del −0,487 al 4,022 %. Ningú no sap com serà el pròxim.',
                blau: ['euribor2019', 'euribor2020', 'euribor2021', 'euribor2024', 'euribor2025'],
            },
            {
                nivell: 3,
                text: `El Banc Llevant et baixaria el TIN ${dec(VIDA.rebaixa)} punts si contractes la seva assegurança de vida. Quant hi perds, cada mes?`,
                ajuda: 'Calcula la quota amb el TIN nou. Ho pots fer amb un full de càlcul.',
                escriu: m => VIDA.quota - baixaAmbVida(m),
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'vidaOpcionalLlevant',
                pista: 'Quant baixaria la quota? I quant val l’assegurança cada mes? Busca-la al paper del banc.',
                perque: m =>
                    `{resposta}: la quota baixaria ${dec(baixaAmbVida(m))} €, però l’assegurança en val ${VIDA.quota}. El banc te la pot oferir, però no t’hi pot obligar: si en vols una, compara preus.`,
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 17.',
                blau: [],
            },
            {
                nivell: 3,
                text: 'Qui et ven el pis té pressa, i el banc et proposa signar la hipoteca demà. Pot ser?',
                tria: [
                    'No: has de tenir 14 dies per pensar-t’ho',
                    'Sí, si tu hi estàs d’acord',
                    'Sí, si el notari ho autoritza',
                ],
                mira: 'tot',
                mostra: 'dretsLlevant',
                pista: 'Al formulari hi ha un apartat amb els teus drets.',
                perque: 'A Catalunya en són 14; en altres llocs, 10. No hi pots renunciar, encara que vulguis. I abans de signar has d’anar al notari, que t’explica la hipoteca i et fa un test.',
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, articles 14 i 15.',
                blau: ['reflexioLlevant', 'notariLlevant'],
            },
        ],
        final: {
            titol: 'Depèn de l’euríbor',
            text: {
                'Banc Llevant':
                    'Amb la teva saps què pagaràs fins al final. L’altra només surt més barata si l’euríbor baixa, i això no ho sap ningú.',
                'Banc Tramuntana':
                    'L’{tinPrimer} només dura un any. Si després l’euríbor baixa, hi surts guanyant; si puja, hauries de poder pagar {quotaMax} cada mes.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                text: 'Mira com ha canviat l’euríbor. Quin any va ser més alt?',
                toca: ['euribor2023'],
                mira: 'euriborTramuntana',
                pista: 'Busca la barra que arriba més amunt.',
                perque: 'El 2023, amb un {euribor2023}. Dos anys abans era per sota de zero: {euribor2021}. Per això és tan difícil saber què farà.',
                blau: ['euribor2021'],
            },
            {
                falta: 'tinDespres',
                mira: 'interesTramuntana',
                pista: 'És l’euríbor més el que hi afegeix el banc.',
            },
            {
                falta: 'capital',
                mira: 'prestecLlevant',
                pista: m => `Calcula el ${m.text('pctFinancat')} del que val el pis.`,
            },
            {
                text: 'L’euríbor baixa a l’1 %. Què li passa a la quota del Banc Llevant?',
                tria: ['No canvia', 'Baixa, com la de l’altre banc', 'Baixa, però només durant un any'],
                mira: 'interesLlevant',
                pista: 'De què depèn el TIN d’aquesta hipoteca?',
                perque: 'Si l’euríbor puja, no hi perds; si baixa, no hi guanyes.',
                groc: ['tinLlevant'],
            },
            {
                text: 'De la primera quota del Banc Llevant, quants euros són interessos?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['mes1Llevant'],
                mira: 'quadreLlevant',
                pista: 'La primera quota és la del mes 1.',
                perque: 'Són {interessosMes1}, més de la meitat de la quota. Al principi deus molts diners i, per això, pagues molts interessos.',
            },
            {
                text: 'Vols tornar una part dels diners abans d’hora. Els primers anys, quin tant per cent et cobrarial Banc Llevant?',
                toca: ['anticipatLlevant'],
                mira: 'full1',
                pista: 'Al formulari, tornar els diners es diu «reemborsar».',
                perque: 'Un 2 % dels diners que tornis abans d’hora. És el màxim que deixa la llei en una hipoteca fixa. En una de variable és molt menys.',
            },
            {
                text: 'El banc et diu que l’assegurança de la llar l’has de contractar amb ells. És veritat?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['llarTramuntana'],
                mira: 'obligacionsTramuntana',
                pista: 'Mira què hi diu del costat de «Assegurança de la llar».',
                perque: 'Pots triar l’empresa que vulguis, si l’assegurança cobreix el mateix. Compara’n els preus: l’hauràs de pagar durant 25 anys.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'L’euríbor va passar del {euribor2021} el 2021 al {euribor2023} el 2023. Amb la hipoteca del Banc Tramuntana, quin tant per cent hauria pujat la quota?',
                ajuda: m =>
                    `Q és la quota; C, els ${sencer(m.valor('deutePrimer'))} € que encara deus; n, els 288 mesos que queden, i la i és l’interès d’un mes.`,
                dada: QUOTA,
                escriu: m => pujadaReal(m).pct,
                unitat: '%',
                decimals: 1,
                marge: 0.2,
                mira: 'full2',
                mostra: 'euriborTramuntana',
                pista: 'Calcula les dues quotes i compara-les. Recorda que el TIN és l’euríbor més el diferencial.',
                perque: m =>
                    `Un {resposta}: de ${dec(pujadaReal(m).abans)} € a ${dec(pujadaReal(m).ara)} € cada mes. A moltes famílies els va passar de debò, i en només dos anys.`,
                formula: m =>
                    `{${dec(pujadaReal(m).ara)}}/{${dec(pujadaReal(m).abans)}} − 1 = ${dec(pujadaReal(m).pct / 100, 3)}`,
                blau: ['euribor2021', 'euribor2023'],
            },
            {
                nivell: 2,
                text: 'Com més anys, més petita és la quota. Al Banc Llevant, de quants euros no baixaria mai, per molts anys que et donessin?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => (m.valor('capital') * m.valor('tinLlevant')) / 1200,
                unitat: '€',
                mira: 'full1',
                mostra: 'quadreLlevant',
                pista: 'Quan la n es fa molt gran, a quin nombre s’acosta el denominador?',
                perque: m =>
                    `De {resposta}, que són els interessos del primer mes. Si paguessis menys, el deute creixeria. Amb 40 anys, la quota encara seria de ${dec(quotaDe(m.valor('capital'), m.valor('tinLlevant'), 480))} €.`,
                formula: 'lim_{n → ∞} {C · i}/{1 − (1 + i)^{−n}} = C · i',
                blau: ['mes1Llevant'],
            },
            {
                nivell: 2,
                text: `Si cada mes hi poses ${MES_CADA_MES} € més que la quota, en quants mesos acabes de pagar al Banc Llevant?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => mesosPagant(m, m.valor('quotaLlevant') + MES_CADA_MES),
                unitat: 'mesos',
                mira: 'full1',
                mostra: 'pagamentsLlevant',
                pista: 'Aïlla la n, amb la quota nova. La i és el TIN dividit per 12.',
                perque: m => {
                    const quota = m.valor('quotaLlevant') + MES_CADA_MES;
                    const total = totalFinsAcabar.calcula(m.valor('capital'), m.valor('tinLlevant'), quota);
                    return `En {resposta}: quatre anys abans. I t’estalvies uns ${sencer(100 * Math.round((m.valor('quotesLlevant') - total) / 100))} € d’interessos, perquè deus menys diners durant menys temps.`;
                },
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 250,9',
                blau: ['quotaLlevant'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `Al cap d’un any, avances ${sencer(HERENCIA)} € al Banc Llevant. Què t’estalvia més interessos?`,
                tria: [
                    'Pagar la mateixa quota i acabar abans',
                    'Acabar igual i baixar la quota',
                    'Les dues coses, el mateix',
                ],
                mira: 'tot',
                mostra: 'reemborsamentLlevant',
                pista: 'De quina manera deus diners durant menys temps?',
                perque: m => {
                    const { acaba, baixa } = avances(m, HERENCIA);
                    return `Si acabes abans, t’estalvies uns ${sencer(100 * Math.round(acaba / 100))} € d’interessos; si baixes la quota, uns ${sencer(100 * Math.round(baixa / 100))}. En tots dos casos, el banc et cobra un 2 %: ${sencer(0.02 * HERENCIA)} €.`;
                },
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 23.',
                blau: ['anticipatLlevant'],
            },
            {
                nivell: 3,
                text: `Per comprar el pis, també has de pagar l’impost de la compra, un ${PCT_IMPOST} % del que val, i la taxació. Quants diners has de tenir estalviats?`,
                escriu: m => m.valor('entrada') + (PCT_IMPOST * m.valor('valorPis')) / 100 + m.valor('taxacio'),
                unitat: '€',
                decimals: 0,
                mira: 'tot',
                mostra: 'prestecLlevant',
                pista: 'El banc no et deixa tot el que val el pis. Quina part hi has de posar tu?',
                perque: m =>
                    `{resposta}: ${m.numero('entrada')} que no et deixen, ${sencer((PCT_IMPOST * m.valor('valorPis')) / 100)} d’impost i ${sencer(m.valor('taxacio'))} de la taxació. Encara hi falten la notaria i el registre de la compra. Amb 35 anys o menys i pocs ingressos, l’impost és d’un 5 %.`,
                font: 'Decret legislatiu 1/2024, el llibre sisè del Codi tributari de Catalunya.',
                blau: ['valorPis', 'capital'],
            },
            {
                nivell: 3,
                text: 'El Banc Tramuntana diu que la seva TAE és d’un {taeTramuntana}. És el que pagaràs de debò?',
                tria: [
                    'No se sap: suposa que l’euríbor no canviarà mai',
                    'Sí: la TAE ja ho té tot en compte',
                    'No, pagaràs menys: el primer any és més barat',
                ],
                mira: 'tot',
                mostra: 'asteriscTramuntana',
                pista: 'L’asterisc de l’anunci diu com l’han calculada.',
                perque: 'Per això en diuen «TAE variable». El primer any ja hi és comptat. Per comparar-la amb la fixa, no miris només la TAE: prova uns quants euríbors diferents.',
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 8.',
                blau: ['taeTramuntana'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Quan vegis l’anunci d’una hipoteca, mira si l’interès és fix o variable i quants mesos dura el que hi diu en gros.',
        },
    };

    // ── «I si…?»: es mou un nombre i les dues hipoteques es tornen a calcular
    /** Una fila amb el mateix concepte a cada banc. */
    const fila = (nom, id, opcions) => ({ nom, nombres: deCadaBanc(id), ...opcions });
    const totals = BANCS.map(({ clau, banc }) => ({ id: 'total' + clau, nom: banc }));
    /** Els valors de l'euríbor tenen tres decimals: el mando hi suma o hi resta dècimes. */
    const mouEuribor = {
        nom: 'Euríbor',
        unitat: '%',
        decimals: 3,
        min: -0.486,
        max: 5.914,
        pas: 0.1,
        inici: m => m.valor('euribor'),
        canvia: x => ({ euribor: x }),
    };
    const ENTREN = 2400; // € nets cada mes, a casa
    const MAXIM_QUOTA = 0.35 * ENTREN;
    const prova = {
        nom: 'I si puja l’euríbor?',
        capcalera: {
            logo: 'banc',
            emissor: 'Dos bancs, dues hipoteques',
            titol: 'Les hipoteques, passades a net',
            detall: 'Préstec per comprar un pis',
        },
        full: [
            {
                tipus: 'taula',
                id: 'quotes',
                titol: 'La quota de cada mes',
                columnes: COLUMNES,
                files: [
                    { nom: 'El primer any', nombres: ['quotaLlevant', 'quotaPrimer'] },
                    { nom: 'Després', nombres: ['quotaLlevant', 'quotaDespres'] },
                ],
            },
            {
                tipus: 'parts',
                id: 'dibuixParts',
                titol: 'On van els teus diners',
                columnes: COLUMNES,
                barres: BANCS.map(({ clau, banc }) => ({
                    nom: banc,
                    parts: ['capital', 'interessos' + clau, 'despeses'],
                })),
                files: [
                    { nom: 'Et deixen', nombres: ['capital', 'capital'] },
                    fila('Interessos', 'interessos'),
                    { nom: 'Taxació i assegurança', nombres: ['despeses', 'despeses'] },
                    fila('Total', 'total', { destaca: true }),
                ],
            },
            {
                tipus: 'taula',
                titol: 'L’interès',
                columnes: COLUMNES,
                files: [
                    { nom: 'Euríbor', nombres: [null, 'euribor'] },
                    { nom: 'TIN, el primer any', nombres: ['tinLlevant', 'tinPrimer'] },
                    { nom: 'TIN, després', nombres: ['tinLlevant', 'tinDespres'] },
                    fila('TAE', 'tae'),
                    { nom: 'Durada', nombres: ['mesos', 'mesos'] },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaQuota',
                titol: 'La quota del Banc Llevant, per dins',
                x: { id: 'mes', des: 1, fins: 300, pas: 13, marques: [1, 60, 120, 180, 240, 300] },
                eix: 200,
                corbes: [
                    { id: 'capitalMes', nom: 'Diners que tornes', on: 200 },
                    { id: 'interessosMes', nom: 'Interessos', on: 110 },
                ],
                files: [
                    { nom: 'Mesos que fa que pagues', nombres: ['mes'] },
                    { nom: 'Diners que tornes', nombres: ['capitalMes'], corba: 1 },
                    { nom: 'Interessos', nombres: ['interessosMes'], corba: 2 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaAnys',
                titol: 'La quota del Banc Llevant, segons els mesos',
                x: { id: 'mesos', des: 120, fins: 600, pas: 12, marques: [120, 240, 360, 480, 600] },
                eix: 400,
                corbes: [
                    { id: 'interessosMes1', nom: 'Interessos', on: 130 },
                    { id: 'quotaLlevant', nom: 'Quota', on: 230 },
                ],
                files: [
                    { nom: 'Durada', nombres: ['mesos'] },
                    { nom: 'Quota', nombres: ['quotaLlevant'], corba: 2 },
                    { nom: 'Interessos del mes 1', nombres: ['interessosMes1'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaEuribor',
                titol: 'La quota de cada mes, segons l’euríbor',
                x: { id: 'euribor', des: -0.486, fins: 5.914, pas: 0.4, marques: [0, 1, 2, 3, 4, 5] },
                eix: 200,
                corbes: [
                    { id: 'quotaDespres', nom: 'Banc Tramuntana', on: 5.514 },
                    { id: 'quotaLlevant', nom: 'Banc Llevant', on: 5.8 },
                ],
                files: [
                    { nom: 'Euríbor', nombres: ['euribor'] },
                    { nom: 'Banc Tramuntana', nombres: ['quotaDespres'], corba: 1 },
                    { nom: 'Banc Llevant', nombres: ['quotaLlevant'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaAvanc',
                titol: 'El que t’estalvies si avances diners',
                x: { id: 'avanc', fins: 50000, pas: 1000, marques: [0, 10000, 20000, 30000, 40000, 50000] },
                eix: 20,
                corbes: [{ id: 'mesosMenys', nom: 'Mesos', on: 42000 }],
                files: [
                    { nom: 'Diners que avances', nombres: ['avanc'] },
                    { nom: 'Comissió', nombres: ['comissioAvanc'] },
                    { nom: 'Mesos que t’estalvies', nombres: ['mesosMenys'], corba: 1 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Puja l’euríbor fins que la quota del Banc Tramuntana passi de 1.000 €.',
                ajuda: 'Són les mateixes hipoteques, passades a net: aquí els nombres es poden canviar.',
                mou: mouEuribor,
                fet: m => m.valor('quotaDespres') > 1000,
                fins: 5.314,
                resultats: [{ id: 'quotaDespres', nom: 'Quota' }],
                mira: 'quotes',
                perque: 'Amb un {euribor}, com l’estiu del 2008, pagaries {quotaDespres} cada mes. La quota del Banc Llevant no s’ha mogut.',
            },
            {
                text: 'Ara baixa’l fins que, en total, el Banc Tramuntana surti més barat.',
                mou: mouEuribor,
                fet: m => m.valor('totalTramuntana') < m.valor('totalLlevant'),
                fins: 2.614,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Amb un {euribor} cada any, ja sortiria més barat. El 2025 encara va ser més baix; el 2023, molt més alt.',
            },
            {
                text: 'Torna els diners al Banc Llevant en 20 anys. Quants interessos pagues ara?',
                mou: {
                    nom: 'Durada',
                    unitat: 'anys',
                    min: 10,
                    max: 30,
                    pas: 1,
                    inici: m => m.valor('mesos') / 12,
                    canvia: anys => ({ mesos: 12 * anys }),
                },
                fet: m => m.valor('mesos') === 240,
                fins: 20,
                resultats: [{ id: 'interessosLlevant', nom: 'Interessos' }],
                mira: 'dibuixParts',
                perque: 'En pagues {interessosLlevant} en comptes de {abans}. A canvi, la quota puja a {quotaLlevant}.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Cada quota del Banc Llevant porta interessos i diners que tornes. Quin és el primer mes que tornes més diners que no pas interessos pagues?',
                mou: {
                    nom: 'Mesos que fa que pagues',
                    unitat: 'mesos',
                    min: 1,
                    max: 90,
                    pas: 1,
                    inici: m => m.valor('mes'),
                    canvia: mes => ({ mes }),
                    punt: true,
                },
                fet: primerCop('mes', -1, m => m.valor('capitalMes') > m.valor('interessosMes')),
                fins: 41,
                resultats: [
                    { id: 'interessosMes', nom: 'Interessos' },
                    { id: 'capitalMes', nom: 'Diners que tornes' },
                ],
                mira: 'corbaQuota',
                perque: m =>
                    `El ${m.valor('mes')}, quan ja fa més de tres anys que pagues. Cada mes deus una mica menys: pagues menys interessos i tornes més diners.`,
            },
            {
                nivell: 2,
                text: `Necessites que la quota del Banc Llevant no passi de ${POTS_PAGAR} €. Quants anys hi hauries d’estar, com a mínim?`,
                mou: {
                    nom: 'Durada',
                    unitat: 'anys',
                    min: 10,
                    max: 50,
                    pas: 1,
                    inici: m => m.valor('mesos') / 12,
                    canvia: anys => ({ mesos: 12 * anys }),
                },
                fet: primerCop('mesos', -12, m => m.valor('quotaLlevant') <= POTS_PAGAR),
                fins: 39,
                resultats: [
                    { id: 'quotaLlevant', nom: 'Quota' },
                    { id: 'interessosLlevant', nom: 'Interessos, en total' },
                ],
                mira: 'corbaAnys',
                perque: m =>
                    `${m.valor('mesos') / 12} anys, i els bancs no en solen donar tants. La corba baixa cada vegada més a poc a poc i no arriba mai als {interessosMes1}: és una asímptota.`,
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `A casa entren ${sencer(ENTREN)} € nets cada mes, i molts bancs no volen que la quota passi del 35 %. Fins a quin euríbor podríeu pagar la del Banc Tramuntana?`,
                mou: mouEuribor,
                fet: primerCop('euribor', 0.1, m => m.valor('quotaDespres') <= MAXIM_QUOTA),
                fins: 3.414,
                resultats: [{ id: 'quotaDespres', nom: 'Quota' }],
                mira: 'corbaEuribor',
                perque: `El 35 % són ${sencer(MAXIM_QUOTA)} €, i hi arribeu amb un {euribor}: només una dècima més que ara. No teniu marge. El novembre del 2023, l’euríbor era del {euribor2023}.`,
            },
            {
                nivell: 3,
                text: 'Al cap d’un any, quants diners hauries d’avançar al Banc Llevant per acabar cinc anys abans, amb la mateixa quota?',
                mou: {
                    nom: 'Diners que avances',
                    unitat: '€',
                    decimals: 0,
                    min: 0,
                    max: 50000,
                    pas: 1000,
                    inici: m => m.valor('avanc'),
                    canvia: avanc => ({ avanc }),
                },
                fet: primerCop('avanc', -1000, m => m.valor('mesosMenys') >= 60),
                fins: 24000,
                resultats: [{ id: 'mesosMenys', nom: 'T’estalvies' }],
                mira: 'corbaAvanc',
                perque: 'Uns {avanc}, i {comissioAvanc} de comissió. És molt menys que les 60 quotes que ja no pagues, perquè cada euro que tornes aviat t’estalvia els interessos de tots els anys que falten.',
            },
        ],
        final: {
            titol: 'Ja saps què mou una hipoteca',
            text: 'Els diners que et deixen, els anys i l’interès. Si és variable, prova sempre què pagaries amb un euríbor més alt.',
        },
    };

    return { nom: 'Dues hipoteques', grup: 'banc', nodes, investiga, practica, prova };
})();
