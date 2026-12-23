/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/prestec.js
 * ROL: Dues ofertes de préstec per comprar una moto. Una té el TIN i la quota
 *      més baixos; l'altra, la TAE i el total més baixos. Els bancs i les
 *      ofertes són inventats, amb tipus semblants als de finals de 2026 (TAE
 *      mitjana del crèdit al consum: 7,54 % a l'octubre, Banc d'Espanya).
 * DEPENDÈNCIES: js/documents/documents.js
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

    const nodes = {
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 6000,
            que: 'Els diners que et deixen. Els hauràs de tornar tots.',
        },
        ...perCada(BANCS, ({ clau, mesos, tin, comissio }) => ({
            [`mesos${clau}`]: {
                nom: 'Durada del contracte',
                unitat: 'mesos',
                valor: mesos,
                que: 'Els mesos que tardaràs a tornar els diners. Com més mesos, més interessos.',
            },
            [`tin${clau}`]: {
                nom: 'TIN, tipus d’interès nominal',
                unitat: '%',
                valor: tin,
                que: 'El que et cobren cada any pels diners que encara deus. No compta les comissions: per comparar ofertes, mira la TAE.',
            },
            [`pctComissio${clau}`]: { nom: 'Tant per cent de comissió', unitat: '%', valor: comissio },
            [`comissio${clau}`]: {
                nom: 'Comissió d’obertura',
                unitat: '€',
                op: 'percentatge',
                de: [`pctComissio${clau}`, 'capital'],
                que: 'El que et cobren per obrir el préstec. Es paga de cop, el primer dia.',
            },
            [`quota${clau}`]: {
                nom: 'Quota de cada mes',
                unitat: '€',
                op: 'quota',
                de: ['capital', `tin${clau}`, `mesos${clau}`],
                que: 'El que pagues cada mes: una part dels diners que et van deixar i els interessos d’aquell mes.',
            },
            [`quotes${clau}`]: {
                nom: 'Suma de totes les quotes',
                unitat: '€',
                op: 'producte',
                de: [`quota${clau}`, `mesos${clau}`],
                que: 'El que hauràs pagat, mes rere mes, quan s’acabi el préstec.',
            },
            [`interessos${clau}`]: {
                nom: 'Interessos, en total',
                unitat: '€',
                op: 'resta',
                de: [`quotes${clau}`, 'capital'],
                que: 'El que pagues de més per tenir els diners ara.',
            },
            [`total${clau}`]: {
                nom: 'Import total degut',
                unitat: '€',
                op: 'suma',
                de: [`quotes${clau}`, `comissio${clau}`],
                que: 'Tot el que hauràs pagat quan s’acabi el préstec. És el nombre que has de comparar amb el de l’altre banc.',
            },
            [`cost${clau}`]: {
                nom: 'Cost total del crèdit',
                unitat: '€',
                op: 'suma',
                de: [`interessos${clau}`, `comissio${clau}`],
                que: 'El que et costa que et deixin els diners.',
            },
            [`tae${clau}`]: {
                nom: 'TAE, taxa anual equivalent',
                unitat: '%',
                op: 'tae',
                de: ['capital', `comissio${clau}`, `quota${clau}`, `mesos${clau}`],
                que: 'El preu del préstec en un any, amb els interessos i també les comissions. És el que serveix per comparar ofertes.',
            },
        })),
        diferencia: {
            nom: 'Diferència entre els dos bancs',
            unitat: '€',
            op: 'resta',
            de: deCadaBanc('total'),
        },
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
                titol: 'La lletra petita',
                columnes: COLUMNES,
                files: [fila('Durada', 'mesos'), fila('Comissió d’obertura', 'pctComissio'), fila('TAE', 'tae')],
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
        ],
        final: {
            titol: 'Ja saps què fa car un préstec',
            text: 'Els diners que demanes, els mesos, l’interès i la comissió. La quota sola no ho diu.',
        },
    };

    return { nom: 'Dues ofertes de préstec', nodes, investiga, practica, prova };
})();
