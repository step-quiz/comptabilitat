/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/refinancament.js
 * ROL: Tres deutes (el cotxe, els mobles i la targeta) i una financera que els vol
 *      ajuntar en un de sol: la quota baixa a menys de la meitat, però es paga durant
 *      8 anys en comptes de 3, i surt molt més car. L'empresa i l'oferta són inventades,
 *      amb interessos com els de finals de 2026.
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
        ],
        final: {
            titol: 'Ja saps quan convé refinançar',
            text: 'Quan l’interès nou és més baix i els mesos no s’allarguen. Si només baixa la quota, segurament pagaràs més.',
        },
    };

    return { nom: 'Ajuntar tres deutes', grup: 'deutes', nodes, investiga, practica, prova };
})();
