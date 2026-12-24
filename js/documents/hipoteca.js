/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/hipoteca.js
 * ROL: Dues ofertes d'hipoteca per comprar el mateix pis, amb els mateixos diners i
 *      els mateixos anys: una de tipus fix i una de variable, que comença molt barata.
 *      Quina surt més a compte depèn de l'euríbor, i això no ho sap ningú.
 *      Els bancs i les ofertes són inventats, amb tipus com els de desembre de 2026. Els
 *      valors de l'euríbor són els de debò (mitjana de cada novembre).
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.hipoteca = (() => {
    const BANCS = [
        { clau: 'Forta', banc: 'Caixa Forta' },
        { clau: 'Gronxador', banc: 'Banc Gronxador' },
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
        tinForta: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            valor: 3.2,
            que: 'El que et cobren cada any pels diners que encara deus. En una hipoteca fixa és sempre el mateix.',
        },
        quotaForta: {
            ...quota,
            de: ['capital', 'tinForta', 'mesos'],
            que: 'El que pagues cada mes. En una hipoteca fixa, l’última quota és igual que la primera.',
        },
        quotesForta: {
            nom: 'Suma de totes les quotes',
            unitat: '€',
            op: 'producte',
            de: ['quotaForta', 'mesos'],
        },
        // La primera quota, per dins: com que encara ho deus tot, és la que té més interessos
        interessosMes1: {
            nom: 'Interessos del primer mes',
            unitat: '€',
            op: 'interessosMes',
            de: ['capital', 'tinForta'],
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
        quotesGronxador: {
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
                { clau: 'Forta', trams: ['quotaForta', 'mesos'] },
                { clau: 'Gronxador', trams: ['quotaPrimer', 'mesosPrimer', 'quotaDespres', 'mesosDespres'] },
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
    };

    /** Les quotes de l'una i de l'altra, a la pissarra i de costat. */
    const apunts = {
        columnes: COLUMNES,
        files: [
            ['El primer any', 'quotaForta', 'quotaPrimer'],
            ['Amb l’euríbor d’ara', 'quotaForta', 'quotaDespres'],
            ['Amb el més alt', 'quotaForta', 'quotaMax'],
        ],
    };

    const investiga = {
        obre: {
            titol: 'Un pis i dues hipoteques',
            text: 'Vols comprar un pis i dos bancs et deixen els diners. Als dos papers hi ha més de {nombres} nombres, però en {passos} preguntes sabràs què pagaries amb cada un.',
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
                text: 'El pis val 200.000 €. Quants diners et deixa la Caixa Forta?',
                toca: ['capital'],
                mira: 'prestecForta',
                pista: 'No te’ls deixa tots: només una part del que val el pis.',
                perque: 'Et deixa {capital}, el {pctFinancat}. Els {entrada} que falten i els impostos de la compra els has de tenir estalviats.',
                blau: ['valorPis', 'pctFinancat'],
            },
            {
                text: 'Al cap de 25 anys, quant hauries pagat a la Caixa Forta, amb tot inclòs?',
                toca: ['totalForta'],
                mira: 'prestecForta',
                pista: 'Ha de ser més que els diners que et deixen.',
                perque: 'Hauries pagat {totalForta}. Per cada euro que et deixen, en tornes {perEuroForta}: són els interessos de 25 anys.',
                blau: ['capital', 'perEuroForta'],
            },
            {
                text: 'El Banc Gronxador anuncia un {tinPrimer}. Quin interès tindries a partir del segon any?',
                toca: ['tinDespres'],
                mira: 'interesGronxador',
                pista: 'L’interès de l’anunci només és el del primer any. Busca el que ve després.',
                perque: 'El {tinDespres}: l’euríbor, que canvia cada any, més un {diferencial} que no canvia. L’euríbor és l’interès amb què els bancs es deixen diners entre ells.',
                groc: ['tinPrimer'],
                blau: ['euribor', 'diferencial'],
            },
            {
                text: 'Amb l’euríbor d’ara, quina quota pagaries a partir del segon any?',
                toca: ['quotaDespres'],
                mira: 'pagamentsGronxador',
                pista: 'La del primer any és més petita.',
                perque: 'Passaries de {quotaPrimer} a {quotaDespres} cada mes. I cada any el banc la tornaria a calcular, amb l’euríbor d’aquell moment.',
                blau: ['quotaPrimer'],
            },
            {
                text: 'I si l’euríbor tornés al valor més alt dels últims 20 anys, quina quota pagaries?',
                toca: ['quotaMax'],
                mira: 'pagamentsGronxador',
                pista: 'El formulari ho ha de dir. Busca «el més alt».',
                perque: 'Pagaries {quotaMax} cada mes. Va ser l’estiu del 2008. El banc t’ho ha de dir perquè pensis si podries pagar-ho.',
                blau: ['euriborMax'],
            },
            {
                text: 'I amb la Caixa Forta, quina quota pagaries si l’euríbor pugés tant?',
                tria: m => ['quotaForta', 'quotaMax', 'quotaDespres'].map(m.text),
                mira: 'pagamentsForta',
                pista: 'La seva hipoteca és fixa.',
                perque: 'És la mateixa de sempre: en una hipoteca fixa, l’euríbor no hi té res a veure, ni quan puja ni quan baixa.',
                groc: ['quotaForta'],
                apunts,
            },
        ],
        final: {
            titol: 'Depèn de l’euríbor',
            text: {
                'Caixa Forta':
                    'Amb la teva saps què pagaràs fins al final. L’altra només surt més barata si l’euríbor baixa, i això no ho sap ningú.',
                'Banc Gronxador':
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
                mira: 'euriborGronxador',
                pista: 'Busca la barra que arriba més amunt.',
                perque: 'El 2023, amb un {euribor2023}. Dos anys abans era per sota de zero: {euribor2021}. Per això és tan difícil saber què farà.',
                blau: ['euribor2021'],
            },
            {
                falta: 'tinDespres',
                mira: 'interesGronxador',
                pista: 'És l’euríbor més el que hi afegeix el banc.',
            },
            {
                falta: 'capital',
                mira: 'prestecForta',
                pista: m => `Calcula el ${m.text('pctFinancat')} del que val el pis.`,
            },
            {
                text: 'L’euríbor baixa a l’1 %. Què li passa a la quota de la Caixa Forta?',
                tria: ['No canvia', 'Baixa, com la de l’altre banc', 'Baixa, però només durant un any'],
                mira: 'interesForta',
                pista: 'De què depèn el TIN d’aquesta hipoteca?',
                perque: 'Si l’euríbor puja, no hi perds; si baixa, no hi guanyes.',
                groc: ['tinForta'],
            },
            {
                text: 'De la primera quota de la Caixa Forta, quants euros són interessos?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['mes1Forta'],
                mira: 'quadreForta',
                pista: 'La primera quota és la del mes 1.',
                perque: 'Són {interessosMes1}, més de la meitat de la quota. Al principi deus molts diners i, per això, pagues molts interessos.',
            },
            {
                text: 'Vols tornar una part dels diners abans d’hora. Els primers anys, quin tant per cent et cobraria la Caixa Forta?',
                toca: ['anticipatForta'],
                mira: 'full1',
                pista: 'Al formulari, tornar els diners es diu «reemborsar».',
                perque: 'Un 2 % dels diners que tornis abans d’hora. És el màxim que deixa la llei en una hipoteca fixa. En una de variable és molt menys.',
            },
            {
                text: 'El banc et diu que l’assegurança de la llar l’has de contractar amb ells. És veritat?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['llarGronxador'],
                mira: 'obligacionsGronxador',
                pista: 'Mira què hi diu del costat de «Assegurança de la llar».',
                perque: 'Pots triar l’empresa que vulguis, si l’assegurança cobreix el mateix. Compara’n els preus: l’hauràs de pagar durant 25 anys.',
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
                    { nom: 'El primer any', nombres: ['quotaForta', 'quotaPrimer'] },
                    { nom: 'Després', nombres: ['quotaForta', 'quotaDespres'] },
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
                    { nom: 'TIN, el primer any', nombres: ['tinForta', 'tinPrimer'] },
                    { nom: 'TIN, després', nombres: ['tinForta', 'tinDespres'] },
                    fila('TAE', 'tae'),
                    { nom: 'Durada', nombres: ['mesos', 'mesos'] },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Puja l’euríbor fins que la quota del Banc Gronxador passi de 1.000 €.',
                ajuda: 'Són les mateixes hipoteques, passades a net: aquí els nombres es poden canviar.',
                mou: mouEuribor,
                fet: m => m.valor('quotaDespres') > 1000,
                fins: 5.314,
                resultats: [{ id: 'quotaDespres', nom: 'Quota' }],
                mira: 'quotes',
                perque: 'Amb un {euribor}, com l’estiu del 2008, pagaries {quotaDespres} cada mes. La quota de la Caixa Forta no s’ha mogut.',
            },
            {
                text: 'Ara baixa’l fins que, en total, el Banc Gronxador surti més barat.',
                mou: mouEuribor,
                fet: m => m.valor('totalGronxador') < m.valor('totalForta'),
                fins: 2.614,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Amb un {euribor} cada any, ja sortiria més barat. El 2025 encara va ser més baix; el 2023, molt més alt.',
            },
            {
                text: 'Torna els diners a la Caixa Forta en 20 anys. Quants interessos pagues ara?',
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
                resultats: [{ id: 'interessosForta', nom: 'Interessos' }],
                mira: 'dibuixParts',
                perque: 'En pagues {interessosForta} en comptes de {abans}. A canvi, la quota puja a {quotaForta}.',
            },
        ],
        final: {
            titol: 'Ja saps què mou una hipoteca',
            text: 'Els diners que et deixen, els anys i l’interès. Si és variable, prova sempre què pagaries amb un euríbor més alt.',
        },
    };

    return { nom: 'Dues hipoteques', grup: 'banc', nodes, investiga, practica, prova };
})();
