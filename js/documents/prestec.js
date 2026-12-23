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
        {
            clau: 'Boira',
            banc: 'Banc de Boira',
            mesos: 60,
            tin: 6.5,
            comissio: 2.5,
            anticipat: 'Sí, amb un 1 % de comissió',
            demora: 'TIN + 2 punts, i 35 € per avís',
        },
        {
            clau: 'Parc',
            banc: 'Banc del Parc',
            mesos: 36,
            tin: 7.25,
            comissio: 0,
            anticipat: 'Sí, sense cap comissió',
            demora: 'TIN + 2 punts',
        },
    ];
    const COLUMNES = BANCS.map(({ banc }) => banc);
    const deCadaBanc = (...ids) => ids.flatMap(id => BANCS.map(({ clau }) => id + clau));

    // El que es va apuntant a la pissarra, mentre es busca als dos papers
    const APUNTS = { quota: 'Cada mes', mesos: 'Durant', total: 'En total', tin: 'TIN', tae: 'TAE', cost: 'Et costa' };
    const apunts = (...ids) => ({ columnes: COLUMNES, files: ids.map(id => [APUNTS[id], ...deCadaBanc(id)]) });

    const nodes = {
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 6000,
            font: 'tu',
            que: 'Els diners que et deixen. Els hauràs de tornar tots.',
        },
        ...perCada(BANCS, ({ clau, banc, mesos, tin, comissio, anticipat, demora }) => ({
            [`mesos${clau}`]: {
                nom: `Durada del préstec del ${banc}`,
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

            // El que no entra a cap càlcul, però s'ha de saber trobar
            [`desistiment${clau}`]: {
                nom: 'Dret de desistiment',
                dada: '14 dies',
                que: 'Els dies que tens per fer-te enrere després de signar, sense donar cap explicació. Hauràs de tornar els diners i els interessos d’aquells dies.',
            },
            [`anticipat${clau}`]: {
                nom: 'Devolució anticipada',
                dada: anticipat,
                que: 'Pots tornar els diners abans d’hora i estalviar-te els interessos que falten. Mira si et cobren per fer-ho.',
            },
            [`demora${clau}`]: {
                nom: 'Si et retardes',
                dada: demora,
                que: 'El que et cobren si no pagues quan toca: mentre dura el retard, l’interès puja dos punts.',
            },
            [`validesa${clau}`]: {
                nom: 'Validesa de l’oferta',
                dada: '30 dies',
                que: 'Fins llavors, el banc no pot canviar les condicions. Tens temps de comparar.',
            },
        })),
    };

    /** Una fila amb el mateix concepte a cada banc. */
    const fila = (nom, id, opcions) => ({ nom, nombres: BANCS.map(({ clau }) => id + clau), ...opcions });
    const filaCapital = { nom: 'Import total del crèdit', nombres: BANCS.map(() => 'capital') };

    return {
        nom: 'Dues ofertes de préstec',
        portada: {
            titol: 'Vols una moto i no tens els diners',
            text: 'Dos bancs t’ofereixen un préstec. Entre els dos papers hi ha més de {nombres} nombres. En {passos} passos sabràs quin et surt més barat i on has de mirar.',
            accio: 'Investiguem-los',
        },
        capcalera: {
            logo: 'banc',
            emissor: 'Dos bancs, dues ofertes',
            titol: 'Les ofertes, passades a net',
            detall: 'Préstec per a una moto',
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
                    fila('Durada', 'mesos'),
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
                titol: 'Quina oferta triaries?',
                text: 'Has demanat {capital} a dos bancs, i t’han contestat amb aquests dos papers. Fes-hi una ullada i tria’n un.',
                groc: [],
                mira: 'tot',
                tria: COLUMNES,
            },
            {
                titol: 'Què es llegeix de lluny?',
                text: 'La quota: {quotaBoira} o {quotaParc} cada mes. El Banc de Boira sembla molt més barat. Però un anunci ensenya només el que vol.',
                groc: deCadaBanc('quota'),
                mira: 'tot',
            },
            {
                titol: 'On és la resta?',
                text: 'Al formulari, que és obligatori. Tots els bancs hi han de posar les mateixes caselles, i per això serveix per comparar: mira sempre la mateixa casella als dos papers.',
                groc: [],
                mira: 'net',
            },
            {
                titol: 'Quants mesos pagaràs?',
                text: 'La quota del Banc de Boira és més petita perquè la pagues molts més mesos.',
                groc: deCadaBanc('mesos'),
                blau: deCadaBanc('quota'),
                mira: 'producteBoira',
                apunts: apunts('quota', 'mesos'),
            },
            {
                titol: 'I quant hauràs pagat?',
                text: 'Totes les quotes i, a més, la comissió. La quota petita surt més cara.',
                groc: deCadaBanc('total'),
                blau: deCadaBanc('quotes', 'comissio'),
                mira: 'producteBoira',
                apunts: apunts('quota', 'total'),
            },
            {
                titol: 'Per què hi ha dos percentatges?',
                text: 'El TIN no compta la comissió; la TAE, sí. Per això el TIN més baix pot amagar la TAE més alta. Per comparar, mira la TAE.',
                groc: deCadaBanc('tae'),
                blau: deCadaBanc('tin', 'comissio'),
                mira: 'despesesBoira',
                apunts: apunts('tin', 'tae'),
            },
            {
                titol: 'Què et costen, els diners?',
                text: 'Els {capital} els has de tornar a qualsevol dels dos. El que et costa de debò són els interessos i la comissió.',
                groc: deCadaBanc('cost'),
                blau: deCadaBanc('interessos', 'comissio'),
                mira: 'despesesBoira',
                apunts: apunts('cost'),
            },
            {
                titol: 'L’havies encertat?',
                text: {
                    'Banc de Boira':
                        'Havies triat el Banc de Boira: l’anunci t’ha convençut. La més barata és l’altra, si cada mes pots pagar {quotaParc}.',
                    'Banc del Parc': 'Sí! La del Banc del Parc és la més barata, si cada mes pots pagar {quotaParc}.',
                    'cap': 'La més barata és la del Banc del Parc, si cada mes pots pagar {quotaParc}.',
                },
                groc: deCadaBanc('total'),
                mira: 'net',
                apunts: apunts('total', 'quota'),
            },
        ],

        practica: [
            {
                text: 'Amb quin banc pagues menys cada mes? Toca la quota.',
                toca: ['quotaBoira'],
                pista: 'Surt en gros als dos anuncis: compara els dos nombres.',
                perque: 'Al Banc de Boira pagues {quotaBoira} cada mes. Però la quota no ho diu tot.',
            },
            {
                text: 'Amb quin banc acabes de pagar abans? Toca els mesos.',
                toca: ['mesosParc'],
                pista: 'Mira la durada del contracte, al formulari de cada banc.',
                perque: 'Al Banc del Parc acabes en {mesosParc}, que són 3 anys.',
            },
            {
                falta: 'quotesBoira',
                pista: 'Totes les quotes són iguals: multiplica la quota pels mesos.',
            },
            {
                falta: 'comissioBoira',
                pista: 'Al costat hi ha el tant per cent de la comissió. Calcula’l sobre els diners que et deixen.',
            },
            {
                text: 'Amb quin banc hauràs pagat menys al final? Toca l’import.',
                toca: ['totalParc', 'costParc'],
                pista: 'No miris la quota: busca l’import total degut, a cada formulari.',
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
                text: 'El Banc de Boira té el TIN més baix i la TAE més alta. Per què?',
                tria: [
                    'Perquè la TAE també compta la comissió',
                    'Perquè la seva quota és més petita',
                    'Perquè el TIN és per mes i la TAE, per any',
                ],
                pista: 'Què et cobra el Banc de Boira que el Banc del Parc no et cobra?',
                perque: 'La comissió fa més car el préstec, i això es veu a la TAE però no al TIN.',
            },
            {
                text: 'Has signat i l’endemà te’n penedeixes. Quants dies tens per fer-te enrere? Toca-ho.',
                toca: deCadaBanc('desistiment'),
                pista: 'De fer-se enrere, als papers en diuen «desistir». Busca-ho entre els teus drets.',
                perque: 'Tens {desistimentBoira}, i no has de donar cap explicació. És un dret de qui demana un préstec al consum, no un favor del banc.',
            },
            {
                text: '«Mòbil nou, només 29 € al mes!» Què has de preguntar primer?',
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
                { id: 'mesosBoira', nom: 'Mesos al Banc de Boira', min: 12, max: 84, pas: 6 },
                { id: 'mesosParc', nom: 'Mesos al Banc del Parc', min: 12, max: 84, pas: 6 },
            ],
            reptes: [
                {
                    text: 'Posa els mateixos mesos als dos bancs, perquè la comparació sigui justa.',
                    fet: m => m.valor('mesosBoira') === m.valor('mesosParc'),
                    perque: 'Ara només canvien el TIN i la comissió: {totalBoira} contra {totalParc}.',
                },
                {
                    text: 'Canvia només els mesos del Banc de Boira fins que surti més barat que l’altre.',
                    fet: (m, inicial) =>
                        ['capital', 'mesosParc'].every(id => m.valor(id) === inicial.valor(id)) &&
                        m.valor('totalBoira') < m.valor('totalParc'),
                    perque: 'Menys mesos són menys interessos. A canvi, la quota puja a {quotaBoira}.',
                },
            ],
        },
    };
})();
