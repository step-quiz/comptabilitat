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
        2019: [
            -0.272,
            'L’euríbor era més baix que zero. La gent que tenia una hipoteca variable pagava molt pocs interessos.',
        ],
        2020: [-0.481, 'L’euríbor continuava més baix que zero, i encara va baixar una mica més.'],
        2021: [
            -0.487,
            'Va ser gairebé el valor més baix que hi ha hagut mai. Molta gent es va acostumar a pagar unes quotes petites.',
        ],
        2022: [2.828, 'En només un any, l’euríbor va pujar més de 3 punts, i moltes quotes van pujar de cop.'],
        2023: [4.022, 'És el valor més alt de tot el gràfic. Dos anys abans, gairebé ningú no s’ho esperava.'],
        2024: [2.506, 'L’euríbor va tornar a baixar, i les quotes variables també van baixar.'],
        2025: [2.217, 'L’euríbor encara era una mica més baix que l’any anterior.'],
    };

    const nodes = {
        // ── El pis i els diners: són els mateixos als dos bancs ────────────
        valorPis: {
            nom: 'Valor del pis',
            unitat: '€',
            decimals: 0,
            valor: 200000,
            que: 'És el que val el pis, segons un expert que es diu «taxador». No té per què ser el mateix preu que et demanen.',
        },
        pctFinancat: {
            nom: 'Tant per cent que et deixen',
            unitat: '%',
            decimals: 0,
            valor: 80,
            que: 'Si compres un pis per viure-hi, els bancs et solen deixar, com a màxim, el 80 % del que val. Els altres diners els has de tenir estalviats.',
        },
        capital: {
            nom: 'Import del préstec',
            unitat: '€',
            decimals: 0,
            op: 'percentatge',
            de: ['pctFinancat', 'valorPis'],
            que: 'Són els diners que et deixa el banc. Els hauràs de tornar tots i, a més, hauràs de pagar els interessos.',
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
            que: 'Són 25 anys. Com més anys dura el préstec, més petita és la quota, però pagues més interessos.',
        },
        taxacio: {
            nom: 'Taxació del pis',
            unitat: '€',
            valor: 380,
            que: 'És el que cobra l’expert que diu quant val el pis. La taxació la pagues tu, encara que al final no signis la hipoteca.',
        },
        assegurancaMes: {
            nom: 'Assegurança de la llar',
            unitat: '€/mes',
            valor: 22,
            que: 'Si el pis es cremés, l’assegurança pagaria els danys. Has de tenir aquesta assegurança mentre duri la hipoteca.',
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
            que: 'És l’interès que et cobren cada any pels diners que encara deus. En una hipoteca fixa, aquest interès no canvia mai.',
        },
        quotaLlevant: {
            ...quota,
            de: ['capital', 'tinLlevant', 'mesos'],
            que: 'És el que pagues cada mes. En una hipoteca fixa, l’última quota és igual que la primera quota.',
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
            que: 'És l’interès que surt a l’anunci amb xifres grosses, però només val durant els 12 primers mesos.',
        },
        euribor: {
            ...euribor,
            valor: 3.314,
            que: 'És l’interès que paguen els bancs europeus quan es deixen diners entre ells. Canvia cada dia, i no el decideix el teu banc.',
        },
        diferencial: {
            nom: 'Diferencial',
            unitat: '%',
            valor: 0.6,
            que: 'És l’interès que el teu banc afegeix a l’euríbor. Surt al contracte, i no canvia mai.',
        },
        tinDespres: {
            nom: 'TIN a partir del segon any',
            unitat: '%',
            decimals: 3,
            op: 'suma',
            de: ['euribor', 'diferencial'],
            que: 'És la suma de l’euríbor i el diferencial. És l’interès que pagaries amb l’euríbor d’ara, però cada any el banc el torna a calcular amb l’euríbor d’aquell moment.',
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
                    que: 'És el que pagues de més, durant tots aquests anys, a canvi de tenir els diners des del primer dia.',
                },
                [`total${clau}`]: {
                    nom: 'Import total a reemborsar',
                    unitat: '€',
                    op: 'suma',
                    de: [`quotes${clau}`, 'despeses'],
                    que: 'És tot el que hauràs pagat al final: les quotes, la taxació i l’assegurança.',
                },
                [`perEuro${clau}`]: {
                    nom: 'El que tornes per cada euro',
                    unitat: '€',
                    op: 'quocient',
                    de: [`total${clau}`, 'capital'],
                    que: 'És el que hauràs pagat al final per cada euro que et deixa el banc. Et serveix per comparar hipoteques d’imports diferents.',
                },
                [`tae${clau}`]: {
                    nom: 'TAE, taxa anual equivalent',
                    unitat: '%',
                    op: 'taeAmbDespeses',
                    de: ['capital', 'taxacio', 'assegurancaMes', ...trams],
                    que: 'És el preu del préstec en un any, comptant els interessos, la taxació i l’assegurança. Et serveix per comparar ofertes.',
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
                perque: 'Al final sabràs de què depèn aquesta decisió. Abans, però, et mostrarem què has de mirar a cada oferta.',
            },
            {
                text: 'El pis que vols comprar val 200.000 €. Quants diners et deixa el Banc Llevant?',
                toca: ['capital'],
                mira: 'prestecLlevant',
                pista: 'El banc no et deixa tots els diners, sinó només una part del que val el pis. Busca un import més petit que 200.000 €.',
                perque: 'Et deixa {capital}, que són el {pctFinancat} del que val el pis. Els altres {entrada} els has de tenir estalviats, i també els diners per pagar els impostos de la compra.',
                blau: ['valorPis', 'pctFinancat'],
            },
            {
                text: 'Al cap de 25 anys, quants diners hauries pagat al Banc Llevant, en total?',
                toca: ['totalLlevant'],
                mira: 'prestecLlevant',
                pista: 'Has de tornar els diners que et deixa el banc, i també has de pagar els interessos. Per tant, busca un import més gran que els diners que et deixen.',
                perque: 'Hauries pagat {totalLlevant}. Per cada euro que et deixa el banc, has de pagar {perEuroLlevant}, sobretot perquè pagues interessos durant 25 anys.',
                blau: ['capital', 'perEuroLlevant'],
            },
            {
                text: 'El Banc Tramuntana anuncia un interès del {tinPrimer}, però només és l’interès del primer any. Quin interès pagaries a partir del segon any?',
                toca: ['tinDespres'],
                mira: 'interesTramuntana',
                pista: 'L’anunci només parla del primer any. Busca al paper l’interès dels altres anys.',
                perque: 'Pagaries un {tinDespres}. Surt de sumar l’euríbor, que canvia sempre, i un {diferencial}, que no canvia mai. L’euríbor és l’interès que paguen els bancs quan es deixen diners entre ells.',
                groc: ['tinPrimer'],
                blau: ['euribor', 'diferencial'],
            },
            {
                text: 'Si l’euríbor fos el mateix que ara, quina quota pagaries a partir del segon any?',
                toca: ['quotaDespres'],
                mira: 'pagamentsTramuntana',
                pista: 'El primer any pagues menys, perquè l’interès és més baix. Busca la quota que ve després.',
                perque: 'Passaries de pagar {quotaPrimer} a pagar {quotaDespres} cada mes. A més, cada any el banc tornaria a calcular la quota, amb l’euríbor d’aquell moment.',
                blau: ['quotaPrimer'],
            },
            {
                text: 'Imagina’t que l’euríbor torna al valor més alt dels últims 20 anys. Quina quota hauries de pagar?',
                toca: ['quotaMax'],
                mira: 'pagamentsTramuntana',
                pista: 'El banc està obligat a dir-t’ho al formulari. Busca la línia que parla de l’euríbor més alt.',
                perque: 'Hauries de pagar {quotaMax} cada mes. L’euríbor va ser tan alt l’estiu del 2008. El banc t’ho ha de dir, perquè pensis si podries pagar aquesta quota.',
                blau: ['euriborMax'],
            },
            {
                text: 'I si l’euríbor pugés tant, quina quota hauries de pagar al Banc Llevant?',
                tria: m => ['quotaLlevant', 'quotaMax', 'quotaDespres'].map(m.text),
                mira: 'pagamentsLlevant',
                pista: 'Hi ha hipoteques fixes i hipoteques variables. La hipoteca del Banc Llevant és fixa.',
                perque: 'Pagaries la mateixa quota de sempre. En una hipoteca fixa, la quota no canvia mai: tant si l’euríbor puja com si baixa, pagues el mateix.',
                groc: ['quotaLlevant'],
                apunts,
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Imagina’t que l’euríbor puja un punt. Quants euros puja la quota del Banc Tramuntana, a partir del segon any?',
                ajuda: 'Q és la quota; C són els diners que deus al cap d’un any; n són els 288 mesos que queden, i la i és l’interès d’un mes.',
                dada: QUOTA,
                escriu: m => ambEuribor(m, m.valor('euribor') + 1) - m.valor('quotaDespres'),
                unitat: '€',
                marge: 0.05,
                mira: 'full2',
                mostra: ['pagamentsTramuntana', 'quadreTramuntana'],
                pista: 'Busca a la taula de reemborsament quants diners deus després del mes 12. Després, calcula la quota nova amb la fórmula, i resta-hi la quota d’ara, que és al formulari.',
                perque: m =>
                    `La quota puja {resposta} cada mes, que són més de 1.000 € en un any. El TIN passa d’un ${m.numero('tinDespres')} % a un ${dec(m.valor('tinDespres') + 1, 3)} %.`,
                formula: m => [
                    `Q = {${sencer(m.valor('deutePrimer'))} · i}/{1 − (1 + i)^{−288}} = ${dec(ambEuribor(m, m.valor('euribor') + 1))}`,
                    `${dec(ambEuribor(m, m.valor('euribor') + 1))} − ${m.numero('quotaDespres')} = ${dec(ambEuribor(m, m.valor('euribor') + 1) - m.valor('quotaDespres'))}`,
                ],
                blau: ['quotaDespres', 'mes12Tramuntana'],
            },
            {
                nivell: 2,
                text: 'Al cap de 150 mesos, ja haurà passat la meitat del temps. Quin tant per cent dels diners encara deuràs al Banc Llevant?',
                ajuda: LLETRES,
                dada: DEUTE,
                escriu: m =>
                    (100 * queda.calcula(m.valor('capital'), m.valor('tinLlevant'), m.valor('quotaLlevant'), 150)) /
                    m.valor('capital'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'quadreLlevant',
                pista: 'En primer lloc, calcula la i, que és el TIN dividit entre 12. Després, calcula els diners que encara deus, i divideix-los entre els diners que et van deixar.',
                perque: 'Encara deuràs un {resposta}, més de la meitat. Al principi, més de la meitat de cada quota són interessos. Per això el deute baixa a poc a poc.',
                formula: m =>
                    `{D_{150}}/{C} = {${sencer(queda.calcula(m.valor('capital'), m.valor('tinLlevant'), m.valor('quotaLlevant'), 150))}}/{${m.numero('capital')}} = 0,599`,
                blau: ['mes120Llevant', 'mes240Llevant'],
            },
            {
                nivell: 2,
                text: `Cada mes pots pagar ${POTS_PAGAR} €, i no més. Quants diners et deixaria el Banc Llevant, si els tornes en 25 anys?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: deixaria,
                unitat: '€',
                decimals: 0,
                marge: 100,
                mira: 'full1',
                mostra: 'interesLlevant',
                pista: 'En aquest cas ja saps la quota, i has d’aïllar la C. La i és el TIN dividit entre 12, i la n són 300 mesos.',
                perque: m =>
                    `Et deixaria uns {resposta}. Com que el banc només et deixa el {pctFinancat} del que val el pis, podries comprar un pis d’uns ${sencer(100 * Math.round(deixaria(m) / m.valor('pctFinancat')))} €, com a màxim.`,
                formula: `C = ${POTS_PAGAR} · {1 − (1 + i)^{−300}}/{i}`,
                blau: ['tinLlevant'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Al paper hi ha l’euríbor de vuit novembres. Imagina’t que l’euríbor no canvia mai més. Amb quants d’aquests vuit valors et sortiria més barat el Banc Tramuntana?',
                ajuda: 'Compara el que pagues en total a cada banc. Pots fer servir un full de càlcul.',
                escriu: m => novembres(m).length,
                unitat: 'novembres',
                mira: 'tot',
                mostra: 'euriborTramuntana',
                pista: 'Busca amb quin euríbor pagues el mateix, en total, als dos bancs. Després, compta quants novembres tenen un euríbor més baix.',
                perque: 'Et sortiria més barat amb {resposta}, els que són més baixos que un 2,70 %. Però una hipoteca dura 25 anys, i en vuit anys l’euríbor ha passat d’un −0,487 % a un 4,022 %. Ningú no sap què farà.',
                blau: ['euribor2019', 'euribor2020', 'euribor2021', 'euribor2024', 'euribor2025'],
            },
            {
                nivell: 3,
                text: `Si contractes l’assegurança de vida del Banc Llevant, et baixen el TIN ${dec(VIDA.rebaixa)} punts. Però l’assegurança també s’ha de pagar. Quants euros hi perds cada mes?`,
                ajuda: 'Has de calcular la quota amb el TIN nou. Pots fer servir un full de càlcul.',
                escriu: m => VIDA.quota - baixaAmbVida(m),
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'vidaOpcionalLlevant',
                pista: 'Busca al paper del banc quant val l’assegurança cada mes. Després, calcula quants euros baixaria la quota, i resta els dos nombres.',
                perque: m =>
                    `Hi perds {resposta}: la quota baixaria ${dec(baixaAmbVida(m))} €, però l’assegurança et costaria ${VIDA.quota} €. El banc et pot oferir l’assegurança, però no t’hi pot obligar. Si en vols una, compara preus.`,
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 17.',
                blau: [],
            },
            {
                nivell: 3,
                text: 'La persona que et ven el pis té pressa, i el banc et proposa signar la hipoteca demà. Ho pots fer?',
                tria: [
                    'No: has de tenir 14 dies per pensar-t’ho',
                    'Sí, si tu hi estàs d’acord',
                    'Sí, si el notari ho autoritza',
                ],
                mira: 'tot',
                mostra: 'dretsLlevant',
                pista: 'Busca al formulari la part que parla dels teus drets.',
                perque: 'A Catalunya són 14 dies, i en altres llocs són 10. No hi pots renunciar, encara que vulguis. A més, abans de signar has d’anar al notari, que t’explica la hipoteca i et fa un test.',
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, articles 14 i 15.',
                blau: ['reflexioLlevant', 'notariLlevant'],
            },
        ],
        final: {
            titol: 'La millor hipoteca depèn de l’euríbor',
            text: {
                'Banc Llevant':
                    'Has triat el Banc Llevant, i amb aquesta hipoteca saps què pagaràs fins a l’últim dia. L’altra hipoteca només et surt més a compte si l’euríbor baixa, i això no ho sap ningú.',
                'Banc Tramuntana':
                    'Has triat el Banc Tramuntana, però l’interès del {tinPrimer} només dura un any. Si després l’euríbor baixa, hi surts guanyant. En canvi, si puja molt, has de poder pagar {quotaMax} cada mes.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                text: 'Aquest gràfic mostra com ha canviat l’euríbor. Quin any va ser més alt?',
                toca: ['euribor2023'],
                mira: 'euriborTramuntana',
                pista: 'Cada barra és un any. Busca la barra que arriba més amunt.',
                perque: 'L’any més alt va ser el 2023, amb un {euribor2023}. En canvi, dos anys abans l’euríbor era més baix que zero, {euribor2021}. Per això és tan difícil saber què farà.',
                blau: ['euribor2021'],
            },
            {
                falta: 'tinDespres',
                mira: 'interesTramuntana',
                pista: 'L’interès surt de sumar l’euríbor i el diferencial, que és el que hi afegeix el banc. Suma aquests dos nombres.',
            },
            {
                falta: 'capital',
                mira: 'prestecLlevant',
                pista: m =>
                    `El banc només et deixa una part del que val el pis. Calcula el ${m.text('pctFinancat')} d’aquest preu.`,
            },
            {
                text: 'Imagina’t que l’euríbor baixa fins a un 1 %. Què li passa a la quota del Banc Llevant?',
                tria: ['No canvia', 'Baixa, com la de l’altre banc', 'Baixa, però només durant un any'],
                mira: 'interesLlevant',
                pista: 'Mira si la hipoteca del Banc Llevant depèn de l’euríbor.',
                perque: 'En una hipoteca fixa, la quota sempre és la mateixa. Si l’euríbor puja, no hi perds. En canvi, si l’euríbor baixa, tampoc no hi guanyes.',
                groc: ['tinLlevant'],
            },
            {
                text: 'De la primera quota que pagues al Banc Llevant, quants euros són interessos?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['mes1Llevant'],
                mira: 'quadreLlevant',
                pista: 'Cada línia és una quota. Busca la línia del mes 1.',
                perque: 'Els interessos són {interessosMes1}, més de la meitat de la quota. Al principi deus molts diners i, per això, pagues molts interessos.',
            },
            {
                text: 'Vols tornar una part dels diners abans d’hora. Els primers anys, quin tant per cent et cobraria el Banc Llevant?',
                toca: ['anticipatLlevant'],
                mira: 'full1',
                pista: 'Al formulari, «tornar els diners» es diu «reemborsar». Busca la part que parla del reemborsament.',
                perque: 'Et cobraria un 2 % dels diners que tornessis abans d’hora. És el màxim que permet la llei en una hipoteca fixa. En canvi, en una hipoteca variable et poden cobrar molt menys.',
            },
            {
                text: 'El banc et diu que has de contractar la seva assegurança de la llar. És veritat?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['llarTramuntana'],
                mira: 'obligacionsTramuntana',
                pista: 'Busca la línia de l’assegurança de la llar, i mira què hi diu al costat.',
                perque: 'No és veritat. Pots triar l’assegurança d’una altra empresa, si cobreix el mateix. Compara els preus, perquè hauràs de pagar l’assegurança durant 25 anys.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'L’euríbor va passar d’un {euribor2021} el 2021 a un {euribor2023} el 2023. Si haguessis tingut la hipoteca del Banc Tramuntana, quin tant per cent hauria pujat la quota?',
                ajuda: m =>
                    `Q és la quota; C són els ${sencer(m.valor('deutePrimer'))} € que encara deus; n són els 288 mesos que queden, i la i és l’interès d’un mes.`,
                dada: QUOTA,
                escriu: m => pujadaReal(m).pct,
                unitat: '%',
                decimals: 1,
                marge: 0.2,
                mira: 'full2',
                mostra: 'euriborTramuntana',
                pista: 'Calcula les dues quotes, i divideix la segona quota entre la primera. Recorda que el TIN és la suma de l’euríbor i el diferencial.',
                perque: m =>
                    `La quota hauria pujat un {resposta}: de ${dec(pujadaReal(m).abans)} € a ${dec(pujadaReal(m).ara)} € cada mes. A moltes famílies els va passar de veritat, i en només dos anys.`,
                formula: m =>
                    `{${dec(pujadaReal(m).ara)}}/{${dec(pujadaReal(m).abans)}} − 1 = ${dec(pujadaReal(m).pct / 100, 3)}`,
                blau: ['euribor2021', 'euribor2023'],
            },
            {
                nivell: 2,
                text: 'Com més anys dura el préstec, més petita és la quota. Però la quota del Banc Llevant no pot baixar tant com vulguis. De quants euros no baixaria mai?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => (m.valor('capital') * m.valor('tinLlevant')) / 1200,
                unitat: '€',
                mira: 'full1',
                mostra: 'quadreLlevant',
                pista: 'Mira a quin nombre s’acosta el denominador de la fórmula, quan la n pren valors tan grans com vulguis.',
                perque: m =>
                    `No baixaria mai de {resposta}, que són els interessos del primer mes. Si paguessis menys, el deute creixeria. Si el préstec durés 40 anys, la quota encara seria de ${dec(quotaDe(m.valor('capital'), m.valor('tinLlevant'), 480))} €.`,
                formula: 'lim_{n → ∞} {C · i}/{1 − (1 + i)^{−n}} = C · i',
                blau: ['mes1Llevant'],
            },
            {
                nivell: 2,
                text: `Si cada mes pagues ${MES_CADA_MES} € més que la quota, en quants mesos acabes de pagar el préstec del Banc Llevant?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => mesosPagant(m, m.valor('quotaLlevant') + MES_CADA_MES),
                unitat: 'mesos',
                mira: 'full1',
                mostra: 'pagamentsLlevant',
                pista: 'Ara la Q és la quota nova, i has d’aïllar la n. La i és el TIN dividit entre 12.',
                perque: m => {
                    const quota = m.valor('quotaLlevant') + MES_CADA_MES;
                    const total = totalFinsAcabar.calcula(m.valor('capital'), m.valor('tinLlevant'), quota);
                    return `Acabes en {resposta}, quatre anys abans. A més, t’estalvies uns ${sencer(100 * Math.round((m.valor('quotesLlevant') - total) / 100))} € d’interessos, perquè deus menys diners durant menys temps.`;
                },
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 250,9',
                blau: ['quotaLlevant'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `Al cap d’un any, avances ${sencer(HERENCIA)} € al Banc Llevant. De quina manera t’estalvies més interessos?`,
                tria: [
                    'Pagues la mateixa quota i acabes abans',
                    'Acabes el mateix dia i baixes la quota',
                    'T’estalvies el mateix de les dues maneres',
                ],
                mira: 'tot',
                mostra: 'reemborsamentLlevant',
                pista: 'Com més temps deus diners, més interessos pagues. Pensa de quina manera deus diners durant menys temps.',
                perque: m => {
                    const { acaba, baixa } = avances(m, HERENCIA);
                    return `Si acabes abans, t’estalvies uns ${sencer(100 * Math.round(acaba / 100))} € d’interessos. En canvi, si baixes la quota, només t’estalvies uns ${sencer(100 * Math.round(baixa / 100))} €. En tots dos casos, el banc et cobra una comissió d’un 2 %, que són ${sencer(0.02 * HERENCIA)} €.`;
                },
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 23.',
                blau: ['anticipatLlevant'],
            },
            {
                nivell: 3,
                text: `Per comprar el pis, també has de pagar la taxació i l’impost de la compra, que és un ${PCT_IMPOST} % del que val el pis. Quants diners has de tenir estalviats?`,
                escriu: m => m.valor('entrada') + (PCT_IMPOST * m.valor('valorPis')) / 100 + m.valor('taxacio'),
                unitat: '€',
                decimals: 0,
                mira: 'tot',
                mostra: 'prestecLlevant',
                pista: 'El banc no et deixa tots els diners que val el pis. Calcula quants diners hi has de posar tu, i suma-hi l’impost i la taxació.',
                perque: m =>
                    `Has de tenir {resposta}: ${m.numero('entrada')} € que no et deixa el banc, ${sencer((PCT_IMPOST * m.valor('valorPis')) / 100)} € de l’impost i ${sencer(m.valor('taxacio'))} € de la taxació. A més, encara has de pagar la notaria i el registre de la compra.`,
                font: 'Decret legislatiu 1/2024, el llibre sisè del Codi tributari de Catalunya.',
                blau: ['valorPis', 'capital'],
            },
            {
                nivell: 3,
                text: 'El Banc Tramuntana diu que la seva TAE és d’un {taeTramuntana}. És l’interès que pagaràs de veritat?',
                tria: [
                    'No se sap: suposa que l’euríbor no canviarà mai',
                    'Sí: la TAE ja ho té tot en compte',
                    'No, pagaràs menys: el primer any és més barat',
                ],
                mira: 'tot',
                mostra: 'asteriscTramuntana',
                pista: 'Busca la lletra petita que comença amb un asterisc (*). Diu com han calculat la TAE.',
                perque: 'Per això es diu «TAE variable». Si vols comparar una hipoteca variable amb una hipoteca fixa, no miris només la TAE: calcula què pagaries amb uns quants euríbors diferents.',
                font: 'Llei 5/2019, de contractes de crèdit immobiliari, article 8.',
                blau: ['taeTramuntana'],
            },
        ],
        final: {
            titol: 'Ja saps llegir l’oferta d’una hipoteca',
            text: 'Quan vegis l’anunci d’una hipoteca, mira si l’interès és fix o variable, i quants mesos dura l’interès que surt amb xifres grosses.',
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
                text: 'Puja l’euríbor, fins que la quota del Banc Tramuntana passi de 1.000 €.',
                ajuda: 'Aquestes són les mateixes hipoteques, passades a net. Aquí pots canviar els nombres, i veuràs com canvien les quotes.',
                mou: mouEuribor,
                fet: m => m.valor('quotaDespres') > 1000,
                fins: 5.314,
                resultats: [{ id: 'quotaDespres', nom: 'Quota' }],
                mira: 'quotes',
                perque: 'Amb un euríbor del {euribor}, com el de l’estiu del 2008, pagaries {quotaDespres} cada mes. En canvi, la quota del Banc Llevant no ha canviat.',
            },
            {
                text: 'Ara baixa l’euríbor, fins que en total el Banc Tramuntana surti més barat que el Banc Llevant.',
                mou: mouEuribor,
                fet: m => m.valor('totalTramuntana') < m.valor('totalLlevant'),
                fins: 2.614,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Si l’euríbor fos d’un {euribor} cada any, el Banc Tramuntana sortiria més barat. El 2025, l’euríbor encara era més baix. En canvi, el 2023 era molt més alt.',
            },
            {
                text: 'Vols tornar els diners en menys temps. Posa-hi 20 anys, i mira quants interessos pagues al Banc Llevant.',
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
                perque: 'Ara pagues {interessosLlevant} d’interessos, en lloc de {abans}. A canvi, la quota de cada mes puja fins a {quotaLlevant}.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Cada quota del Banc Llevant té dues parts: els interessos, i els diners que tornes. Quin és el primer mes que tornes més diners que els que pagues d’interessos?',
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
                    `És el mes ${m.valor('mes')}, quan ja fa més de tres anys que pagues. Cada mes deus una mica menys. Per això cada mes pagues menys interessos, i tornes més diners.`,
            },
            {
                nivell: 2,
                text: `No pots pagar més de ${POTS_PAGAR} € cada mes al Banc Llevant. Quants anys hauria de durar el préstec, com a mínim?`,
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
                    `Hauria de durar ${m.valor('mesos') / 12} anys, però els bancs no solen donar tants anys. La corba baixa cada vegada més a poc a poc, i s’acosta a {interessosMes1} sense arribar-hi mai: és una asímptota horitzontal.`,
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `A casa teva arriben ${sencer(ENTREN)} € nets cada mes, i molts bancs no volen que la quota passi del 35 %. Fins a quin euríbor podríeu pagar la quota del Banc Tramuntana?`,
                mou: mouEuribor,
                fet: primerCop('euribor', 0.1, m => m.valor('quotaDespres') <= MAXIM_QUOTA),
                fins: 3.414,
                resultats: [{ id: 'quotaDespres', nom: 'Quota' }],
                mira: 'corbaEuribor',
                perque: `El 35 % són ${sencer(MAXIM_QUOTA)} €. Hi arribeu amb un euríbor del {euribor}, que només és una dècima més alt que ara. Per tant, no teniu marge: el novembre del 2023, l’euríbor era d’un {euribor2023}.`,
            },
            {
                nivell: 3,
                text: 'Vols acabar de pagar cinc anys abans, amb la mateixa quota. Quants diners has d’avançar al Banc Llevant, al cap d’un any?',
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
                perque: 'Has d’avançar uns {avanc}, i pagar {comissioAvanc} de comissió. És molt menys que les 60 quotes que ja no pagaràs, perquè t’estalvies els interessos de tots els anys que falten.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar una hipoteca',
            text: 'La quota depèn dels diners que et deixen, dels anys i de l’interès. Si la hipoteca és variable, calcula sempre què pagaries amb un euríbor més alt.',
        },
    };

    return { nom: 'Dues hipoteques', grup: 'banc', nodes, investiga, practica, prova };
})();
