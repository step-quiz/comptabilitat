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

    const nodes = {
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 6000,
            font: 'tu',
            que: 'Els diners que et deixen. Els hauràs de tornar tots.',
        },
        ...perCada(BANCS, ({ clau, banc, mesos, tin, comissio }) => ({
            [`mesos${clau}`]: {
                nom: `Termini del ${banc}`,
                unitat: 'mesos',
                valor: mesos,
                font: 'banc',
                que: 'Els mesos que tardaràs a tornar els diners. Com més mesos, més interessos.',
            },
            [`tin${clau}`]: {
                nom: `TIN del ${banc}`,
                unitat: '%',
                valor: tin,
                font: 'banc',
                que: 'Tipus d’interès nominal: el que et cobren en un any pels diners que encara deus. No compta les comissions.',
            },
            [`pctComissio${clau}`]: {
                nom: `Comissió d’obertura del ${banc}`,
                unitat: '%',
                valor: comissio,
                font: 'banc',
                que: 'El que et cobren per obrir el préstec, en tant per cent dels diners que et deixen.',
            },
            [`comissio${clau}`]: {
                nom: `Comissió del ${banc}`,
                unitat: '€',
                op: 'percentatge',
                de: [`pctComissio${clau}`, 'capital'],
                que: 'La comissió d’obertura, en euros. Es paga de cop, el primer dia.',
            },
            [`quota${clau}`]: {
                nom: `Quota mensual del ${banc}`,
                unitat: '€',
                op: 'quota',
                de: ['capital', `tin${clau}`, `mesos${clau}`],
                que: 'El que pagues cada mes: una part dels diners que et van deixar i els interessos d’aquell mes.',
            },
            [`quotes${clau}`]: {
                nom: `Totes les quotes del ${banc}`,
                unitat: '€',
                op: 'producte',
                de: [`quota${clau}`, `mesos${clau}`],
                que: 'El que hauràs pagat, mes rere mes, quan s’acabi el préstec.',
            },
            [`interessos${clau}`]: {
                nom: `Interessos del ${banc}`,
                unitat: '€',
                op: 'resta',
                de: [`quotes${clau}`, 'capital'],
                que: 'El que pagues de més per tenir els diners ara.',
            },
            [`total${clau}`]: {
                nom: `Import total degut al ${banc}`,
                unitat: '€',
                op: 'suma',
                de: [`quotes${clau}`, `comissio${clau}`],
                que: 'Tot el que hauràs pagat quan s’acabi el préstec: les quotes i la comissió.',
            },
            [`cost${clau}`]: {
                nom: `Cost del préstec del ${banc}`,
                unitat: '€',
                op: 'suma',
                de: [`interessos${clau}`, `comissio${clau}`],
                que: 'El que et costa que et deixin els diners.',
            },
            [`tae${clau}`]: {
                nom: `TAE del ${banc}`,
                unitat: '%',
                op: 'tae',
                de: ['capital', `comissio${clau}`, `quota${clau}`, `mesos${clau}`],
                que: 'Taxa anual equivalent: el preu del préstec en un any, amb els interessos i les comissions. És la que serveix per comparar.',
            },
        })),
    };

    /** Una fila amb el mateix concepte a cada banc. */
    const fila = (nom, id, opcions) => ({ nom, nombres: BANCS.map(({ clau }) => id + clau), ...opcions });
    const filaCapital = { nom: 'Import total del crèdit', nombres: BANCS.map(() => 'capital') };

    return {
        nom: 'Dues ofertes de préstec',
        portada: { pregunta: 'Quina em surt més barata?', groc: ['quotaBoira', 'quotaParc'] },
        capcalera: {
            logo: 'banc',
            emissor: 'Dos bancs, dues ofertes',
            titol: 'Préstec per a una moto',
            detall: 'Has demanat els mateixos diners a tots dos',
            avis: 'Exemple per aprendre: els bancs i les ofertes són inventats.',
        },
        nodes,

        full: [
            {
                tipus: 'taula',
                titol: 'El que surt gros a l’anunci',
                columnes: COLUMNES,
                files: [fila('Quota mensual', 'quota', { destaca: true }), fila('TIN', 'tin')],
            },
            {
                tipus: 'taula',
                titol: 'La lletra petita',
                columnes: COLUMNES,
                files: [
                    filaCapital,
                    fila('Termini', 'mesos'),
                    fila('Comissió d’obertura', 'pctComissio'),
                    fila('TAE', 'tae'),
                ],
            },
            {
                tipus: 'taula',
                titol: 'Els comptes, fins al final',
                columnes: COLUMNES,
                files: [fila('Totes les quotes', 'quotes'), fila('Import total degut', 'total', { destaca: true })],
            },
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
                ],
            },
            {
                tipus: 'taula',
                files: [fila('Cost del préstec', 'cost', { suma: true })],
            },
        ],

        lectura: [
            {
                titol: 'Quant et deixen?',
                text: 'Els dos bancs et deixen {capital}. Com que demanes el mateix, pots comparar les ofertes.',
                groc: ['capital'],
            },
            {
                titol: 'Quant pagues cada mes?',
                text: '{quotaBoira} al Banc de Boira i {quotaParc} al Banc del Parc. La primera quota sembla millor, però encara no saps quants mesos dura.',
                groc: ['quotaBoira', 'quotaParc'],
            },
            {
                titol: 'Durant quant de temps?',
                text: 'Al Banc de Boira, {mesosBoira}; al Banc del Parc, {mesosParc}. Són dos anys més pagant quotes.',
                groc: ['mesosBoira', 'mesosParc'],
            },
            {
                titol: 'Quant hauràs pagat al final?',
                text: 'Quota per mesos, més la comissió: {totalBoira} al Banc de Boira i {totalParc} al Banc del Parc.',
                groc: ['totalBoira', 'totalParc'],
                blau: ['quotesBoira', 'quotesParc', 'comissioBoira', 'comissioParc'],
            },
            {
                titol: 'Per què hi ha dos percentatges?',
                text: 'El TIN no compta la comissió; la TAE, sí. El Banc de Boira té el TIN més baix, però la TAE més alta. Per comparar, mira la TAE.',
                groc: ['taeBoira', 'taeParc'],
                blau: ['tinBoira', 'tinParc'],
            },
            {
                titol: 'Quina oferta et convé?',
                text: 'No miris només la quota: mira què et costa el préstec, {costBoira} o {costParc}. A canvi, l’oferta barata et demana {quotaParc} cada mes.',
                groc: ['costBoira', 'costParc'],
            },
        ],

        practica: [
            {
                text: 'Amb quin banc pagues menys cada mes? Toca la quota.',
                toca: ['quotaBoira'],
                pista: 'Compara els dos nombres de la fila «Quota mensual».',
                perque: 'Al Banc de Boira pagues {quotaBoira} cada mes. Però la quota no ho diu tot.',
            },
            {
                text: 'Amb quin banc acabes de pagar abans? Toca el termini.',
                toca: ['mesosParc'],
                pista: 'Busca la fila «Termini» i compara els mesos.',
                perque: 'Al Banc del Parc acabes en {mesosParc}, que són 3 anys.',
            },
            {
                falta: 'quotesParc',
                pista: 'Totes les quotes són iguals: multiplica la quota pels mesos.',
            },
            {
                falta: 'comissioBoira',
                pista: 'A «La lletra petita» hi ha el tant per cent de la comissió. Calcula’l sobre els diners que et deixen.',
            },
            {
                text: 'Amb quin banc hauràs pagat menys al final? Toca l’import.',
                toca: ['totalParc', 'costParc'],
                pista: 'No miris la quota: busca la fila «Import total degut».',
                perque: 'Al Banc del Parc pagues {totalParc} en total; al Banc de Boira, {totalBoira}.',
            },
            {
                text: 'Quants euros de més pagues si tries l’oferta cara?',
                escriu: m => m.valor('totalBoira') - m.valor('totalParc'),
                unitat: '€',
                pista: 'Resta els dos imports totals.',
                perque: '{totalBoira} − {totalParc} = {resposta}.',
            },
            {
                text: 'El Banc de Boira té el TIN més baix, però la TAE més alta. Per què?',
                tria: [
                    'Perquè la TAE també compta la comissió',
                    'Perquè la seva quota és més petita',
                    'Perquè el TIN és per mes i la TAE, per any',
                ],
                pista: 'Què et cobra el Banc de Boira que el Banc del Parc no et cobra?',
                perque: 'La comissió fa més car el préstec, i això es veu a la TAE però no al TIN.',
            },
            {
                text: 'Veus un anunci: «Mòbil nou, només 29 € al mes». Què has de preguntar primer?',
                tria: [
                    'Quants mesos són i quina és la TAE',
                    'Si la quota pot ser encara més petita',
                    'Quin dia del mes es cobra la quota',
                ],
                pista: 'Si només saps la quota, pots calcular quant pagaràs en total?',
                perque: 'Una quota petita durant molts mesos pot sortir molt cara.',
            },
        ],

        prova: {
            mira: 'dibuixParts',
            resultats: BANCS.map(({ clau, banc }) => ({ id: 'total' + clau, nom: banc })),
            mandos: [
                { id: 'capital', nom: 'Diners que demanes', min: 1000, max: 15000, pas: 500 },
                { id: 'mesosBoira', nom: 'Termini al Banc de Boira', min: 12, max: 84, pas: 6 },
                { id: 'mesosParc', nom: 'Termini al Banc del Parc', min: 12, max: 84, pas: 6 },
            ],
            reptes: [
                {
                    text: 'Posa el mateix termini als dos bancs, perquè la comparació sigui justa.',
                    fet: m => m.valor('mesosBoira') === m.valor('mesosParc'),
                    perque: 'Ara només canvien el TIN i la comissió: {totalBoira} contra {totalParc}.',
                },
                {
                    text: 'Canvia només el termini del Banc de Boira fins que surti més barat que l’altre.',
                    fet: (m, inicial) =>
                        ['capital', 'mesosParc'].every(id => m.valor(id) === inicial.valor(id)) &&
                        m.valor('totalBoira') < m.valor('totalParc'),
                    perque: 'Menys mesos són menys interessos. A canvi, la quota puja a {quotaBoira}.',
                },
            ],
        },
    };
})();
