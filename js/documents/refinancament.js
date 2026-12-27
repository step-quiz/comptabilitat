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
            que: 'Són les tres quotes juntes. Quan acabis de pagar els mobles, pagaràs menys cada mes. I quan acabis de pagar la targeta, encara pagaràs menys.',
        },
        faltaAra: { nom: 'Et falta per pagar, ara', unitat: '€', op: 'suma', de: deCadaDeute('falta') },
        // El préstec nou: el que cal per pagar els tres deutes de cop
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            op: 'suma',
            de: deCadaDeute('deute'),
            que: 'És el que encara deus dels tres deutes, sense comptar els interessos que falten. Són els diners que et deixarien per pagar-los tots de cop.',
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
            que: 'És veritat, però només durant el primer any i mig. Després, encara que no canviïs res, ja pagaràs menys. A més, aquí no diu durant quants mesos hauries de pagar.',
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
            text: 'Encara pagues el cotxe, els mobles i la targeta. Una empresa et proposa ajuntar-ho tot en un sol préstec i pagar molt menys cada mes. Et mostrarem, en uns quants passos, si aquesta oferta et surt a compte.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'A primera vista, què faries?',
                vota: ['Ajuntar-los', 'Deixar-ho com està'],
                mira: 'tot',
                perque: 'Al final sabràs si és una bona decisió. Abans, però, et mostrarem què has de mirar a cada paper.',
            },
            {
                text: 'Ara mateix, quants euros pagues cada mes pels tres deutes?',
                toca: ['quotaAra'],
                mira: 'deutes',
                pista: 'Cada deute té una quota. Busca la línia on hi ha la suma de les tres quotes.',
                perque: 'Pagues {quotaAra}, que és la suma de les tres quotes. En canvi, amb l’oferta només pagaries una quota, de {quotaNou}.',
                blau: ['quotaCotxe', 'quotaMobles', 'quotaTargeta'],
            },
            {
                text: 'Si no canvies res, quants mesos et falten per acabar de pagar el cotxe?',
                toca: ['mesosCotxe'],
                mira: 'deutes',
                pista: 'Busca la línia del cotxe, i mira la columna que es diu «Queden».',
                perque: 'Et falten {mesosCotxe}, que són 3 anys. Els mobles i la targeta els acabes de pagar abans. Per tant, d’aquí a 3 anys no deuràs res a ningú.',
            },
            {
                text: 'I amb el préstec nou, durant quants mesos hauries de pagar?',
                toca: ['mesosNou'],
                mira: 'producteNou',
                pista: 'Busca la línia que diu quant de temps dura el contracte.',
                perque: 'Hauries de pagar durant {mesosNou}, que són 8 anys. Per això la quota és tan petita: el mateix deute es reparteix entre molts més mesos.',
                blau: ['quotaNou'],
            },
            {
                text: 'Quan s’acabés el préstec nou, quants diners hauries pagat en total?',
                toca: ['totalNou'],
                mira: 'producteNou',
                pista: 'Busca un import on hi hagi totes les quotes, i també la comissió.',
                perque: 'Hauries pagat {totalNou}, per un deute de {capital}. Per poder decidir, també has de saber quant pagaràs si no canvies res.',
                blau: ['capital'],
            },
            {
                text: 'Encara has de pagar els mobles durant {mesosMobles}, a {quotaMobles} cada mes. Quants euros et falten per pagar?',
                ajuda: 'El paper no ho diu. Per tant, ho has de calcular.',
                escriu: m => m.valor('faltaMobles'),
                unitat: '€',
                mira: 'deutes',
                pista: 'Multiplica la quota dels mobles pels mesos que queden.',
                perque: 'Et falten {faltaMobles}. Si fas el mateix amb els altres dos deutes, i ho sumes tot, et falten {faltaAra}. És molt menys del que pagaries amb el préstec nou.',
                blau: ['quotaMobles', 'mesosMobles'],
                apunts,
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'L’empresa et diu que un {tinNou} és molt menys que l’interès de la targeta. Però tu tens tres deutes. Quin interès pagues ara, de mitjana, pels tres deutes junts?',
                escriu: m => m.valor('tinMitja'),
                unitat: '%',
                mira: 'full1',
                mostra: 'deutes',
                pista: 'Els tres interessos no compten igual, perquè el deute del cotxe és quatre vegades el deute de la targeta. Multiplica cada interès pels diners que deus.',
                perque: 'Pagues un {resposta}, de mitjana. És una mitjana ponderada, perquè cada interès compta segons els diners que deus. Per tant, el préstec nou no et baixa l’interès, sinó que el puja una mica.',
                formula: m =>
                    `{${DEUTES.map(({ clau }) => `${m.numero(`deute${clau}`)} · ${m.numero(`tin${clau}`)}`).join(' + ')}}/{${m.numero('capital')}}`,
                blau: [...deCadaDeute('deute'), ...deCadaDeute('tin')],
            },
            {
                nivell: 2,
                text: 'Imagina’t que acceptes el préstec nou, però continues pagant {quotaAra} cada mes, com ara. En quants mesos acabaries de pagar?',
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => mesosFinsAcabar.calcula(m.valor('capital'), m.valor('tinNou'), m.valor('quotaAra')),
                unitat: 'mesos',
                mira: 'full2',
                mostra: ['producteNou', 'despesesNou'],
                pista: 'Ja saps la Q, la C i la i, que és el TIN dividit entre 12. Per tant, has d’aïllar la n. Si et surten decimals, arrodoneix cap amunt.',
                perque: m =>
                    `Acabaries en {resposta}, en lloc de ${m.valor('mesosNou')}. L’interès és gairebé el mateix que pagues ara. Per tant, aquest préstec és car perquè dura molt més temps.`,
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 28,1',
                blau: ['capital', 'mesosNou', 'tinNou'],
            },
            {
                nivell: 2,
                text: 'Si no canvies res, primer pagues tres quotes; després en pagues dues, i al final només una. Imagina’t la gràfica del que pagues cada mes. Què és l’àrea que hi ha a sota?',
                tria: [
                    'Tot el que et falta per pagar',
                    'El que pagues de mitjana cada mes',
                    'Els interessos que et falten',
                ],
                mira: 'full1',
                mostra: 'deutes',
                pista: 'Cada mes és un rectangle. L’amplada és un mes, i l’altura són els euros que pagues aquell mes. Pensa què és l’àrea de cada rectangle.',
                perque: 'La funció té tres esglaons. L’àrea de cada esglaó surt de multiplicar els mesos pel que pagues cada mes. Si sumes les tres àrees, surten {faltaAra}: és la integral de la funció.',
                formula: m =>
                    `${esglaons(m)
                        .map(([mesos, cadaMes]) => `${mesos} · ${dec(cadaMes)}`)
                        .join(' + ')}`,
                blau: [...deCadaDeute('quota'), ...deCadaDeute('mesos')],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'L’empresa et diu que has de signar avui mateix. Si signes, i després te’n penedeixes, quants dies tens per fer-te enrere?',
                escriu: () => 14,
                unitat: 'dies',
                mira: 'tot',
                mostra: 'dretsNou',
                pista: 'Busca al formulari la part que parla dels teus drets. En llenguatge legal, «fer-se enrere» es diu «desistir».',
                perque: 'Tens {resposta}, i no has de dir per quin motiu. Però hauries de tornar els {capital}, i l’empresa ja haurà fet servir aquests diners per pagar els teus deutes. Per això, pensa-t’ho abans de signar.',
                font: llei('article 28'),
                blau: ['desistimentNou'],
            },
            {
                nivell: 3,
                text: `No acceptes l’oferta, i cada mes et sobren ${DE_MES} €. Quin deute et surt més a compte acabar primer?`,
                tria: ['La targeta', 'Els mobles, que s’acaben abans', 'El cotxe, que és el deute més gran'],
                mira: 'tot',
                mostra: 'deutes',
                pista: 'Cada euro que avances t’estalvia interessos. Mira en quin dels tres deutes t’estalvies més interessos.',
                perque: 'Cada euro que tornes a la targeta t’estalvia un {tinTargeta} cada any. En canvi, cada euro que tornes del préstec del cotxe només t’estalvia un {tinCotxe}.',
                blau: ['tinTargeta', 'tinCotxe'],
            },
            {
                nivell: 3,
                text: `Si acceptes l’oferta, acabes els tres contractes d’ara abans d’hora, i et poden cobrar un ${CANCELAR} % de comissió. Quants euros et costaria?`,
                escriu: m => (CANCELAR * m.valor('capital')) / 100,
                unitat: '€',
                mira: 'tot',
                mostra: 'condicions',
                pista: 'Suma tot el que encara deus pels tres deutes, i calcula aquest tant per cent.',
                perque: m =>
                    `Et costaria {resposta}, i els hauries de pagar tu. El paper ho diu, però no diu quants euros són. Si hi sumes la comissió d’obertura, hauries de pagar ${sencer(m.valor('comissioNou') + (CANCELAR * m.valor('capital')) / 100)} € abans de començar.`,
                font: llei('article 30'),
                blau: ['cancelar'],
            },
        ],
        final: {
            titol: 'En total, pagaries {diferencia} més',
            text: {
                'Ajuntar-los':
                    'Ajuntar els deutes et pot ajudar si no arribes a final de mes, perquè la quota baixa molt. Però no estalvies diners, sinó al contrari: pagues durant més anys, i et surt més car.',
                'Deixar-ho com està':
                    'És una bona decisió, si pots continuar pagant les tres quotes. Ajuntar els deutes pot ajudar la gent que no arriba a final de mes, però surt més car.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'quotaAra',
                mira: 'deutes',
                pista: 'A la taula hi ha la quota de cada deute. Suma les tres quotes.',
            },
            {
                text: 'Per quin dels tres deutes pagues un interès més alt?',
                toca: ['tinTargeta'],
                mira: 'deutes',
                pista: 'L’interès és a la columna del TIN. Compara els tres nombres.',
                perque: 'Per la targeta pagues un {tinTargeta}, més del doble que pels altres deutes. Per tant, si un mes et sobren diners, la targeta és el primer deute que et convé acabar.',
                blau: ['tinCotxe', 'tinMobles'],
            },
            {
                text: 'L’interès del préstec nou no és més baix que l’interès del cotxe. Llavors, per què baixa tant la quota?',
                tria: [
                    'Perquè pagues durant molts més mesos',
                    'Perquè l’empresa et perdona una part del deute',
                    'Perquè els interessos es paguen al final',
                ],
                mira: 'producteNou',
                pista: 'Compara durant quants mesos has de pagar ara, i durant quants mesos hauries de pagar el préstec nou.',
                perque: 'Passes de pagar durant 36 mesos, com a màxim, a pagar durant {mesosNou}. Cada quota és més petita, però has de pagar moltes més quotes.',
                groc: ['mesosNou'],
                blau: ['quotaNou'],
            },
            {
                text: 'El gràfic només compara el que pagues en un mes. Què passaria si comparés tot el que et falta per pagar?',
                tria: [
                    'La barra de Crèdit Migjorn seria la més alta',
                    'La barra d’ara seria la més alta',
                    'Les dues barres serien iguals',
                ],
                mira: 'grafic',
                pista: 'Pensa quantes vegades hauries de pagar cada una d’aquestes dues quotes.',
                perque: 'Amb Crèdit Migjorn pagaries {totalNou}. En canvi, ara et falten {faltaAra}. Per tant, un gràfic pot estar ben fet, i no ensenyar-te el que més t’interessa.',
                groc: ['quotaNou'],
                blau: ['quotaAra'],
            },
            {
                falta: 'comissioNou',
                mira: ['producteNou', 'despesesNou'],
                pista: m =>
                    `La comissió és el ${m.text('pctComissioNou')} dels diners que et deixen. Calcula aquest tant per cent.`,
            },
            {
                text: 'Has reclamat a l’empresa, però no et respon. On pots portar la reclamació?',
                toca: ['supervisor'],
                mira: 'full2',
                pista: 'Busca al formulari qui vigila aquesta empresa. En llenguatge legal, es diu «autoritat supervisora».',
                perque: 'Pots portar la reclamació al Banc d’Espanya, i és gratis. Però abans has d’haver reclamat a l’empresa.',
            },
            {
                text: 'Una altra empresa et demana 300 € només per estudiar els teus deutes. Què has de fer?',
                tria: ['No pagar-los', 'Pagar-los, si et diuen que és urgent', 'Pagar-los, si et donen un rebut'],
                mira: 'condicions',
                pista: 'Mira quant et cobra Crèdit Migjorn per fer el mateix estudi.',
                perque: 'El Banc d’Espanya avisa que és una estafa habitual: pagues per avançat, però el préstec no arriba mai.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: m =>
                    `L’empresa compara la seva quota amb els {quotaAra} que pagues ara. Però els mobles i la targeta s’acaben abans que el cotxe. Quants euros pagaràs cada mes, de mitjana, durant els ${TRES_ANYS} mesos?`,
                escriu: m => m.valor('faltaAra') / TRES_ANYS,
                unitat: '€',
                mira: 'full1',
                mostra: 'deutes',
                pista: 'Calcula tot el que et falta per pagar dels tres deutes. Després, divideix el resultat entre els 36 mesos.',
                perque: 'Pagaràs uns {resposta} cada mes, de mitjana. És el valor mitjà de la funció: l’àrea de sota la gràfica, dividida entre 36. Si només compares el primer mes, l’oferta sembla millor del que és.',
                formula: m => `{${m.numero('faltaAra')}}/{${TRES_ANYS}}`,
                blau: [...deCadaDeute('quota'), ...deCadaDeute('mesos')],
            },
            {
                nivell: 2,
                text: `Si no canvies res, d’aquí a ${TRES_ANYS} mesos no deuràs res a ningú. En canvi, amb el préstec nou, quants euros deuries encara?`,
                ajuda: 'Toca la línia que ho diu.',
                toca: ['mes36Nou'],
                mira: 'full2',
                mostra: 'quadreNou',
                pista: 'Busca al formulari una taula que diu quants diners queden per pagar, mes a mes.',
                perque: m => {
                    const queda = Operacions.queda.calcula(
                        m.valor('capital'),
                        m.valor('tinNou'),
                        m.valor('quotaNou'),
                        TRES_ANYS
                    );
                    return `Encara deuries uns ${sencer(100 * Math.round(queda / 100))} €, més de dues terceres parts del préstec. Si la quota és petita, al principi una bona part són interessos. Per això el deute baixa a poc a poc.`;
                },
                formula: DEUTE,
            },
            {
                nivell: 2,
                text: `Imagina’t que només ajuntes els mobles i la targeta, amb el mateix interès del {tinNou}, i que ho pagues en ${AJUNTAR_DOS.mesos} mesos. Quina quota hauries de pagar?`,
                ajuda: LLETRES,
                dada: QUOTA,
                escriu: m => nomesDos(m).cadaMes,
                unitat: '€',
                marge: 0.05,
                mira: 'full1',
                mostra: 'deutes',
                pista: 'La C és la suma del que deus pels mobles i del que deus per la targeta. Substitueix les lletres a la fórmula.',
                perque: m => {
                    const { total, ara, comissio } = nomesDos(m);
                    return `Hauries de pagar {resposta} cada mes. En total són ${sencer(total)} €, en lloc de ${sencer(ara)} €: ara sí que estalvies diners, perquè no pagues durant més temps. Però la comissió són ${sencer(comissio)} €, i gairebé no t’estalvies res.`;
                },
                blau: ['deuteMobles', 'deuteTargeta'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Els euros d’aquí a vuit anys valdran menys que els euros d’ara. Si els preus pugen un {inflacio} cada any, quant val avui tot el que pagaries amb el préstec nou?',
                ajuda: 'Pots fer servir un full de càlcul, amb una fila per a cada mes.',
                escriu: m => m.valor('valorNou'),
                unitat: '€',
                decimals: 0,
                marge: 30,
                mira: 'tot',
                mostra: 'producteNou',
                pista: 'La comissió la pagues avui, i no canvia. En canvi, has de dividir cada quota pel que hauran pujat els preus fins aquell mes. Després, suma-ho tot.',
                perque: 'Val uns {resposta}. En canvi, el que et falta per pagar ara val avui {valorAra}. Per tant, encara que els diners de demà valguin menys, el préstec nou et surt gairebé 3.000 € més car.',
                formula: m =>
                    `${sencer(m.valor('comissioNou'))} + {${m.numero('quotaNou')}}/{1,03^{1/12}} + … + {${m.numero('quotaNou')}}/{1,03^{96/12}}`,
                blau: ['quotaNou', 'mesosNou'],
            },
            {
                nivell: 3,
                text: 'No havies sentit mai el nom d’aquesta empresa. Com pots saber si existeix, i si té permís per deixar diners?',
                tria: [
                    'Mirant si és al registre del Banc d’Espanya',
                    'Mirant si té un web i un telèfon',
                    'Demanant un número de compte',
                ],
                mira: 'tot',
                mostra: 'legal',
                pista: 'Busca al formulari qui vigila aquesta empresa.',
                perque: 'Aquest registre és públic, i el pots consultar gratis al web. La gent que fa estafes sol copiar el nom d’una empresa de veritat. Per això, comprova també que el telèfon i l’adreça siguin els mateixos.',
                blau: ['supervisor'],
            },
            {
                nivell: 3,
                text: `Cada mes pagues la quota de la targeta, i també hi poses els ${DE_MES} € que et sobren. En quants mesos acabes de pagar la targeta?`,
                ajuda: 'Pots fer servir un full de càlcul, amb una fila per a cada mes.',
                escriu: m => mesLaTargeta(m).mesos,
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'deutes',
                pista: 'A cada fila, calcula quants diners deus: els de la fila d’abans, més una dotzena part del TIN, menys tot el que pagues.',
                perque: m =>
                    `Acabes en {resposta}, la meitat que ara, i t’estalvies ${dec(mesLaTargeta(m).estalvia)} €. Després, amb els ${dec(m.valor('quotaTargeta') + DE_MES)} € que ja no pagues a la targeta, pots avançar el deute següent.`,
                formula: m =>
                    `D_{n + 1} = D_{n} · ${dec(1 + m.valor('tinTargeta') / 1200, 4)} − (${m.numero('quotaTargeta')} + ${DE_MES})`,
                blau: ['deuteTargeta', 'tinTargeta', 'quotaTargeta'],
            },
        ],
        final: {
            titol: 'Ja saps llegir una oferta per ajuntar deutes',
            text: 'Quan una empresa et digui quants diners t’estalvies cada mes, pregunta durant quants mesos hauràs de pagar, i quants diners pagaràs en total.',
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
                text: 'Treu mesos al préstec nou, fins que la quota nova sigui, més o menys, com la quota d’ara.',
                ajuda: 'Aquesta és la mateixa oferta, passada a net. Aquí pots canviar els nombres, i veuràs com canvien els totals.',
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
                perque: 'Amb {mesosNou}, el total baixa fins a {totalNou}, gairebé com ara. Per tant, el préstec nou era car perquè durava massa mesos.',
            },
            {
                text: 'El préstec nou dura {mesosNou}. Quin interès hauria de tenir, perquè et sortís més barat que els deutes d’ara?',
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
                perque: 'Hauria de tenir un interès del {tinNou}, però els préstecs d’aquesta mena són molt més cars. Per tant, si el préstec dura tants mesos, ajuntar els deutes no et surt a compte.',
            },
            {
                text: 'Ara no ajuntis els deutes. Baixa només l’interès de la targeta fins a un 9,92 %, amb els mateixos mesos.',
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
                perque: 'Abans et faltaven {abans} per pagar la targeta. En canvi, ara et falten {faltaTargeta}. Per tant, refinançar et surt a compte si baixa l’interès, i no si només pagues durant més mesos.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Al principi, amb el préstec nou pagues menys diners. A partir de quin mes hauràs pagat més diners amb el préstec nou que amb els deutes d’ara?',
                mou: mouMes,
                fet: primerCop('mes', -2, m => m.valor('pagatNou') > m.valor('pagatAra')),
                fins: 74,
                resultats: pagats,
                mira: 'corbaPagat',
                perque: m =>
                    `A partir del mes ${m.valor('mes')}. Amb els deutes d’ara, la gràfica deixa de pujar al mes 36. Amb el préstec nou, la gràfica puja més a poc a poc, però no s’atura fins al mes 96. Per això es creuen.`,
            },
            {
                nivell: 2,
                text: 'L’avantatge del préstec nou són els diners que has pagat de menys, fins a cada mes. En quin mes és més gran aquest avantatge?',
                mou: mouMes,
                fet: m => m.valor('mes') === m.valor('mesosCotxe'),
                fins: 36,
                resultats: [{ id: 'avantatge', nom: 'De menys' }],
                mira: 'corbaPagat',
                perque: 'És més gran al mes 36: has pagat {avantatge} menys. Fins llavors, la gràfica dels deutes d’ara puja més de pressa que l’altra. Quan s’atura, l’avantatge comença a baixar. Per tant, és un màxim.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'No arribes a final de mes, i només pots pagar 350 € cada mes, com a màxim. Tria els mesos del préstec nou, perquè en total et surti tan barat com sigui possible.',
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
                perque: 'Has de triar {mesosNou}. Et costa {diferencia} més que ara, en lloc de 4.511,64 €. Per tant, si has d’ajuntar deutes, tria el mínim de mesos que necessitis.',
            },
            {
                nivell: 3,
                text: 'Hi ha gent que diu que, si els preus pugen, un deute llarg es paga sol. Quin tant per cent haurien de pujar els preus cada any, perquè et sortís a compte ajuntar els deutes?',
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
                perque: 'Haurien de pujar un {inflacio} cada any, durant vuit anys. És veritat que la inflació fa que els deutes pesin menys. Però només hi guanyes si els preus pugen més que l’interès que pagues.',
            },
        ],
        final: {
            titol: 'Ja saps quan surt a compte ajuntar deutes',
            text: 'Et surt a compte si l’interès nou és més baix, i si no has de pagar durant més mesos. En canvi, si només baixa la quota, segurament pagaràs més diners.',
        },
    };

    return { nom: 'Ajuntar tres deutes', grup: 'deutes', nodes, investiga, practica, prova };
})();
