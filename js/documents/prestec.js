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
        { clau: 'Boira', banc: 'Banc de Boira', mesos: 60, tin: 6.5, comissio: 2.5 },
        { clau: 'Parc', banc: 'Banc del Parc', mesos: 36, tin: 7.25, comissio: 0 },
    ];
    const COLUMNES = BANCS.map(({ banc }) => banc);
    const deCadaBanc = id => BANCS.map(({ clau }) => id + clau);
    const opera = (nom, unitat, op, de) => ({ nom, unitat, op, de });

    const nodes = {
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 6000,
            que: 'Els diners que et deixen. Els hauràs de tornar tots.',
        },
        ...perCada(BANCS, banc => Credits.nodes({ ...banc, compara: 'amb el de l’altre banc' })),
        diferencia: {
            nom: 'Diferència entre els dos bancs',
            unitat: '€',
            op: 'resta',
            de: deCadaBanc('total'),
        },

        // ── Què hi ha dins d'una quota ─────────────────────────────────────
        interessosPrimer: opera('Interessos del primer mes', '€', 'interessosMes', ['capital', 'tinBoira']),
        partInteressos: {
            ...opera('Part de la quota que són interessos', '%', 'proporcio', ['interessosPrimer', 'quotaBoira']),
            decimals: 1,
        },

        // ── El mateix préstec amb uns altres mesos o una altra quota ───────
        quotaPetita: { nom: 'El que podries pagar cada mes', unitat: '€', decimals: 0, valor: 150 },
        mesosPetita: opera('Mesos que hi estaries', 'mesos', 'mesosFinsAcabar', ['capital', 'tinParc', 'quotaPetita']),
        mesosDeMes: opera('Mesos de més', 'mesos', 'resta', ['mesosPetita', 'mesosParc']),
        mesosLlarg: { nom: 'Uns altres mesos', unitat: 'mesos', valor: 48 },
        quotaLlarga: opera('La quota, amb més mesos', '€', 'quota', ['capital', 'tinParc', 'mesosLlarg']),
        quotaMenys: opera('El que pagaries de menys cada mes', '€', 'resta', ['quotaParc', 'quotaLlarga']),
        totalLlarg: opera('Total, amb més mesos', '€', 'producte', ['quotaLlarga', 'mesosLlarg']),
        totalMes: opera('El que pagaries de més, en total', '€', 'resta', ['totalLlarg', 'totalParc']),

        // ── Pagar abans d'hora ─────────────────────────────────────────────
        avanc: { nom: 'El que hi poses de més cada mes', unitat: '€', decimals: 0, valor: 50 },
        quotaAvanc: opera('Quota, amb el que hi afegeixes', '€', 'suma', ['quotaParc', 'avanc']),
        mesosAvanc: opera('Mesos, si hi poses més diners', 'mesos', 'mesosFinsAcabar', [
            'capital',
            'tinParc',
            'quotaAvanc',
        ]),
        mesosMenys: opera('Mesos que t’estalvies', 'mesos', 'resta', ['mesosParc', 'mesosAvanc']),
        totalAvanc: opera('Total, si hi poses més diners', '€', 'totalFinsAcabar', [
            'capital',
            'tinParc',
            'quotaAvanc',
        ]),
        estalviAvanc: opera('El que t’estalvies', '€', 'resta', ['totalParc', 'totalAvanc']),
        pctAnticipat: { nom: 'Comissió per pagar abans d’hora', unitat: '%', decimals: 0, valor: 1 },
        mesosPagats: { nom: 'Mesos que ja has pagat', unitat: 'mesos', valor: 24 },
        mesosFalten: opera('Mesos que et falten', 'mesos', 'resta', ['mesosBoira', 'mesosPagats']),
        deutePagats: opera('El que deus aquell dia', '€', 'deutePendent', [
            'capital',
            'tinBoira',
            'quotaBoira',
            'mesosPagats',
        ]),
        comissioAnticipat: opera('Comissió per acabar abans', '€', 'percentatge', ['pctAnticipat', 'deutePagats']),
        cancella: opera('El que costa acabar aquell dia', '€', 'suma', ['deutePagats', 'comissioAnticipat']),
        quotesFalten: opera('Quotes que et falten', '€', 'producte', ['quotaBoira', 'mesosFalten']),
        interessosFalten: opera('Interessos que et falten', '€', 'resta', ['quotesFalten', 'deutePagats']),

        // ── La lletra petita ───────────────────────────────────────────────
        assegurancaMes: { nom: 'Assegurança, cada mes', unitat: '€', valor: 6.9 },
        asseguranca: opera('Assegurança, en total', '€', 'producte', ['assegurancaMes', 'mesosBoira']),
        totalAssegurat: opera('Total, amb l’assegurança', '€', 'suma', ['totalBoira', 'asseguranca']),
        taeAssegurada: opera('TAE, amb l’assegurança', '%', 'taeAmbDespeses', [
            'capital',
            'comissioBoira',
            'assegurancaMes',
            'quotaBoira',
            'mesosBoira',
        ]),

        // ── El temps: el deute mes a mes i el que valen avui els diners de demà
        mes: { nom: 'Mesos que fa que pagues', unitat: 'mesos', valor: 0 },
        inflacio: { nom: 'El que pugen els preus', unitat: '%', decimals: 0, valor: 3 },
        interesReal: opera('Interès real', '%', 'real', ['taeParc', 'inflacio']),
        rendibilitat: { nom: 'El que et donen pels estalvis', unitat: '%', valor: 0 },
        difQuotes: opera('Diferència entre les dues quotes', '€', 'resta', ['quotaParc', 'quotaBoira']),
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
    const anys = id => m => `{${id}} són ${m.valor(id) / 12} anys.`;

    // ── Les fórmules, amb lletres o amb els nombres dels papers ────────────
    const QUOTA = 'Q = {C · i}/{1 − (1 + i)^{−n}}';
    const LLETRES = 'Q és la quota; C, els diners que et deixen; n, els mesos, i la i és l’interès d’un mes.';
    /** Un tant per cent en tant per u: 6,5 → «0,065». */
    const perU = (x, decimals) => Format.numero(x / 100, { decimals });
    /** Tot el que es paga, portat a avui: cada quota val menys com més lluny és. */
    const valorAvui = (quota, taxa, mesos) =>
        `{${quota}}/{(1 + ${taxa})^{1/12}} + … + {${quota}}/{(1 + ${taxa})^{${mesos}/12}}`;
    /** Quants mesos caldrien, amb decimals, si la quota fos una altra. */
    function mesosExactes(m) {
        const [capital, i, quota] = [m.valor('capital'), m.valor('tinParc') / 1200, m.valor('quotaPetita')];
        return Format.numero(-Math.log(1 - (capital * i) / quota) / Math.log(1 + i), { decimals: 1 });
    }

    const investiga = {
        obre: {
            titol: 'Vols una moto i no tens els diners',
            text: 'Dos bancs te’ls deixen. Entre els dos papers hi ha més de {nombres} nombres, però en {passos} preguntes sabràs quin et surt més barat.',
            accio: 'Investiguem-los',
        },
        preguntes: [
            {
                text: 'A primera vista, quina oferta triaries?',
                vota: COLUMNES,
                mira: 'tot',
                perque: 'D’acord. Ara mirarem els dos papers de prop i, al final, veuràs si l’has encertada.',
            },
            {
                text: 'Quants mesos hauries d’estar pagant al Banc de Boira?',
                toca: ['mesosBoira'],
                mira: 'producteBoira',
                pista: 'Busca quant dura el contracte.',
                perque: m => `${anys('mesosBoira')(m)} La quota és petita, però la pagaries moltes vegades.`,
            },
            {
                text: 'I al Banc del Parc, quants mesos?',
                toca: ['mesosParc'],
                mira: 'producteParc',
                pista: 'El formulari és el mateix: busca la mateixa línia.',
                perque: m => `${anys('mesosParc')(m)} La quota és més alta, però acabaries molt abans.`,
            },
            {
                text: 'Al final, quant hauries pagat al Banc de Boira, amb tot inclòs?',
                toca: ['totalBoira'],
                mira: 'producteBoira',
                pista: 'Han de ser totes les quotes i també la comissió.',
                perque: 'Hauries pagat {totalBoira}. Com que et deixen {capital}, la resta és el que et costa el préstec.',
                blau: ['capital'],
            },
            {
                text: 'I al Banc del Parc, amb tot inclòs?',
                toca: ['totalParc', 'quotesParc'],
                mira: 'producteParc',
                pista: 'És a la mateixa línia que al paper de l’altre banc.',
                perque: 'Hauries pagat {totalParc}: són {diferencia} menys, encara que la quota sigui més alta.',
                apunts,
            },
            {
                text: 'Què et cobra el Banc de Boira només per obrir el préstec?',
                toca: ['comissioBoira'],
                mira: 'despesesBoira',
                pista: 'És un tant per cent dels diners que et deixen, i es paga un sol cop.',
                perque: 'La comissió d’obertura: {comissioBoira}. El Banc del Parc no en cobra.',
            },
            {
                text: 'El TIN i la TAE són dos tipus d’interès. Quin dels dos compta també la comissió?',
                toca: ['taeBoira'],
                mira: 'despesesBoira',
                pista: 'Si compta més coses, ha de ser més alt.',
                perque: 'La TAE: {taeBoira}. La del Banc del Parc és més baixa, {taeParc}, encara que el seu TIN sigui més alt. Per comparar, mira la TAE.',
                blau: ['tinBoira', 'comissioBoira'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'El primer mes, quin tant per cent de la quota del Banc de Boira són interessos?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('partInteressos'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'quadreBoira',
                pista: 'Primer busca quants euros són: surten al quadre d’amortització.',
                perque: 'Un {partInteressos}: {interessosPrimer} de {quotaBoira}. Cada mes en són menys, perquè cada mes deus menys diners.',
                formula: m =>
                    `{C · i}/{Q} = {${m.numero('capital')} · ${perU(m.valor('tinBoira'), 3)}/12}/{${m.numero('quotaBoira')}} = ${perU(m.valor('partInteressos'), 3)}`,
                blau: ['mes1Boira'],
            },
            {
                nivell: 2,
                text: 'Saps el que devies el mes passat. Com trobes el que deus ara?',
                tria: [
                    'Sumes els interessos i restes la quota',
                    'Restes la quota i sumes els interessos del que queda',
                    'Restes la quota i prou',
                ],
                mira: 'full1',
                mostra: 'quadreBoira',
                pista: 'Prova-ho amb el quadre d’amortització: passa del mes 1 al mes 2.',
                perque: 'És una successió recurrent: cada terme surt de l’anterior. El deute creix un dotzè del TIN i després baixa una quota.',
                formula: m => {
                    const [abans, ara] = [1, 2].map(mes => m.amb({ mes }).numero('deuteBoira'));
                    return [
                        'D_{n + 1} = D_{n} · (1 + i) − Q',
                        `${ara} = ${abans} · (1 + ${perU(m.valor('tinBoira'), 3)}/12) − ${m.numero('quotaBoira')}`,
                    ];
                },
                blau: ['mes1Boira', 'mes2Boira'],
            },
            {
                nivell: 2,
                text: 'Al Banc del Parc, si cada mes només poguessis pagar {quotaPetita}, quants mesos hi estaries?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => m.valor('mesosPetita'),
                unitat: 'mesos',
                mira: 'full2',
                mostra: ['producteParc', 'despesesParc'],
                pista: 'Primer, la i: és el TIN dividit per 12.',
                perque: m =>
                    `Surt ${mesosExactes(m)}, i per tant {mesosPetita}: {mesosDeMes} més que ara. Per aïllar un exponent calen logaritmes.`,
                formula: m => `n = −{log (1 − C · i / Q)}/{log (1 + i)} = ${mesosExactes(m)}`,
                blau: ['capital', 'tinParc'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El Banc de Boira també t’ofereix una assegurança. Si la vols, quant hauràs pagat en total?',
                escriu: m => m.valor('totalAssegurat'),
                unitat: '€',
                mira: 'tot',
                mostra: 'extraBoira',
                pista: 'És una casella petita del seu paper. Mira quant val cada mes.',
                perque: '{totalAssegurat}: són {asseguranca} més. Com que no és obligatòria, la TAE del paper no la compta. Amb l’assegurança, passaria d’un {taeBoira} a un {taeAssegurada}.',
                font: 'Llei 16/2011, article 6: la TAE només compta les assegurances obligatòries.',
                blau: ['assegurancaMes'],
            },
            {
                nivell: 3,
                text: 'Què vol dir, exactament, la TAE d’un préstec?',
                tria: [
                    'L’interès anual amb què tot el que pagues, portat a avui, val el que reps',
                    'El que pagues de més, dividit pels diners que et deixen',
                    'El TIN, més el tant per cent de comissió',
                ],
                mira: 'tot',
                mostra: 'despesesBoira',
                pista: 'Prova-ho amb el Banc de Boira: {tinBoira} més {pctComissioBoira} no fan {taeBoira}.',
                perque: 'Un euro d’aquí a un any val menys que un d’avui, i la TAE diu quant menys. Per això serveix per comparar préstecs.',
                formula: m =>
                    `${m.numero('capital')} − ${m.numero('comissioBoira')} = ${valorAvui(m.numero('quotaBoira'), 'TAE', m.valor('mesosBoira'))}`,
                font: 'Llei 16/2011, annex I.',
                blau: ['taeBoira'],
            },
            {
                nivell: 3,
                text: 'Al Banc del Parc, cada mes hi poses {avanc} més que la quota. Quants mesos abans acabes?',
                ajuda: 'Ho pots fer amb un full de càlcul: una fila per a cada mes.',
                escriu: m => m.valor('mesosMenys'),
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'dretsParc',
                pista: 'A cada fila, el que deus: el d’abans, més un dotzè del TIN, menys la quota i els {avanc}.',
                perque: '{mesosMenys} abans: acabes en {mesosAvanc} i t’estalvies {estalviAvanc}. En aquest banc, avançar diners és gratis; a l’altre et cobren un {pctAnticipat} del que avances.',
                formula: m => `D_{n + 1} = D_{n} · (1 + i) − (Q + ${m.numero('avanc')})`,
                blau: ['anticipatParc'],
            },
        ],
        final: {
            titol: 'La més barata és la del Banc del Parc',
            text: {
                'Banc de Boira':
                    'Havies triat l’altra: per això l’anunci ensenya la quota en gros. Si cada mes pots pagar {quotaParc}, aquesta et surt més barata. Mira sempre els mesos, l’import total i la TAE.',
                'Banc del Parc':
                    'L’havies encertada! Si cada mes pots pagar {quotaParc}, és la que et surt més barata. Mira sempre els mesos, l’import total i la TAE.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'quotesBoira',
                mira: 'producteBoira',
                pista: 'Totes les quotes són iguals: multiplica la quota pels mesos.',
            },
            {
                text: 'El Banc de Boira té el TIN més baix, però la TAE més alta. Per què?',
                tria: [
                    'Perquè la TAE també compta la comissió',
                    'Perquè la seva quota és més petita',
                    'Perquè el TIN és per mes i la TAE, per any',
                ],
                mira: 'despesesBoira',
                pista: 'Què et cobra el Banc de Boira que el Banc del Parc no et cobra?',
                perque: 'La comissió fa més car el préstec, i això es veu a la TAE però no al TIN.',
                blau: ['tinBoira', 'comissioBoira'],
                groc: ['taeBoira'],
            },
            {
                falta: 'comissioBoira',
                mira: ['producteBoira', 'despesesBoira'],
                pista: m => `És el ${m.text('pctComissioBoira')} dels diners que et deixen.`,
            },
            {
                text: 'Has signat amb el Banc de Boira i l’endemà te’n penedeixes. Quants dies tens per fer-te enrere?',
                toca: ['desistimentBoira'],
                mira: 'full1',
                pista: 'Als papers, fer-se enrere es diu «desistir», i és un dels teus drets.',
                perque: 'En tens 14, i no has de donar cap explicació. No és cap favor del banc: ho diu la llei.',
            },
            {
                falta: 'interessosParc',
                mira: ['producteParc', 'despesesParc'],
                pista: 'De tot el que pagues amb les quotes, resta els diners que et deixen.',
            },
            {
                text: 'D’aquí a un any podries tornar tots els diners de cop. Al Banc de Boira, te’n cobrarien res?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['anticipatBoira'],
                mira: 'dretsBoira',
                pista: 'Tornar els diners abans d’hora és una devolució anticipada.',
                perque: 'Te’n cobrarien un 1 % dels diners que tornessis. Al Banc del Parc, res.',
            },
            {
                text: '«Mòbil nou, només 29 € al mes!» Què has de preguntar primer?',
                tria: [
                    'Quants mesos són i quina és la TAE',
                    'Si la quota pot ser encara més petita',
                    'Quin dia del mes es cobra la quota',
                ],
                mira: 'anunciBoira',
                pista: 'Si només saps la quota, pots calcular quant pagaràs en total?',
                perque: 'Una quota petita durant molts mesos pot sortir molt cara. És el mateix que feia l’anunci de la moto.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Quina quota hi hauria al Banc del Parc si hi estiguessis {mesosLlarg}?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => m.valor('quotaLlarga'),
                unitat: '€',
                mira: 'full2',
                mostra: ['producteParc', 'despesesParc'],
                pista: 'Primer, la i: és el TIN dividit per 12. No l’arrodoneixis fins al final.',
                perque: '{quotaLlarga}: cada mes pagaries {quotaMenys} menys. Però en total pagaries {totalMes} més, perquè tindries els diners més temps.',
                formula: m => {
                    const i = perU(m.valor('tinParc') / 12, 6);
                    return `Q = {${m.numero('capital')} · ${i}}/{1 − (1 + ${i})^{−${m.valor('mesosLlarg')}}} = ${m.numero('quotaLlarga')}`;
                },
                blau: ['capital', 'tinParc'],
            },
            {
                nivell: 2,
                text: 'Com més tard pagues les quotes, menys valen avui. Quina progressió formen?',
                ajuda: 'El que val avui cada una, per ordre:',
                dada: '{Q}/{1 + i} ,  {Q}/{(1 + i)^{2}} ,  {Q}/{(1 + i)^{3}} , …',
                tria: ['Geomètrica, de raó 1/(1 + i)', 'Geomètrica, de raó 1 + i', 'Aritmètica, de diferència −i'],
                mira: 'full1',
                mostra: 'producteBoira',
                pista: 'Divideix cada terme pel d’abans.',
                perque: 'Cada una és l’anterior dividida per 1 + i. Totes sumades han de valer els diners que et deixen: d’aquí surt la fórmula de la quota.',
                formula: ['C = Q · (v + v^{2} + … + v^{n}), amb v = {1}/{1 + i}', QUOTA],
                blau: ['capital', 'quotaBoira', 'mesosBoira'],
            },
            {
                nivell: 2,
                falta: 'taeParc',
                ajuda: 'La TAE. Com que no hi ha comissió, surt només del TIN: l’interès d’un mes, acumulat 12 vegades.',
                mira: 'full2',
                mostra: 'despesesParc',
                pista: 'Primer, l’interès d’un mes: {tinParc} dividit per 12.',
                perque: 'Un {taeParc}: una mica més que el TIN, encara que no hi hagi cap comissió.',
                formula: m =>
                    `TAE = (1 + {${perU(m.valor('tinParc'), 4)}}/{12})^{12} − 1 = ${perU(m.valor('taeParc'), 4)}`,
                blau: ['tinParc'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Quan ja has pagat {mesosPagats}, vols tornar de cop tot el que et falta al Banc de Boira. Quant has de pagar?',
                escriu: m => m.valor('cancella'),
                unitat: '€',
                mira: 'tot',
                mostra: 'quadreBoira',
                pista: 'Primer, el que encara deus aquell dia: surt al quadre d’amortització.',
                perque: '{cancella}: en deus {deutePagats} i et cobren {comissioAnticipat} per acabar abans d’hora. Però t’estalvies {interessosFalten} d’interessos.',
                blau: ['mes24Boira'],
            },
            {
                nivell: 3,
                text: 'La carta del Banc de Boira diu que el préstec ja està «preaprovat». I\u00a0la lletra petita, què diu?',
                tria: [
                    'Que encara t’han de dir que sí',
                    'Que ja te l’han concedit',
                    'Que, si no signes aquesta setmana, el perds',
                ],
                mira: 'tot',
                mostra: 'asteriscBoira',
                pista: 'Busca on porta l’asterisc de l’anunci.',
                perque: 'Diu que l’oferta està «subjecta a l’aprovació del banc». I no cal córrer: el mateix paper diu que val 30 dies.',
            },
            {
                nivell: 3,
                text: 'Si els preus pugen un {inflacio} cada any, quin interès real pagues al Banc del Parc?',
                ajuda: 'Amb dos decimals. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('interesReal'),
                unitat: '%',
                mira: 'tot',
                mostra: 'despesesParc',
                pista: m =>
                    `Al cap d’un any, per cada 100 € en tornes ${Format.numero(100 + m.valor('taeParc'), { decimals: 2 })}. Quant valen, als preus d’avui?`,
                perque: 'Un {interesReal}. No es resten: es divideixen. Quan hi ha inflació, els euros que tornes valen menys que els que et van deixar, i el deute pesa menys.',
                formula: m =>
                    `1 + r = {1 + ${perU(m.valor('taeParc'), 4)}}/{1 + ${perU(m.valor('inflacio'), 2)}} = ${perU(100 + m.valor('interesReal'), 4)}`,
                blau: ['taeParc'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Quan vegis l’anunci d’un préstec, busca-hi l’asterisc: porta als mesos, a la comissió i a la TAE.',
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
    /** Que passi `prova` ara i, si es fa un `pas` enrere amb el mando, encara no. */
    const primer = (id, pas, prova) => m => prova(m) && !prova(m.amb({ [id]: m.valor(id) + pas }));
    const mesosBoira = {
        nom: 'Mesos al Banc de Boira',
        unitat: 'mesos',
        min: 12,
        max: 84,
        pas: 6,
        inici: m => m.valor('mesosBoira'),
        canvia: mesos => ({ mesosBoira: mesos }),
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
                text: 'Perquè la comparació sigui justa, posa els mateixos mesos als dos bancs: 36.',
                ajuda: 'Són les mateixes ofertes, passades a net: aquí els nombres es poden canviar.',
                mou: mesosBoira,
                fet: m => m.valor('mesosBoira') === m.valor('mesosParc'),
                fins: 36,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'El Banc del Parc encara surt més barat: {totalParc} contra {totalBoira}. És per la comissió de l’altre.',
            },
            {
                text: 'Baixa els mesos del Banc de Boira fins que surti més barat que l’altre.',
                mou: mesosBoira,
                fet: m => m.valor('totalBoira') < m.valor('totalParc'),
                fins: 30,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Amb {mesosBoira} pagues menys interessos, i el total baixa a {totalBoira}. A canvi, la quota puja a {quotaBoira}.',
            },
            {
                text: 'Tens 2.000 € estalviats. Demana’n només 4.000: quant et costa ara el préstec?',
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
                resultats: [{ id: 'costParc', nom: 'Cost al Banc del Parc' }],
                mira: 'dibuixParts',
                perque: 'Al Banc del Parc et costa {costParc} en comptes de {abans}. Com menys demanes, menys interessos pagues.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Al Banc de Boira, quin és el primer mes que deus la meitat o menys?',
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
                fet: primer('mes', -1, m => m.valor('deuteBoira') <= m.valor('capital') / 2),
                fins: 33,
                resultats: BANCS.map(({ clau, banc }) => ({ id: 'deute' + clau, nom: `Deus al ${banc}` })),
                mira: 'corbaDeute',
                perque: m =>
                    `El ${m.valor('mes')}, i no el ${m.valor('mesosBoira') / 2}, que és la meitat del temps. Al principi, cada quota porta més interessos, i el deute baixa més a poc a poc.`,
                formula: 'D_{n} = C · (1 + i)^{n} − Q · {(1 + i)^{n} − 1}/{i}',
            },
            {
                nivell: 2,
                text: 'Baixa el TIN del Banc de Boira fins que, en total, no paguis més que a l’altre.',
                mou: {
                    nom: 'TIN del Banc de Boira',
                    unitat: '%',
                    min: 0,
                    max: 10,
                    pas: 0.25,
                    inici: m => m.valor('tinBoira'),
                    canvia: tinBoira => ({ tinBoira }),
                },
                fet: primer('tinBoira', 0.25, m => m.valor('totalBoira') <= m.valor('totalParc')),
                fins: 3.25,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Un {tinBoira}, la meitat que ara: 24 mesos més d’interessos pesen més que un tipus baix.',
                formula: m => `Total = n · {C · i}/{1 − (1 + i)^{−n}} + ${m.numero('comissioBoira')}`,
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Al Banc de Boira pagues {difQuotes} menys cada mes. Si els estalvies, a partir de quin interès et convé?',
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
                fet: primer('rendibilitat', -0.5, m => m.valor('valorBoira') < m.valor('valorParc')),
                fins: 8.5,
                resultats: BANCS.map(({ clau, banc }) => ({ id: 'valor' + clau, nom: `Avui val, ${banc}` })),
                mira: 'corbaValor',
                perque: 'Un {rendibilitat}. Cap banc no et donarà pels estalvis més del que et cobra pel préstec: et convé el del Parc.',
                formula: m => `V = ${m.numero('comissioBoira')} + ${valorAvui('Q', 'r', m.valor('mesosBoira'))}`,
            },
            {
                nivell: 3,
                text: 'Negocia la comissió del Banc de Boira fins que la seva TAE no passi de la de l’altre.',
                mou: {
                    nom: 'Comissió d’obertura',
                    unitat: '%',
                    min: 0,
                    max: 2.5,
                    pas: 0.1,
                    inici: m => m.valor('pctComissioBoira'),
                    canvia: pctComissioBoira => ({ pctComissioBoira }),
                },
                fet: primer('pctComissioBoira', 0.1, m => m.valor('taeBoira') <= m.valor('taeParc')),
                fins: 1.7,
                resultats: [
                    { id: 'taeBoira', nom: 'TAE del Banc de Boira' },
                    { id: 'totalBoira', nom: 'Total al Banc de Boira' },
                ],
                mira: 'lletraPetita',
                perque: 'Les TAE queden igualades, però en total encara pagues {totalBoira} contra {totalParc}. La TAE diu què val cada any de préstec, i aquest dura dos anys més.',
            },
        ],
        final: {
            titol: 'Ja saps què fa car un préstec',
            text: 'Els diners que demanes, els mesos, l’interès i la comissió. La quota sola no ho diu.',
        },
    };

    return { nom: 'Dues ofertes de préstec', grup: 'banc', nodes, investiga, practica, prova };
})();
