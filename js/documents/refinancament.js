/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/refinancament.js
 * ROL: Tres deutes (el cotxe, els mobles i la targeta) i una financera que els vol
 *      ajuntar en un de sol: la quota baixa a menys de la meitat, però es paga durant
 *      8 anys en comptes de 3, i surt molt més car. L'empresa i l'oferta són inventades,
 *      amb interessos com els de finals de 2026.
 *      A Batxillerat, el que es paga cada mes i el que es porta pagat com a funcions; a la
 *      universitat, l'ordre dels deutes, el que valdran els diners i com fer-ho amb seny.
 * DEPENDÈNCIES: js/documents/documents.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.refinancament = (() => {
    const DEUTES = [
        { clau: 'Cotxe', de: 'del cotxe', deute: 8400, tin: 6.95, mesos: 36 },
        { clau: 'Mobles', de: 'dels mobles', deute: 2700, tin: 8.5, mesos: 18 },
        { clau: 'Targeta', de: 'de la targeta', deute: 2100, tin: 19.92, mesos: 24 },
    ];
    const deCadaDeute = id => DEUTES.map(({ clau }) => id + clau);

    const nodes = {
        ...perCada(DEUTES, ({ clau, de, deute, tin, mesos }) => ({
            [`deute${clau}`]: { nom: `El que deus ${de}`, unitat: '€', decimals: 0, valor: deute },
            [`tin${clau}`]: { nom: `Interès ${de}`, unitat: '%', valor: tin },
            [`mesos${clau}`]: { nom: `Mesos que queden ${de}`, unitat: 'mesos', valor: mesos },
            [`quota${clau}`]: {
                nom: `Quota ${de}`,
                unitat: '€',
                op: 'quota',
                de: [`deute${clau}`, `tin${clau}`, `mesos${clau}`],
            },
            [`falta${clau}`]: {
                nom: `Falta per pagar ${de}`,
                unitat: '€',
                op: 'producte',
                de: [`quota${clau}`, `mesos${clau}`],
            },
        })),
        quotaAra: {
            nom: 'El que pagues ara cada mes',
            unitat: '€',
            op: 'suma',
            de: deCadaDeute('quota'),
            que: 'Les tres quotes juntes. Quan acabis de pagar els mobles, baixarà; quan acabis la targeta, encara més.',
        },
        faltaAra: { nom: 'Et falta per pagar, ara', unitat: '€', op: 'suma', de: deCadaDeute('falta') },
        // El préstec nou: el que cal per pagar els tres deutes de cop
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            op: 'suma',
            de: deCadaDeute('deute'),
            que: 'El que encara deus dels tres deutes, sense els interessos que falten. És el que et deixarien per pagar-los de cop.',
        },
        ...Credits.nodes({
            clau: 'Nou',
            mesos: 96,
            tin: 9.5,
            comissio: 3,
            compara: 'amb el que et falta per pagar ara',
        }),
        estalviMes: {
            nom: 'El que pagues de menys cada mes',
            unitat: '€',
            op: 'resta',
            de: ['quotaAra', 'quotaNou'],
            que: 'És veritat, però només el primer any i mig: després, sense canviar res, ja pagaries menys. I aquí no diu fins quan pagaries.',
        },
        interessosAra: { nom: 'Interessos que et falten, ara', unitat: '€', op: 'resta', de: ['faltaAra', 'capital'] },
        diferencia: {
            nom: 'El que pagues de més si ho ajuntes',
            unitat: '€',
            op: 'resta',
            de: ['totalNou', 'faltaAra'],
        },

        // ── L'interès d'ara, amb els tres deutes junts ─────────────────────
        tinMitja: opera('Interès mitjà dels tres deutes', '%', 'mitjanaPonderada', [
            'tinCotxe',
            'deuteCotxe',
            'tinMobles',
            'deuteMobles',
            'tinTargeta',
            'deuteTargeta',
        ]),

        // ── El que es porta pagat, mes a mes, amb cada camí ────────────────
        mes: { nom: 'Mesos que fa que pagues', unitat: 'mesos', valor: 0 },
        ...perCada(DEUTES, ({ clau, de }) => ({
            [`pagats${clau}`]: opera(`Quotes pagades ${de}`, 'mesos', 'finsA', ['mes', `mesos${clau}`]),
            [`pagat${clau}`]: opera(`El que has pagat ${de}`, '€', 'producte', [`quota${clau}`, `pagats${clau}`]),
        })),
        pagatAra: opera('El que has pagat, sense ajuntar res', '€', 'suma', deCadaDeute('pagat')),
        pagatsNou: opera('Quotes pagades del préstec nou', 'mesos', 'finsA', ['mes', 'mesosNou']),
        pagatQuotes: opera('Quotes del préstec nou, sumades', '€', 'producte', ['quotaNou', 'pagatsNou']),
        pagatNou: opera('El que has pagat, amb tot junt', '€', 'suma', ['comissioNou', 'pagatQuotes']),
        avantatge: opera('El que has pagat de menys', '€', 'resta', ['pagatAra', 'pagatNou']),

        // ── El que valen avui els diners que es pagaran ────────────────────
        inflacio: { nom: 'El que pugen els preus cada any', unitat: '%', decimals: 0, valor: 3 },
        res: { nom: 'El que pagues avui', unitat: '€', valor: 0 },
        ...perCada(DEUTES, ({ clau, de }) => ({
            [`valor${clau}`]: opera(`El que val avui el que falta ${de}`, '€', 'valorAvui', [
                'res',
                `quota${clau}`,
                `mesos${clau}`,
                'inflacio',
            ]),
        })),
        valorAra: opera('El que val avui el que falta, sense ajuntar res', '€', 'suma', deCadaDeute('valor'), {
            decimals: 0,
        }),
        valorNou: opera(
            'El que val avui el préstec nou',
            '€',
            'valorAvui',
            ['comissioNou', 'quotaNou', 'mesosNou', 'inflacio'],
            { decimals: 0 }
        ),
    };

    // ── Els mateixos càlculs, amb uns altres nombres ───────────────────────
    const { QUOTA, DEUTE, LLETRES, llei } = Credits;
    const { mesosFinsAcabar, totalFinsAcabar, quota } = Operacions;
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const sencer = x => Format.numero(x, {});
    const TRES_ANYS = 36; // mesos: el que dura el deute més llarg d'ara
    /** Els esglaons del que es paga cada mes, si no s'ajunta res: [mesos, quota]. */
    const esglaons = m => {
        const talls = ['Mobles', 'Targeta', 'Cotxe'].map(clau => [m.valor(`mesos${clau}`), m.valor(`quota${clau}`)]);
        return talls.map(([fins], i) => [
            fins - (talls[i - 1]?.[0] ?? 0),
            talls.slice(i).reduce((total, [, cadaMes]) => total + cadaMes, 0),
        ]);
    };
    const AJUNTAR_DOS = { mesos: 24, comissio: 0.03 }; // els mobles i la targeta, i prou
    const nomesDos = m => {
        const capital = m.valor('deuteMobles') + m.valor('deuteTargeta');
        const cadaMes = quota.calcula(capital, m.valor('tinNou'), AJUNTAR_DOS.mesos);
        return {
            cadaMes,
            total: cadaMes * AJUNTAR_DOS.mesos,
            ara: m.valor('faltaMobles') + m.valor('faltaTargeta'),
            comissio: capital * AJUNTAR_DOS.comissio,
        };
    };
    const [CANCELAR, DE_MES] = [1, 100]; // % de comissió i € de més cada mes
    const mesLaTargeta = m => {
        const dades = [m.valor('deuteTargeta'), m.valor('tinTargeta'), m.valor('quotaTargeta') + DE_MES];
        return {
            mesos: mesosFinsAcabar.calcula(...dades),
            estalvia: m.valor('faltaTargeta') - totalFinsAcabar.calcula(...dades),
        };
    };

    /** Els dos camins, a la pissarra i de costat. */
    const apunts = {
        columnes: ['Com ara', 'Tot junt'],
        files: [
            ['Cada mes', 'quotaAra', 'quotaNou'],
            ['Durant', 'mesosCotxe', 'mesosNou'],
            ['En total', 'faltaAra', 'totalNou'],
        ],
    };

    const investiga = {
        obre: {
            titol: 'Tres deutes i una oferta',
            text: 'Encara pagues el cotxe, els mobles i la targeta. Una empresa et proposa ajuntar-ho tot en un sol préstec i pagar molt menys cada mes. En {passos} preguntes sabràs si hi surts guanyant.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'A primera vista, què faries?',
                vota: ['Ajuntar-los', 'Deixar-ho com està'],
                mira: 'tot',
                perque: 'D’acord. Ara mirarem els dos papers de prop i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'Ara mateix, quant pagues cada mes pels tres deutes?',
                toca: ['quotaAra'],
                mira: 'deutes',
                pista: 'És la suma de les tres quotes.',
                perque: 'Pagues {quotaAra}: són les tres quotes juntes. Amb l’oferta, en pagaries una de sola, de {quotaNou}.',
                blau: ['quotaCotxe', 'quotaMobles', 'quotaTargeta'],
            },
            {
                text: 'Si no canvies res, quants mesos et falten per acabar de pagar el cotxe?',
                toca: ['mesosCotxe'],
                mira: 'deutes',
                pista: 'Mira la línia del cotxe, a la columna «Queden».',
                perque: 'Et falten {mesosCotxe}, 3 anys. Els mobles i la targeta s’acaben abans: d’aquí a 3 anys no deuries res a ningú.',
            },
            {
                text: 'I amb el préstec nou, quants mesos estaries pagant?',
                toca: ['mesosNou'],
                mira: 'producteNou',
                pista: 'Busca quant dura el contracte.',
                perque: 'Són {mesosNou}, 8 anys. Per això la quota és tan petita: el mateix deute es reparteix entre molts més mesos.',
                blau: ['quotaNou'],
            },
            {
                text: 'Al final, quant hauries pagat pel préstec nou, amb tot inclòs?',
                toca: ['totalNou'],
                mira: 'producteNou',
                pista: 'Han de ser totes les quotes i també la comissió.',
                perque: 'Hauries pagat {totalNou}, per un deute de {capital}. Ara falta saber quant pagaries si ho deixessis com està.',
                blau: ['capital'],
            },
            {
                text: 'Dels mobles, et queden {mesosMobles}, a {quotaMobles} cada mes. Quant et falta per pagar?',
                ajuda: 'El paper no ho diu: s’ha de calcular.',
                escriu: m => m.valor('faltaMobles'),
                unitat: '€',
                mira: 'deutes',
                pista: 'Multiplica la quota pels mesos que queden.',
                perque: 'Et falten {faltaMobles}. Si fas el mateix amb els altres dos i ho sumes, són {faltaAra}: molt menys que el préstec nou.',
                blau: ['quotaMobles', 'mesosMobles'],
                apunts,
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Et diuen que un {tinNou} és molt menys que el que cobra la targeta. Però, de mitjana, quin interès pagues ara pels tres deutes junts?',
                escriu: m => m.valor('tinMitja'),
                unitat: '%',
                mira: 'full1',
                mostra: 'deutes',
                pista: 'No tots pesen igual: del cotxe deus quatre vegades el que deus de la targeta.',
                perque: 'Un {resposta}, amb una mitjana ponderada pel que deus de cada un. El préstec nou no et baixa l’interès: el puja una mica.',
                formula: m =>
                    `{${DEUTES.map(({ clau }) => `${m.numero(`deute${clau}`)} · ${m.numero(`tin${clau}`)}`).join(' + ')}}/{${m.numero('capital')}}`,
                blau: [...deCadaDeute('deute'), ...deCadaDeute('tin')],
            },
            {
                nivell: 2,
                text: 'Si al préstec nou hi paguessis {quotaAra} cada mes, com ara, en quants mesos acabaries?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => mesosFinsAcabar.calcula(m.valor('capital'), m.valor('tinNou'), m.valor('quotaAra')),
                unitat: 'mesos',
                mira: 'full2',
                mostra: ['producteNou', 'despesesNou'],
                pista: 'Aïlla la n. La i és el TIN dividit per 12, i l’última quota pot ser més petita.',
                perque: m =>
                    `En {resposta}, i no en ${m.valor('mesosNou')}. L’interès és gairebé el mateix que ara: el que fa car aquest préstec és que s’allarga.`,
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 28,1',
                blau: ['capital', 'mesosNou', 'tinNou'],
            },
            {
                nivell: 2,
                text: 'Si no ajuntes res, primer pagues tres quotes; després, dues, i al final, una. Si en fas la gràfica, mes a mes, què és l’àrea que hi ha a sota?',
                tria: [
                    'Tot el que et falta per pagar',
                    'El que pagues de mitjana cada mes',
                    'Els interessos que et falten',
                ],
                mira: 'full1',
                mostra: 'deutes',
                pista: 'Cada mes és un rectangle: d’amplada fa un mes, i d’altura, el que pagues.',
                perque: 'La funció té tres esglaons. L’àrea de cada un són els mesos per la quota i, sumades, fan {faltaAra}: és la integral.',
                formula: m =>
                    `${esglaons(m)
                        .map(([mesos, cadaMes]) => `${mesos} · ${dec(cadaMes)}`)
                        .join(' + ')}`,
                blau: [...deCadaDeute('quota'), ...deCadaDeute('mesos')],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Et diuen que has de signar avui mateix. Si ho fas i te’n penedeixes, quants dies tens per fer-te enrere?',
                escriu: () => 14,
                unitat: 'dies',
                mira: 'tot',
                mostra: 'dretsNou',
                pista: 'Al formulari hi ha un apartat amb els teus drets. Fer-se enrere, en llenguatge legal, és «desistir».',
                perque: '{resposta}, i sense dir per què. Però hauries de tornar els {capital} i els interessos d’aquells dies, i l’empresa ja els haurà fet servir per pagar els teus deutes.',
                font: llei('article 28'),
                blau: ['desistimentNou'],
            },
            {
                nivell: 3,
                text: `No ajuntes res, i cada mes et sobren ${DE_MES} €. Quin deute et convé avançar primer?`,
                tria: ['La targeta', 'Els mobles, que s’acaben abans', 'El cotxe, que és el més gran'],
                mira: 'tot',
                mostra: 'deutes',
                pista: 'Cada euro que avances t’estalvia interessos. En quin deute n’estalvia més?',
                perque: 'Un euro que tornes a la targeta t’estalvia un {tinTargeta} cada any; un euro del cotxe, un {tinCotxe}. Hi ha qui prefereix acabar primer el més petit, perquè anima, però surt més car.',
                blau: ['tinTargeta', 'tinCotxe'],
            },
            {
                nivell: 3,
                text: `Els tres contractes d’ara et poden cobrar un ${CANCELAR} % per acabar abans d’hora. Si ho ajuntes tot, quant et costaria?`,
                escriu: m => (CANCELAR * m.valor('capital')) / 100,
                unitat: '€',
                mira: 'tot',
                mostra: 'condicions',
                pista: 'És un tant per cent del que encara deus, tot sumat.',
                perque: m =>
                    `{resposta}, i els pagues tu: ho diu el paper, però no diu quant és. Amb la comissió d’obertura, ja són ${sencer(m.valor('comissioNou') + (CANCELAR * m.valor('capital')) / 100)} € abans de començar.`,
                font: llei('article 30'),
                blau: ['cancelar'],
            },
        ],
        final: {
            titol: 'Cada mes, menys. En total, {diferencia} més',
            text: {
                'Ajuntar-los':
                    'Si no arribes a final de mes, et pot ajudar, perquè la quota baixa molt. Però no estalvies res: pagues durant més anys i et surt més car.',
                'Deixar-ho com està':
                    'Has fet bé, si pots continuar pagant les tres quotes. Ajuntar-los pot ajudar qui no arriba a final de mes, però surt més car.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'quotaAra',
                mira: 'deutes',
                pista: 'Suma les tres quotes de la taula.',
            },
            {
                text: 'Quin dels tres deutes et cobra l’interès més alt?',
                toca: ['tinTargeta'],
                mira: 'deutes',
                pista: 'Compara la columna del TIN.',
                perque: 'La targeta, amb un {tinTargeta}: més del doble que els altres. Si un mes et sobren diners, és el primer deute que convé acabar.',
                blau: ['tinCotxe', 'tinMobles'],
            },
            {
                text: 'Per què baixa tant la quota, si l’interès no és més baix que el del cotxe?',
                tria: [
                    'Perquè es paga durant molts més mesos',
                    'Perquè l’empresa et perdona una part',
                    'Perquè els interessos es paguen al final',
                ],
                mira: 'producteNou',
                pista: 'Si d’un pastís en fas més trossos, com són els trossos?',
                perque: 'De 36 mesos com a màxim passes a {mesosNou}. Cada quota és més petita, però en pagues moltes més.',
                groc: ['mesosNou'],
                blau: ['quotaNou'],
            },
            {
                text: 'El gràfic compara el que pagues en un mes. I si comparés tot el que et falta per pagar?',
                tria: [
                    'La barra de Crèdit Migjorn seria la més alta',
                    'La barra d’ara seria la més alta',
                    'Les dues barres serien iguals',
                ],
                mira: 'grafic',
                pista: 'Quantes vegades pagaries cada una d’aquestes quotes?',
                perque: 'Serien {totalNou} contra {faltaAra}. Un gràfic pot estar ben fet i no ensenyar-te el que més t’interessa.',
                groc: ['quotaNou'],
                blau: ['quotaAra'],
            },
            {
                falta: 'comissioNou',
                mira: ['producteNou', 'despesesNou'],
                pista: m => `És el ${m.text('pctComissioNou')} dels diners que et deixen.`,
            },
            {
                text: 'Has reclamat i l’empresa no et respon. On pots portar la reclamació?',
                toca: ['supervisor'],
                mira: 'full2',
                pista: 'Busca qui vigila l’empresa. Al formulari se’n diu «autoritat supervisora».',
                perque: 'Al Banc d’Espanya, i és gratis. Però primer has d’haver reclamat a l’empresa.',
            },
            {
                text: 'Una altra empresa et demana 300 € només per estudiar els teus deutes. Què fas?',
                tria: ['No els hi dono', 'Els pago, si em diuen que és urgent', 'Els pago, si em donen un rebut'],
                mira: 'condicions',
                pista: 'Quant cobra Crèdit Migjorn per fer l’estudi?',
                perque: 'És una estafa habitual, i el Banc d’Espanya n’avisa: pagues per avançat i el préstec no arriba mai.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: m =>
                    `L’empresa compara la seva quota amb els {quotaAra} que pagues ara. Però els mobles i la targeta s’acaben abans. De mitjana, quant pagaràs cada mes durant els ${TRES_ANYS} mesos?`,
                escriu: m => m.valor('faltaAra') / TRES_ANYS,
                unitat: '€',
                mira: 'full1',
                mostra: 'deutes',
                pista: 'Calcula tot el que et falta per pagar, dels tres deutes, i reparteix-ho entre els mesos.',
                perque: 'Uns {resposta}. És el valor mitjà de la funció: l’àrea de sota la gràfica, dividida entre 36. Comparar només el primer mes fa que l’oferta sembli millor.',
                formula: m => `{${m.numero('faltaAra')}}/{${TRES_ANYS}}`,
                blau: [...deCadaDeute('quota'), ...deCadaDeute('mesos')],
            },
            {
                nivell: 2,
                text: `Si no ajuntes res, d’aquí a ${TRES_ANYS} mesos no deuràs res a ningú. I amb el préstec nou, quant deuries encara?`,
                ajuda: 'Toca la línia que ho diu.',
                toca: ['mes36Nou'],
                mira: 'full2',
                mostra: 'quadreNou',
                pista: 'Hi ha una taula que diu què queda, mes a mes.',
                perque: m => {
                    const queda = Operacions.queda.calcula(
                        m.valor('capital'),
                        m.valor('tinNou'),
                        m.valor('quotaNou'),
                        TRES_ANYS
                    );
                    return `Encara en deuries uns ${sencer(100 * Math.round(queda / 100))} €, més de dues terceres parts. Quan la quota és petita, al principi una bona part són interessos, i el deute baixa a poc a poc.`;
                },
                formula: DEUTE,
            },
            {
                nivell: 2,
                text: `I si només ajuntessis els mobles i la targeta, al mateix {tinNou} i en ${AJUNTAR_DOS.mesos} mesos? Quina quota hi hauria?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => nomesDos(m).cadaMes,
                unitat: '€',
                marge: 0.05,
                mira: 'full1',
                mostra: 'deutes',
                pista: 'La C és el que deus dels mobles i de la targeta, junts.',
                perque: m => {
                    const { total, ara, comissio } = nomesDos(m);
                    return `De {resposta}. En total, ${sencer(total)} € en comptes de ${sencer(ara)}: ara sí que hi guanyes, perquè no allargues res. Però amb la comissió del {pctComissioNou}, ${sencer(comissio)} €, gairebé no estalvies.`;
                },
                blau: ['deuteMobles', 'deuteTargeta'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Els euros d’aquí a vuit anys valdran menys que els d’ara. Si els preus pugen un {inflacio} cada any, quant val avui tot el que pagaries amb el préstec nou?',
                ajuda: 'Ho pots fer amb un full de càlcul: una fila per a cada mes.',
                escriu: m => m.valor('valorNou'),
                unitat: '€',
                decimals: 0,
                marge: 30,
                mira: 'tot',
                mostra: 'producteNou',
                pista: 'La comissió es paga avui. Cada quota s’ha de dividir pel que hauran pujat els preus fins aquell mes.',
                perque: 'Uns {resposta}. El que et falta ara val avui {valorAra}. Encara que els diners de demà valguin menys, el préstec nou surt gairebé 3.000 € més car.',
                formula: m =>
                    `${sencer(m.valor('comissioNou'))} + {${m.numero('quotaNou')}}/{1,03^{1/12}} + … + {${m.numero('quotaNou')}}/{1,03^{96/12}}`,
                blau: ['quotaNou', 'mesosNou'],
            },
            {
                nivell: 3,
                text: 'No havies sentit mai el nom d’aquesta empresa. Com saps que existeix i que pot deixar diners?',
                tria: [
                    'Buscant-la al registre del Banc d’Espanya',
                    'Mirant si té web i telèfon',
                    'Demanant-li un número de compte',
                ],
                mira: 'tot',
                mostra: 'legal',
                pista: 'Al formulari hi diu qui la vigila.',
                perque: 'És públic i es consulta al web, gratis. Qui fa estafes sol copiar el nom d’una empresa de debò: comprova que el telèfon i l’adreça siguin els mateixos.',
                blau: ['supervisor'],
            },
            {
                nivell: 3,
                text: `Poses els ${DE_MES} € que et sobren cada mes a la targeta, a més de la quota. En quants mesos l’acabes?`,
                ajuda: 'Ho pots fer amb un full de càlcul: una fila per a cada mes.',
                escriu: m => mesLaTargeta(m).mesos,
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'deutes',
                pista: 'A cada fila, el que deus: el d’abans, més un dotzè del TIN, menys tot el que pagues.',
                perque: m =>
                    `En {resposta}, la meitat que ara, i t’estalvies ${dec(mesLaTargeta(m).estalvia)} €. Després, els ${dec(m.valor('quotaTargeta') + DE_MES)} € que ja no pagues, els pots posar al deute següent.`,
                formula: m =>
                    `D_{n + 1} = D_{n} · ${dec(1 + m.valor('tinTargeta') / 1200, 4)} − (${m.numero('quotaTargeta')} + ${DE_MES})`,
                blau: ['deuteTargeta', 'tinTargeta', 'quotaTargeta'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Quan et diguin què t’estalvies cada mes, pregunta durant quants mesos i quant pagaràs en total.',
        },
    };

    // ── «I si…?»: es mou un nombre i es torna a comparar amb els tres deutes ─
    const totals = [
        { id: 'totalNou', nom: 'Total nou' },
        { id: 'faltaAra', nom: 'Total d’ara' },
    ];
    const mouMes = {
        nom: 'Mesos que fa que pagues',
        unitat: 'mesos',
        min: 0,
        max: 96,
        pas: 2,
        inici: m => m.valor('mes'),
        canvia: mes => ({ mes }),
        punt: true,
    };
    const pagats = [
        { id: 'pagatAra', nom: 'Pagat, com ara' },
        { id: 'pagatNou', nom: 'Pagat, tot junt' },
    ];
    const POTS_PAGAR = 350; // € cada mes
    const prova = {
        nom: 'I si treus mesos?',
        capcalera: {
            logo: 'migjorn',
            emissor: 'Crèdit Migjorn',
            titol: 'Els dos camins, passats a net',
            detall: 'Continuar com ara o ajuntar els tres deutes',
        },
        full: [
            {
                tipus: 'parts',
                id: 'dibuixParts',
                titol: 'Què et falta per pagar',
                columnes: ['Com ara', 'Tot junt'],
                barres: [
                    { nom: 'Com ara', parts: ['capital', 'interessosAra'] },
                    { nom: 'Tot junt', parts: ['capital', 'interessosNou', 'comissioNou'] },
                ],
                files: [
                    { nom: 'El que deus', nombres: ['capital', 'capital'] },
                    { nom: 'Interessos', nombres: ['interessosAra', 'interessosNou'] },
                    { nom: 'Comissió', nombres: [null, 'comissioNou'] },
                    { nom: 'Total', nombres: ['faltaAra', 'totalNou'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Cada mes',
                columnes: ['Com ara', 'Tot junt'],
                files: [
                    { nom: 'Quota', nombres: ['quotaAra', 'quotaNou'] },
                    { nom: 'Mesos, com a màxim', nombres: ['mesosCotxe', 'mesosNou'] },
                    { nom: 'TIN', nombres: [null, 'tinNou'] },
                    { nom: 'TAE', nombres: [null, 'taeNou'] },
                ],
            },
            {
                tipus: 'taula',
                id: 'dibuixDeutes',
                titol: 'Els tres deutes d’ara',
                columnes: ['TIN', 'Quota', 'Queden', 'Falta'],
                files: DEUTES.map(({ clau }) => ({
                    nom: clau,
                    nombres: ['tin', 'quota', 'mesos', 'falta'].map(id => id + clau),
                })),
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaPagat',
                titol: 'El que portes pagat, mes a mes',
                x: { id: 'mes', fins: 96, pas: 2, marques: [0, 24, 48, 72, 96] },
                eix: 5000,
                corbes: [
                    { id: 'pagatAra', nom: 'Com ara', on: 30 },
                    { id: 'pagatNou', nom: 'Tot junt', on: 48 },
                ],
                files: [
                    { nom: 'Mesos que fa que pagues', nombres: ['mes'] },
                    { nom: 'Com ara', nombres: ['pagatAra'], corba: 1 },
                    { nom: 'Tot junt', nombres: ['pagatNou'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaMesos',
                titol: 'La quota nova, segons els mesos',
                x: { id: 'mesosNou', des: 12, fins: 96, pas: 3, marques: [12, 24, 36, 48, 60, 72, 84, 96] },
                eix: 200,
                corbes: [{ id: 'quotaNou', nom: 'Quota', on: 27 }],
                files: [
                    { nom: 'Mesos del préstec nou', nombres: ['mesosNou'] },
                    { nom: 'Quota nova', nombres: ['quotaNou'], corba: 1 },
                    { nom: 'Total nou', nombres: ['totalNou'] },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaInflacio',
                titol: 'El que val avui el que pagaràs',
                x: { id: 'inflacio', fins: 20, pas: 1, marques: [0, 5, 10, 15, 20] },
                eix: 2500,
                corbes: [
                    { id: 'valorNou', nom: 'Tot junt', on: 5 },
                    { id: 'valorAra', nom: 'Com ara', on: 9 },
                ],
                files: [
                    { nom: 'Els preus pugen, cada any', nombres: ['inflacio'] },
                    { nom: 'Tot junt', nombres: ['valorNou'], corba: 1 },
                    { nom: 'Com ara', nombres: ['valorAra'], corba: 2 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Treu mesos fins que la quota nova sigui, més o menys, com la d’ara.',
                ajuda: 'És la mateixa oferta, passada a net: aquí els nombres es poden canviar.',
                mou: {
                    nom: 'Mesos del préstec nou',
                    unitat: 'mesos',
                    min: 12,
                    max: 120,
                    pas: 4,
                    inici: m => m.valor('mesosNou'),
                    canvia: mesos => ({ mesosNou: mesos }),
                },
                fet: m => Math.abs(m.valor('quotaNou') - m.valor('quotaAra')) < 40,
                fins: 28,
                resultats: [
                    { id: 'quotaNou', nom: 'Quota nova' },
                    { id: 'quotaAra', nom: 'Quota d’ara' },
                ],
                mira: 'dibuixParts',
                perque: 'Amb {mesosNou}, el total baixa a {totalNou}, gairebé com ara. El que el feia car era allargar-lo.',
            },
            {
                text: 'Amb {mesosNou}, quin interès hauria de tenir per sortir més barat que ara?',
                mou: {
                    nom: 'TIN del préstec nou',
                    unitat: '%',
                    min: 0.5,
                    max: 15,
                    pas: 0.5,
                    inici: m => m.valor('tinNou'),
                    canvia: tin => ({ tinNou: tin }),
                },
                fet: m => m.valor('totalNou') < m.valor('faltaAra'),
                fins: 2,
                resultats: totals,
                mira: 'dibuixParts',
                perque: 'Un {tinNou}, i els d’aquesta mena són molt més cars. Amb tants mesos, ajuntar-los no surt a compte.',
            },
            {
                text: 'No ajuntis res: passa només la targeta a un 9,92 %, amb els mateixos mesos.',
                mou: {
                    nom: 'TIN de la targeta',
                    unitat: '%',
                    min: 4.92,
                    max: 24.92,
                    pas: 1,
                    inici: m => m.valor('tinTargeta'),
                    canvia: tin => ({ tinTargeta: tin }),
                },
                fet: m => m.valor('tinTargeta') < 10,
                fins: 9.92,
                resultats: [{ id: 'faltaTargeta', nom: 'Et falta' }],
                mira: 'dibuixDeutes',
                perque: 'Et faltaven {abans} i ara, {faltaTargeta}. Refinançar surt a compte si baixa l’interès, no si només allargues els mesos.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Amb el préstec nou, durant uns quants anys portes menys diners pagats. A partir de quin mes n’hauràs pagat més que si no ajuntes res?',
                mou: mouMes,
                fet: primerCop('mes', -2, m => m.valor('pagatNou') > m.valor('pagatAra')),
                fins: 74,
                resultats: pagats,
                mira: 'corbaPagat',
                perque: m =>
                    `Del ${m.valor('mes')}. Sense ajuntar res, la gràfica deixa de pujar al mes 36. Amb el préstec nou, puja menys, però no s’atura fins al 96: per això es creuen.`,
            },
            {
                nivell: 2,
                text: 'Quin mes és més gran l’avantatge del préstec nou, és a dir, el que portes pagat de menys?',
                mou: mouMes,
                fet: m => m.valor('mes') === m.valor('mesosCotxe'),
                fins: 36,
                resultats: [{ id: 'avantatge', nom: 'De menys' }],
                mira: 'corbaPagat',
                perque: 'El 36: {avantatge} de menys. Fins llavors, la gràfica d’ara puja més de pressa que l’altra. Quan deixa de pujar, l’avantatge comença a baixar: és un màxim.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'No arribes a final de mes, i com a molt pots pagar 350 € cada mes. Tria els mesos del préstec nou perquè en total et surti tan barat com puguis.',
                mou: {
                    nom: 'Mesos del préstec nou',
                    unitat: 'mesos',
                    min: 12,
                    max: 96,
                    pas: 3,
                    inici: m => m.valor('mesosNou'),
                    canvia: mesos => ({ mesosNou: mesos }),
                },
                fet: primerCop('mesosNou', -3, m => m.valor('quotaNou') <= POTS_PAGAR),
                fins: 45,
                resultats: [
                    { id: 'quotaNou', nom: 'Quota nova' },
                    { id: 'totalNou', nom: 'Total nou' },
                ],
                mira: 'corbaMesos',
                perque: 'Amb {mesosNou}: et costa {diferencia} més que ara, i no 4.511,64. Si has d’ajuntar deutes, allarga’ls només el que et faci falta.',
            },
            {
                nivell: 3,
                text: 'Diuen que, si els preus pugen, un deute llarg es paga sol. Quant haurien de pujar cada any perquè et convingués ajuntar-los?',
                mou: {
                    nom: 'El que pugen els preus cada any',
                    unitat: '%',
                    decimals: 0,
                    min: 0,
                    max: 20,
                    pas: 1,
                    inici: m => m.valor('inflacio'),
                    canvia: inflacio => ({ inflacio }),
                },
                fet: primerCop('inflacio', -1, m => m.valor('valorNou') < m.valor('valorAra')),
                fins: 12,
                resultats: [
                    { id: 'valorNou', nom: 'Val avui, tot junt' },
                    { id: 'valorAra', nom: 'Val avui, com ara' },
                ],
                mira: 'corbaInflacio',
                perque: 'Un {inflacio} cada any, durant vuit anys. És veritat que la inflació fa petits els deutes, però només si els preus pugen més que l’interès que pagues.',
            },
        ],
        final: {
            titol: 'Ja saps quan convé refinançar',
            text: 'Quan l’interès nou és més baix i els mesos no s’allarguen. Si només baixa la quota, segurament pagaràs més.',
        },
    };

    return { nom: 'Ajuntar tres deutes', grup: 'deutes', nodes, investiga, practica, prova };
})();
