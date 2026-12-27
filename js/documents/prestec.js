/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/prestec.js
 * ROL: Dues ofertes de préstec per comprar una moto. Una té el TIN i la quota
 *      més baixos; l'altra, la TAE i el total més baixos. Els bancs i les
 *      ofertes són inventats, amb tipus semblants als de finals de 2026 (TAE
 *      mitjana del crèdit al consum: 7,54 % a l'octubre, Banc d'Espanya).
 *      És el primer document amb els tres nivells: les preguntes de Batxillerat (`nivell: 2`)
 *      miren què hi ha dins d'una quota i com baixa el deute; les d'universitat (`nivell: 3`),
 *      la lletra petita, què vol dir la TAE i quan convé cada oferta.
 * DEPENDÈNCIES: js/documents/documents.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.prestec = (() => {
    const BANCS = [
        { clau: 'Mestral', banc: 'Banc Mestral', mesos: 60, tin: 6.5, comissio: 2.5 },
        { clau: 'Garbi', banc: 'Banc Garbí', mesos: 36, tin: 7.25, comissio: 0 },
    ];
    const COLUMNES = BANCS.map(({ banc }) => banc);
    const deCadaBanc = id => BANCS.map(({ clau }) => id + clau);
    const { QUOTA, DEUTE, LLETRES, llei } = Credits;

    const nodes = {
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 6000,
            que: 'Són els diners que et deixa el banc. Els hauràs de tornar tots.',
        },
        ...perCada(BANCS, banc => Credits.nodes({ ...banc, compara: 'amb el total de l’altre banc' })),
        diferencia: {
            nom: 'Diferència entre els dos bancs',
            unitat: '€',
            op: 'resta',
            de: deCadaBanc('total'),
        },

        // ── Què hi ha dins d'una quota ─────────────────────────────────────
        interessosPrimer: opera('Interessos del primer mes', '€', 'interessosMes', ['capital', 'tinMestral']),
        partInteressos: opera(
            'Part de la quota que són interessos',
            '%',
            'proporcio',
            ['interessosPrimer', 'quotaMestral'],
            { decimals: 1 }
        ),

        // ── El mateix préstec amb uns altres mesos o una altra quota ───────
        quotaPetita: { nom: 'El que podries pagar cada mes', unitat: '€', decimals: 0, valor: 150 },
        mesosPetita: opera('Mesos que hi estaries', 'mesos', 'mesosFinsAcabar', ['capital', 'tinGarbi', 'quotaPetita']),
        mesosDeMes: opera('Mesos de més', 'mesos', 'resta', ['mesosPetita', 'mesosGarbi']),
        mesosLlarg: { nom: 'Uns altres mesos', unitat: 'mesos', valor: 48 },
        quotaLlarga: opera('La quota, amb més mesos', '€', 'quota', ['capital', 'tinGarbi', 'mesosLlarg']),
        quotaMenys: opera('El que pagaries de menys cada mes', '€', 'resta', ['quotaGarbi', 'quotaLlarga']),
        totalLlarg: opera('Total, amb més mesos', '€', 'producte', ['quotaLlarga', 'mesosLlarg']),
        totalMes: opera('El que pagaries de més, en total', '€', 'resta', ['totalLlarg', 'totalGarbi']),

        // ── Pagar abans d'hora ─────────────────────────────────────────────
        avanc: { nom: 'El que hi poses de més cada mes', unitat: '€', decimals: 0, valor: 50 },
        quotaAvanc: opera('Quota, amb el que hi afegeixes', '€', 'suma', ['quotaGarbi', 'avanc']),
        mesosAvanc: opera('Mesos, si hi poses més diners', 'mesos', 'mesosFinsAcabar', [
            'capital',
            'tinGarbi',
            'quotaAvanc',
        ]),
        mesosMenys: opera('Mesos que t’estalvies', 'mesos', 'resta', ['mesosGarbi', 'mesosAvanc']),
        totalAvanc: opera('Total, si hi poses més diners', '€', 'totalFinsAcabar', [
            'capital',
            'tinGarbi',
            'quotaAvanc',
        ]),
        estalviAvanc: opera('El que t’estalvies', '€', 'resta', ['totalGarbi', 'totalAvanc']),
        pctAnticipat: { nom: 'Comissió per pagar abans d’hora', unitat: '%', decimals: 0, valor: 1 },
        mesosPagats: { nom: 'Mesos que ja has pagat', unitat: 'mesos', valor: 24 },
        mesosFalten: opera('Mesos que et falten', 'mesos', 'resta', ['mesosMestral', 'mesosPagats']),
        deutePagats: opera('El que deus aquell dia', '€', 'deutePendent', [
            'capital',
            'tinMestral',
            'quotaMestral',
            'mesosPagats',
        ]),
        comissioAnticipat: opera('Comissió per acabar abans', '€', 'percentatge', ['pctAnticipat', 'deutePagats']),
        cancella: opera('El que costa acabar aquell dia', '€', 'suma', ['deutePagats', 'comissioAnticipat']),
        quotesFalten: opera('Quotes que et falten', '€', 'producte', ['quotaMestral', 'mesosFalten']),
        interessosFalten: opera('Interessos que et falten', '€', 'resta', ['quotesFalten', 'deutePagats']),

        // ── La lletra petita ───────────────────────────────────────────────
        assegurancaMes: { nom: 'Assegurança, cada mes', unitat: '€', valor: 6.9 },
        asseguranca: opera('Assegurança, en total', '€', 'producte', ['assegurancaMes', 'mesosMestral']),
        totalAssegurat: opera('Total, amb l’assegurança', '€', 'suma', ['totalMestral', 'asseguranca']),
        taeAssegurada: opera('TAE, amb l’assegurança', '%', 'taeAmbDespeses', [
            'capital',
            'comissioMestral',
            'assegurancaMes',
            'quotaMestral',
            'mesosMestral',
        ]),

        // ── El temps: el deute mes a mes i el que valen avui els diners de demà
        mes: { nom: 'Mesos que fa que pagues', unitat: 'mesos', valor: 0 },
        inflacio: { nom: 'El que pugen els preus', unitat: '%', decimals: 0, valor: 3 },
        interesReal: opera('Interès real', '%', 'real', ['taeGarbi', 'inflacio']),
        rendibilitat: { nom: 'El que et donen pels estalvis', unitat: '%', valor: 0 },
        difQuotes: opera('Diferència entre les dues quotes', '€', 'resta', ['quotaGarbi', 'quotaMestral']),
        ...perCada(BANCS, ({ clau, banc }) => ({
            [`deute${clau}`]: opera(`El que deus al ${banc}`, '€', 'deutePendent', [
                'capital',
                `tin${clau}`,
                `quota${clau}`,
                'mes',
            ]),
            [`valor${clau}`]: opera(`El que val avui tot el que pagaràs al ${banc}`, '€', 'valorAvui', [
                `comissio${clau}`,
                `quota${clau}`,
                `mesos${clau}`,
                'rendibilitat',
            ]),
        })),
    };

    /** El que ja s'ha trobat als dos papers, a la pissarra i de costat. */
    const apunts = {
        columnes: COLUMNES,
        files: [
            ['Cada mes', ...deCadaBanc('quota')],
            ['Durant', ...deCadaBanc('mesos')],
            ['En total', ...deCadaBanc('total')],
        ],
    };
    const anys = id => m => `Hauràs de pagar durant {${id}}, que són ${m.valor(id) / 12} anys.`;

    /** Tot el que es paga, portat a avui: cada quota val menys com més lluny és. */
    const valorAvui = (quota, taxa, mesos) =>
        `{${quota}}/{(1 + ${taxa})^{1/12}} + … + {${quota}}/{(1 + ${taxa})^{${mesos}/12}}`;
    /** Quants mesos caldrien, amb decimals, si la quota fos una altra. */
    function mesosExactes(m) {
        const [capital, i, quota] = [m.valor('capital'), m.valor('tinGarbi') / 1200, m.valor('quotaPetita')];
        return Format.numero(-Math.log(1 - (capital * i) / quota) / Math.log(1 + i), { decimals: 1 });
    }

    const investiga = {
        obre: {
            titol: 'Vols una moto i no tens els diners per comprar-la al comptat: vas a un banc perquè t’avancin diners.',
            text: 'Dos bancs et fan un préstec de diners. Seguint uns quants passos, et mostrarem quina és l’oferta que et surt més a compte.',
            accio: 'Investiguem-los',
        },
        preguntes: [
            {
                text: 'A primera vista, quina oferta triaries?',
                vota: COLUMNES,
                mira: 'tot',
                perque: 'Al final sabràs si has triat bé. Abans, però, et mostrarem què has de mirar a cada oferta.',
            },
            {
                text: 'Si tries el Banc Mestral, durant quants mesos hauràs de pagar?',
                toca: ['mesosMestral'],
                mira: 'producteMestral',
                pista: 'Busca la línia que diu quant de temps dura el contracte.',
                perque: m => `${anys('mesosMestral')(m)} La quota és petita, però l’hauràs de pagar moltes vegades.`,
            },
            {
                text: 'I si tries el Banc Garbí, durant quants mesos hauràs de pagar?',
                toca: ['mesosGarbi'],
                mira: 'producteGarbi',
                pista: 'Els dos bancs fan servir el mateix formulari. Per tant, busca la mateixa línia que a l’oferta de l’altre banc.',
                perque: m => `${anys('mesosGarbi')(m)} La quota és més alta, però acabaràs de pagar molt abans.`,
            },
            {
                text: 'Quan s’acabi el préstec del Banc Mestral, quants diners hauràs pagat en total?',
                toca: ['totalMestral'],
                mira: 'producteMestral',
                pista: 'Busca un import on hi hagi totes les quotes, i també la comissió que et cobra el banc.',
                perque: 'Hauràs pagat {totalMestral}. Però el banc només et deixa {capital}. Per tant, la diferència és el que et costa el préstec.',
                blau: ['capital'],
            },
            {
                text: 'I quan s’acabi el préstec del Banc Garbí, quants diners hauràs pagat en total?',
                toca: ['totalGarbi', 'quotesGarbi'],
                mira: 'producteGarbi',
                pista: 'Busca la mateixa línia que a l’oferta de l’altre banc.',
                perque: 'Hauràs pagat {totalGarbi}, que són {diferencia} menys que a l’altre banc. La quota és més alta, però l’has de pagar durant menys mesos.',
                apunts,
            },
            {
                text: 'El Banc Mestral et cobra diners només per obrir el préstec. Quants euros et cobra?',
                toca: ['comissioMestral'],
                mira: 'despesesMestral',
                pista: 'És una comissió: un tant per cent dels diners que et deixen, que només pagues una vegada.',
                perque: 'La comissió d’obertura és de {comissioMestral}. En canvi, el Banc Garbí no et cobra cap comissió.',
            },
            {
                text: 'El TIN i la TAE són dos tipus d’interès. Quin d’aquests dos interessos també compta la comissió?',
                toca: ['taeMestral'],
                mira: 'despesesMestral',
                pista: 'Si un dels dos interessos compta més coses, ha de ser més alt que l’altre. Compara els dos nombres.',
                perque: 'És la TAE, que al Banc Mestral és d’un {taeMestral}. En canvi, la TAE del Banc Garbí és més baixa, d’un {taeGarbi}. Si vols comparar dos préstecs, mira sempre la TAE.',
                blau: ['tinMestral', 'comissioMestral'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una part de cada quota són interessos. El primer mes, quin tant per cent de la quota del Banc Mestral són interessos?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('partInteressos'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'quadreMestral',
                pista: 'Al quadre d’amortització hi ha els interessos de cada mes. Busca els interessos del primer mes, i divideix-los entre la quota.',
                perque: 'Els interessos són un {partInteressos} de la quota: {interessosPrimer} de {quotaMestral}. Cada mes pagues menys interessos, perquè cada mes deus menys diners al banc.',
                formula: m =>
                    `{C · i}/{Q} = {${m.numero('capital')} · ${tantPerU(m.valor('tinMestral'), 3)}/12}/{${m.numero('quotaMestral')}} = ${tantPerU(m.valor('partInteressos'), 3)}`,
                blau: ['mes1Mestral'],
            },
            {
                nivell: 2,
                text: 'Saps quants diners devies al banc el mes passat. Com pots calcular quants diners deus ara?',
                tria: [
                    'Sumes els interessos i restes la quota',
                    'Restes la quota i sumes els interessos del que queda',
                    'Només restes la quota',
                ],
                mira: 'full1',
                mostra: 'quadreMestral',
                pista: 'Comprova-ho amb el quadre d’amortització: mira com pots passar del deute del mes 1 al deute del mes 2.',
                perque: 'És una successió recurrent, perquè cada terme surt del terme anterior. Cada mes, el deute creix una dotzena part del TIN i, després, baixa una quota.',
                formula: m => {
                    const [abans, ara] = [1, 2].map(mes => m.amb({ mes }).numero('deuteMestral'));
                    return [
                        'D_{n + 1} = D_{n} · (1 + i) − Q',
                        `${ara} = ${abans} · (1 + ${tantPerU(m.valor('tinMestral'), 3)}/12) − ${m.numero('quotaMestral')}`,
                    ];
                },
                blau: ['mes1Mestral', 'mes2Mestral'],
            },
            {
                nivell: 2,
                text: 'Imagina’t que cada mes només pots pagar {quotaPetita} al Banc Garbí. Durant quants mesos hauries de pagar?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => m.valor('mesosPetita'),
                unitat: 'mesos',
                mira: 'full2',
                mostra: ['producteGarbi', 'despesesGarbi'],
                pista: 'En primer lloc, calcula la i, que és el TIN dividit entre 12. Després, substitueix les lletres a la fórmula, i aïlla la n.',
                perque: m =>
                    `L’equació dona ${mesosExactes(m)}. Per tant, hauries de pagar durant {mesosPetita}, que són {mesosDeMes} més que ara. Per aïllar un exponent, has de fer servir logaritmes.`,
                formula: m => `n = −{log (1 − C · i / Q)}/{log (1 + i)} = ${mesosExactes(m)}`,
                blau: ['capital', 'tinGarbi'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El Banc Mestral també t’ofereix una assegurança. Si la contractes, quants diners hauràs pagat en total quan s’acabi el préstec?',
                escriu: m => m.valor('totalAssegurat'),
                unitat: '€',
                mira: 'tot',
                mostra: 'extraMestral',
                pista: 'Al paper del Banc Mestral hi ha una casella petita que parla de l’assegurança. Mira quant val cada mes, i multiplica-ho per tots els mesos.',
                perque: 'Hauràs pagat {totalAssegurat}, que són {asseguranca} més. La TAE del paper no compta l’assegurança, perquè no és obligatòria. Si la comptés, la TAE passaria d’un {taeMestral} a un {taeAssegurada}.',
                font: llei('article 6'),
                blau: ['assegurancaMes'],
            },
            {
                nivell: 3,
                text: 'Què vol dir, exactament, la TAE d’un préstec?',
                tria: [
                    'L’interès anual que iguala, en diners d’avui, el que reps i el que pagues',
                    'El que pagues de més, dividit entre els diners que et deixen',
                    'El TIN, més el tant per cent de comissió',
                ],
                mira: 'tot',
                mostra: 'despesesMestral',
                pista: 'Comprova-ho amb el Banc Mestral: si sumes {tinMestral} i {pctComissioMestral}, no et surt {taeMestral}.',
                perque: 'Un euro d’aquí a un any val menys que un euro d’avui, i la TAE diu quant menys. Per això la TAE serveix per comparar préstecs.',
                formula: m =>
                    `${m.numero('capital')} − ${m.numero('comissioMestral')} = ${valorAvui(m.numero('quotaMestral'), 'TAE', m.valor('mesosMestral'))}`,
                font: llei('annex I'),
                blau: ['taeMestral'],
            },
            {
                nivell: 3,
                text: 'Cada mes pagues al Banc Garbí {avanc} més que la quota. Quants mesos abans acabaràs de pagar el préstec?',
                ajuda: 'Pots fer servir un full de càlcul, amb una fila per a cada mes.',
                escriu: m => m.valor('mesosMenys'),
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'dretsGarbi',
                pista: 'A cada fila, calcula quants diners deus: els que devies a la fila d’abans, més una dotzena part del TIN, menys la quota i els {avanc}.',
                perque: 'Acabaràs {mesosMenys} abans, en només {mesosAvanc}, i t’estalviaràs {estalviAvanc}. Al Banc Garbí, avançar diners és gratis. En canvi, el Banc Mestral et cobra un {pctAnticipat} dels diners que avances.',
                formula: m => `D_{n + 1} = D_{n} · (1 + i) − (Q + ${m.numero('avanc')})`,
                blau: ['anticipatGarbi'],
            },
        ],
        final: {
            titol: 'L’oferta més barata és la del Banc Garbí',
            text: {
                'Banc Mestral':
                    'Havies triat el Banc Mestral, que t’ensenya una quota petita amb xifres molt grosses. Però si cada mes pots pagar {quotaGarbi}, el Banc Garbí et surt més a compte. Mira sempre els mesos, l’import total i la TAE.',
                'Banc Garbí':
                    'Ho havies encertat! Si cada mes pots pagar {quotaGarbi}, l’oferta del Banc Garbí et surt més a compte. Mira sempre els mesos, l’import total i la TAE.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'quotesMestral',
                mira: 'producteMestral',
                pista: 'Totes les quotes són iguals. Per tant, multiplica la quota pel nombre de mesos.',
            },
            {
                text: 'El Banc Mestral té el TIN més baix que el Banc Garbí, però té la TAE més alta. Per quin motiu?',
                tria: [
                    'Perquè la TAE també compta la comissió',
                    'Perquè la seva quota és més petita',
                    'Perquè el TIN és mensual, i la TAE és anual',
                ],
                mira: 'despesesMestral',
                pista: 'Busca alguna cosa que et cobra el Banc Mestral, i que el Banc Garbí no et cobra.',
                perque: 'Amb la comissió, el préstec del Banc Mestral surt més car. La TAE compta aquesta comissió. En canvi, el TIN no la compta.',
                blau: ['tinMestral', 'comissioMestral'],
                groc: ['taeMestral'],
            },
            {
                falta: 'comissioMestral',
                mira: ['producteMestral', 'despesesMestral'],
                pista: m =>
                    `La comissió és el ${m.text('pctComissioMestral')} dels diners que et deixen. Calcula aquest tant per cent.`,
            },
            {
                text: 'Has signat el préstec del Banc Mestral, però l’endemà te’n penedeixes. Quants dies tens per fer-te enrere?',
                toca: ['desistimentMestral'],
                mira: 'full1',
                pista: 'Als papers, «fer-se enrere» es diu «desistir». Busca aquesta paraula a la part dels teus drets.',
                perque: 'Tens 14 dies, i no has de donar cap explicació. No és un favor que et fa el banc, sinó un dret que et dona la llei.',
            },
            {
                falta: 'interessosGarbi',
                mira: ['producteGarbi', 'despesesGarbi'],
                pista: 'Els interessos són els diners que pagues de més. Per tant, resta els diners que et deixen de la suma de totes les quotes.',
            },
            {
                text: 'Imagina’t que, d’aquí a un any, pots tornar de cop tots els diners que deus. El Banc Mestral et cobraria alguna cosa?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['anticipatMestral'],
                mira: 'dretsMestral',
                pista: 'Si tornes els diners abans d’hora, fas una «devolució anticipada». Busca aquestes paraules.',
                perque: 'El Banc Mestral et cobraria un 1 % dels diners que tornessis. En canvi, el Banc Garbí no et cobraria res.',
            },
            {
                text: 'Veus un anunci que diu: «Mòbil nou, només 29 € al mes!» Què és el primer que has de preguntar?',
                tria: [
                    'Quants mesos són, i quina és la TAE',
                    'Si la quota pot ser encara més petita',
                    'Quin dia del mes es cobra la quota',
                ],
                mira: 'anunciMestral',
                pista: 'Si només saps la quota, no pots calcular quant pagaràs en total. Pensa quines dades et falten.',
                perque: 'Una quota petita pot sortir molt cara, si l’has de pagar durant molts mesos. L’anunci del préstec per a la moto feia servir el mateix truc.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Imagina’t que vols tornar el préstec del Banc Garbí en {mesosLlarg}. Quina quota hauries de pagar cada mes?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => m.valor('quotaLlarga'),
                unitat: '€',
                mira: 'full2',
                mostra: ['producteGarbi', 'despesesGarbi'],
                pista: 'En primer lloc, calcula la i, que és el TIN dividit entre 12. Després, substitueix les lletres a la fórmula. No arrodoneixis la i, perquè el resultat canviaria.',
                perque: 'Cada mes pagaries {quotaLlarga}, que són {quotaMenys} menys. Però en total pagaries {totalMes} més, perquè tindries els diners del banc durant més temps.',
                formula: m => {
                    const i = tantPerU(m.valor('tinGarbi') / 12, 6);
                    return `Q = {${m.numero('capital')} · ${i}}/{1 − (1 + ${i})^{−${m.valor('mesosLlarg')}}} = ${m.numero('quotaLlarga')}`;
                },
                blau: ['capital', 'tinGarbi'],
            },
            {
                nivell: 2,
                text: 'Com més tard pagues una quota, menys val avui. Quina progressió formen els valors d’avui de totes les quotes?',
                ajuda: 'Aquest és el valor d’avui de la primera quota, de la segona quota, de la tercera quota…:',
                dada: '{Q}/{1 + i} ,  {Q}/{(1 + i)^{2}} ,  {Q}/{(1 + i)^{3}} , …',
                tria: ['Geomètrica, de raó 1/(1 + i)', 'Geomètrica, de raó 1 + i', 'Aritmètica, de diferència −i'],
                mira: 'full1',
                mostra: 'producteMestral',
                pista: 'Divideix cada terme entre el terme anterior, i mira si sempre surt el mateix nombre.',
                perque: 'Cada valor és l’anterior, dividit entre 1 + i. Si sumes tots els valors, han de sortir els diners que et deixa el banc. D’aquí surt la fórmula de la quota.',
                formula: ['C = Q · (v + v^{2} + … + v^{n}), amb v = {1}/{1 + i}', QUOTA],
                blau: ['capital', 'quotaMestral', 'mesosMestral'],
            },
            {
                nivell: 2,
                falta: 'taeGarbi',
                ajuda: 'Has de calcular la TAE. Com que no hi ha cap comissió, només depèn del TIN: és l’interès d’un mes, acumulat 12 vegades.',
                mira: 'full2',
                mostra: 'despesesGarbi',
                pista: 'En primer lloc, calcula l’interès d’un mes: {tinGarbi} dividit entre 12. Després, aplica aquest interès 12 vegades, una darrere l’altra.',
                perque: 'La TAE és d’un {taeGarbi}. És una mica més alta que el TIN, encara que no hi hagi cap comissió, perquè els interessos es calculen cada mes, i no un sol cop l’any.',
                formula: m =>
                    `TAE = (1 + {${tantPerU(m.valor('tinGarbi'), 4)}}/{12})^{12} − 1 = ${tantPerU(m.valor('taeGarbi'), 4)}`,
                blau: ['tinGarbi'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Fa {mesosPagats} que pagues el préstec del Banc Mestral, i ara vols tornar de cop tots els diners que encara deus. Quants euros has de pagar?',
                escriu: m => m.valor('cancella'),
                unitat: '€',
                mira: 'tot',
                mostra: 'quadreMestral',
                pista: 'Busca al quadre d’amortització quants diners deus després de {mesosPagats}. Després, afegeix-hi la comissió per tornar els diners abans d’hora.',
                perque: 'Has de pagar {cancella}: encara deus {deutePagats}, i el banc et cobra {comissioAnticipat} per acabar abans d’hora. A canvi, t’estalvies {interessosFalten} d’interessos.',
                blau: ['mes24Mestral'],
            },
            {
                nivell: 3,
                text: 'La carta del Banc Mestral diu que el préstec ja està «preaprovat». Què diu la lletra petita?',
                tria: [
                    'Que el banc encara t’ha de dir que sí',
                    'Que ja t’han concedit el préstec',
                    'Que, si no signes aquesta setmana, el perds',
                ],
                mira: 'tot',
                mostra: 'asteriscMestral',
                pista: 'A l’anunci hi ha un asterisc (*). Busca la lletra petita que comença amb el mateix asterisc.',
                perque: 'La lletra petita diu que l’oferta està «subjecta a l’aprovació del banc». A més, no has de córrer, perquè el mateix paper diu que l’oferta val durant 30 dies.',
            },
            {
                nivell: 3,
                text: 'Imagina’t que els preus pugen un {inflacio} cada any. Quin interès real pagues al Banc Garbí?',
                ajuda: 'Escriu dos decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('interesReal'),
                unitat: '%',
                mira: 'tot',
                mostra: 'despesesGarbi',
                pista: m =>
                    `Per cada 100 € que et deixen, al cap d’un any en tornes ${Format.numero(100 + m.valor('taeGarbi'), { decimals: 2 })}. Per saber quant valen amb els preus d’avui, divideix aquests euros entre ${Format.numero(1 + m.valor('inflacio') / 100, { decimals: 2 })}.`,
                perque: 'L’interès real és d’un {interesReal}. No has de restar els dos tants per cent, sinó dividir. Quan hi ha inflació, els euros que tornes valen menys que els euros que et van deixar.',
                formula: m =>
                    `1 + r = {1 + ${tantPerU(m.valor('taeGarbi'), 4)}}/{1 + ${tantPerU(m.valor('inflacio'), 2)}} = ${tantPerU(100 + m.valor('interesReal'), 4)}`,
                blau: ['taeGarbi'],
            },
        ],
        final: {
            titol: 'Ja saps llegir l’oferta d’un préstec',
            text: 'Quan vegis l’anunci d’un préstec, busca-hi l’asterisc. A la lletra petita hi trobaràs els mesos, la comissió i la TAE.',
        },
    };

    // ── «I si…?»: es mou un nombre i les dues ofertes es tornen a calcular ─
    /** Una fila amb el mateix concepte a cada banc. */
    const fila = (nom, id, opcions) => ({ nom, nombres: deCadaBanc(id), ...opcions });
    const filaCapital = { nom: 'Import total del crèdit', nombres: BANCS.map(() => 'capital') };
    const totals = BANCS.map(({ clau, banc }) => ({ id: 'total' + clau, nom: banc }));
    /** Les dues corbes, amb el nom de cada banc on hi ha lloc. */
    const nomsDe = (id, on) => BANCS.map(({ clau, banc }, i) => ({ id: id + clau, nom: banc, on: on[i] }));
    const corbesDe = id => BANCS.map(({ clau, banc }, i) => ({ nom: banc, nombres: [id + clau], corba: i + 1 }));
    const mesosMestral = {
        nom: 'Mesos al Banc Mestral',
        unitat: 'mesos',
        min: 12,
        max: 84,
        pas: 6,
        inici: m => m.valor('mesosMestral'),
        canvia: mesos => ({ mesosMestral: mesos }),
    };
    const prova = {
        nom: 'I si acabes abans?',
        capcalera: {
            logo: 'banc',
            emissor: 'Dos bancs, dues ofertes',
            titol: 'Les ofertes, passades a net',
            detall: 'Préstec per a una moto',
        },
        full: [
            {
                tipus: 'parts',
                id: 'dibuixParts',
                titol: 'On van els teus diners',
                columnes: COLUMNES,
                barres: BANCS.map(({ clau, banc }) => ({
                    nom: banc,
                    parts: ['capital', 'interessos' + clau, 'comissio' + clau],
                })),
                files: [
                    { ...filaCapital, nom: 'Et deixen' },
                    fila('Interessos', 'interessos'),
                    fila('Comissió', 'comissio'),
                    fila('Total', 'total', { destaca: true }),
                ],
            },
            {
                tipus: 'taula',
                titol: 'El que surt gros a l’anunci',
                columnes: COLUMNES,
                files: [fila('Quota mensual', 'quota'), fila('TIN', 'tin')],
            },
            {
                tipus: 'taula',
                id: 'lletraPetita',
                titol: 'La lletra petita',
                columnes: COLUMNES,
                files: [fila('Durada', 'mesos'), fila('Comissió d’obertura', 'pctComissio'), fila('TAE', 'tae')],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaDeute',
                titol: 'El que deus, mes a mes',
                x: { id: 'mes', fins: 60, pas: 1, marques: [0, 12, 24, 36, 48, 60] },
                eix: 1500,
                corbes: nomsDe('deute', [40, 18]),
                files: [{ nom: 'Mesos que fa que pagues', nombres: ['mes'] }, ...corbesDe('deute')],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaValor',
                titol: 'El que val avui tot el que pagaràs',
                x: { id: 'rendibilitat', fins: 12, pas: 0.5, marques: [0, 2, 4, 6, 8, 10, 12] },
                eix: 500,
                corbes: nomsDe('valor', [2, 4]),
                files: [{ nom: 'El que et donen pels estalvis', nombres: ['rendibilitat'] }, ...corbesDe('valor')],
            },
        ],
        preguntes: [
            {
                text: 'Els dos préstecs no duren els mateixos mesos. Per comparar-los millor, posa 36 mesos al Banc Mestral, com al Banc Garbí.',
                ajuda: 'Aquestes són les mateixes ofertes, passades a net. Aquí pots canviar els nombres, i veuràs com canvien els totals.',
                mou: mesosMestral,
                fet: m => m.valor('mesosMestral') === m.valor('mesosGarbi'),
                fins: 36,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'El Banc Garbí encara et surt més a compte: pagaries {totalGarbi}. En canvi, al Banc Mestral pagaries {totalMestral}, perquè et cobra una comissió.',
            },
            {
                text: 'Baixa els mesos del Banc Mestral, fins que surti més barat que el Banc Garbí.',
                mou: mesosMestral,
                fet: m => m.valor('totalMestral') < m.valor('totalGarbi'),
                fins: 30,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Amb {mesosMestral}, pagues menys interessos, i el total baixa fins a {totalMestral}. A canvi, la quota de cada mes puja fins a {quotaMestral}.',
            },
            {
                text: 'Ja tens 2.000 € estalviats. Per tant, només has de demanar 4.000 € al banc. Quant et costa ara el préstec?',
                mou: {
                    nom: 'Diners que demanes',
                    unitat: '€',
                    decimals: 0,
                    min: 1000,
                    max: 10000,
                    pas: 500,
                    inici: m => m.valor('capital'),
                    canvia: capital => ({ capital }),
                },
                fet: m => m.valor('capital') === 4000,
                fins: 4000,
                resultats: [{ id: 'costGarbi', nom: 'Cost al Banc Garbí' }],
                mira: 'dibuixParts',
                perque: 'El préstec del Banc Garbí et costa {costGarbi}, en lloc de {abans}. Com menys diners demanes, menys interessos pagues.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Cada mes deus menys diners al Banc Mestral. Quin és el primer mes que ja deus la meitat, o menys?',
                mou: {
                    nom: 'Mesos que fa que pagues',
                    unitat: 'mesos',
                    min: 0,
                    max: 60,
                    pas: 1,
                    inici: m => m.valor('mes'),
                    canvia: mes => ({ mes }),
                    punt: true,
                },
                fet: primerCop('mes', -1, m => m.valor('deuteMestral') <= m.valor('capital') / 2),
                fins: 33,
                resultats: BANCS.map(({ clau, banc }) => ({ id: 'deute' + clau, nom: `Deus al ${banc}` })),
                mira: 'corbaDeute',
                perque: m =>
                    `És el mes ${m.valor('mes')}, i no el mes ${m.valor('mesosMestral') / 2}, que és la meitat del temps. Al principi, una part més gran de la quota són interessos. Per això el deute baixa més a poc a poc.`,
                formula: DEUTE,
            },
            {
                nivell: 2,
                text: 'Baixa el TIN del Banc Mestral, fins que en total no paguis més que al Banc Garbí.',
                mou: {
                    nom: 'TIN del Banc Mestral',
                    unitat: '%',
                    min: 0,
                    max: 10,
                    pas: 0.25,
                    inici: m => m.valor('tinMestral'),
                    canvia: tinMestral => ({ tinMestral }),
                },
                fet: primerCop('tinMestral', 0.25, m => m.valor('totalMestral') <= m.valor('totalGarbi')),
                fins: 3.25,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'El TIN hauria de ser d’un {tinMestral}, la meitat que ara. El Banc Mestral et cobra interessos durant 24 mesos més, i això pesa més que un TIN baix.',
                formula: m => `Total = n · {C · i}/{1 − (1 + i)^{−n}} + ${m.numero('comissioMestral')}`,
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Al Banc Mestral pagues {difQuotes} menys cada mes. Si estalvies aquests diners, quin interès t’han de donar perquè el Banc Mestral et surti més a compte?',
                mou: {
                    nom: 'El que et donen pels estalvis',
                    unitat: '%',
                    min: 0,
                    max: 12,
                    pas: 0.5,
                    inici: m => m.valor('rendibilitat'),
                    canvia: rendibilitat => ({ rendibilitat }),
                    punt: true,
                },
                fet: primerCop('rendibilitat', -0.5, m => m.valor('valorMestral') < m.valor('valorGarbi')),
                fins: 8.5,
                resultats: BANCS.map(({ clau, banc }) => ({ id: 'valor' + clau, nom: `Avui val, ${banc}` })),
                mira: 'corbaValor',
                perque: 'T’han de donar un {rendibilitat}. Cap banc no et donarà més interessos pels estalvis que els que et cobra per un préstec. Per tant, et surt més a compte el Banc Garbí.',
                formula: m => `V = ${m.numero('comissioMestral')} + ${valorAvui('Q', 'r', m.valor('mesosMestral'))}`,
            },
            {
                nivell: 3,
                text: 'Vols negociar la comissió amb el Banc Mestral. Baixa-la, fins que la seva TAE no sigui més alta que la TAE del Banc Garbí.',
                mou: {
                    nom: 'Comissió d’obertura',
                    unitat: '%',
                    min: 0,
                    max: 2.5,
                    pas: 0.1,
                    inici: m => m.valor('pctComissioMestral'),
                    canvia: pctComissioMestral => ({ pctComissioMestral }),
                },
                fet: primerCop('pctComissioMestral', 0.1, m => m.valor('taeMestral') <= m.valor('taeGarbi')),
                fins: 1.7,
                resultats: [
                    { id: 'taeMestral', nom: 'TAE del Banc Mestral' },
                    { id: 'totalMestral', nom: 'Total al Banc Mestral' },
                ],
                mira: 'lletraPetita',
                perque: 'Ara les dues TAE són gairebé iguals, però en total encara pagues {totalMestral}, en lloc de {totalGarbi}. La TAE diu què et costa cada any, i el préstec del Banc Mestral dura dos anys més.',
            },
        ],
        final: {
            titol: 'Ja saps per què un préstec surt car',
            text: 'El que et costa un préstec depèn dels diners que demanes, dels mesos, de l’interès i de la comissió. La quota sola no t’ho diu.',
        },
    };

    return { nom: 'Dues ofertes de préstec', grup: 'banc', nodes, investiga, practica, prova };
})();
