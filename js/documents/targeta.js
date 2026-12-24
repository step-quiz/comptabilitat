/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/targeta.js
 * ROL: L'extracte d'una targeta que es paga amb una quota fixa («revolving»): cada mes es paga
 *      el mateix, compris el que compris, i la resta queda a deure amb interessos. Gairebé
 *      la meitat de la quota se'n va en interessos, i el deute triga anys a acabar-se. Si
 *      no es canvia res, es paga com si ja no s'hi comprés res més.
 *      La targeta és inventada; l'interès és com els de finals de 2026 (TAE del 20 al 26 %).
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.targeta = (() => {
    /** El que s'hi ha comprat al novembre: [clau, nom, import, què s'ha de saber]. */
    const COMPRES = [
        [
            'sabatilles',
            'Sabatilles',
            59.95,
            'Les vas comprar en un moment i les aniràs pagant durant anys, barrejades amb la resta del deute.',
        ],
        ['series', 'Subscripció de sèries', 8.99, 'Es cobra sola cada mes, la facis servir o no.'],
        ['concert', 'Entrada d’un concert', 38, 'El concert dura una nit; el deute, molts mesos.'],
        ['pizza', 'Pizzeria', 13.14, 'També la deus, encara que ja te l’hagis menjat.'],
    ];
    /** El que es devia a final de cada un d'aquests mesos: [clau, quan, saldo]. */
    const SALDOS = [
        ['Juny', 'de juny', 640],
        ['Juliol', 'de juliol', 830],
        ['Agost', 'd’agost', 905],
        ['Setembre', 'de setembre', 1010],
    ];
    /** Els augments que la norma obliga a posar d'exemple, en tant per cent. */
    const AUGMENTS = [20, 50, 100];
    const ANYS = [1, 2, 3, 4, 5];
    const QUOTA = 40; // €/mes, la del novembre i la que es paga si no es canvia res
    const PATINET = 400; // €
    const DEL_CAIXER = 50; // €
    const [UNS_TRES, UNS_QUATRE, UNS_DEU] = [3, 4, 10].map(anys => `D’aquí a uns ${anys} anys`);

    const nodes = {
        // El novembre
        deuteAbans: {
            nom: 'Saldo pendent anterior',
            unitat: '€',
            valor: 1200,
            que: 'El que devies l’1 de novembre, de compres d’abans.',
        },
        tin: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            valor: 19.92,
            que: 'El que et cobren cada any pels diners que deus. Un préstec d’un banc sol costar menys de la meitat.',
        },
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        tinMes: {
            nom: 'Interès de cada mes',
            unitat: '%',
            op: 'quocient',
            de: ['tin', 'mesosAny'],
            que: 'El TIN, repartit entre 12 mesos. És el tant per cent que et cobren cada mes pel que deus.',
        },
        tae: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'taeDelTin',
            de: ['tin'],
            que: 'El que et costa deure diners tot un any. És més alta que el TIN perquè els interessos que no pagues també fan interessos.',
        },
        interessos: {
            nom: 'Interessos del mes',
            unitat: '€',
            op: 'percentatge',
            de: ['tinMes', 'deuteAbans'],
            que: 'El que et cobren aquest mes per deure diners. No serveix per tornar res.',
        },
        ...perCada(SALDOS, ([mes, quan, valor]) => ({
            [`saldo${mes}`]: {
                nom: `El que devies a final ${quan}`,
                unitat: '€',
                valor,
                que: 'Aquell mes també vas pagar la quota, però les compres i els interessos sumaven més.',
            },
        })),
        ...perCada(COMPRES, ([clau, nom, valor, que]) => ({ [clau]: { nom, unitat: '€', valor, que } })),
        compres: {
            nom: 'Compres del mes',
            unitat: '€',
            op: 'suma',
            de: COMPRES.map(([clau]) => clau),
            que: 'Tot el que has comprat amb la targeta al novembre. També ho deus.',
        },
        quota: {
            nom: 'Quota mensual',
            unitat: '€',
            decimals: 0,
            valor: QUOTA,
            que: 'El que pagues cada mes, compris el que compris. Primer es cobren els interessos i, amb el que sobra, tornes una mica del que deus.',
        },
        pagada: {
            nom: 'Quota pagada',
            unitat: '€',
            valor: QUOTA,
            que: 'El que has pagat al novembre. Una part són els interessos, i només la resta fa baixar el que deus.',
        },
        tornat: {
            nom: 'El que serveix per deure menys',
            unitat: '€',
            op: 'resta',
            de: ['pagada', 'interessos'],
        },
        deute: {
            nom: 'Saldo pendent actual',
            unitat: '€',
            op: 'deuteNou',
            de: ['deuteAbans', 'interessos', 'compres', 'pagada'],
            que: 'El que deus ara, en total. És el nombre més important del paper, encara que la quota hi surti molt més grossa.',
        },
        limit: {
            nom: 'Límit de crèdit',
            unitat: '€',
            decimals: 0,
            valor: 2000,
            que: 'El màxim que et deixen deure amb aquesta targeta. Si vols, pots demanar que l’abaixin.',
        },
        disponible: {
            nom: 'Crèdit disponible',
            unitat: '€',
            op: 'resta',
            de: ['limit', 'deute'],
            que: 'El que encara et deixarien gastar. No són diners teus: si els gastes, els deuràs.',
        },

        // A partir d'ara, si no es compra res més
        mesos: {
            nom: 'Mesos que falten',
            unitat: 'mesos',
            op: 'mesosFinsAcabar',
            de: ['deute', 'tin', 'quota'],
            que: 'Si no compres res més. Cada compra nova hi afegeix mesos, perquè la quota no canvia.',
        },
        aPagar: {
            nom: 'Import total que pagaràs',
            unitat: '€',
            op: 'totalFinsAcabar',
            de: ['deute', 'tin', 'quota'],
            que: 'Tot el que hauràs pagat el dia que ja no deguis res: el deute i els interessos.',
        },
        interessosFuturs: {
            nom: 'Interessos que pagaràs',
            unitat: '€',
            op: 'resta',
            de: ['aPagar', 'deute'],
            que: 'El que et costarà anar pagant a poc a poc.',
        },
        ...perCada(AUGMENTS, augment => ({
            [`augment${augment}`]: { nom: 'Augment de la quota', unitat: '%', decimals: 0, valor: augment },
            [`quota${augment}`]: {
                nom: `Quota, un ${augment} % més alta`,
                unitat: '€',
                decimals: 0,
                op: 'apuja',
                de: ['quota', `augment${augment}`],
            },
            [`mesos${augment}`]: {
                nom: 'Mesos que faltarien',
                unitat: 'mesos',
                op: 'mesosFinsAcabar',
                de: ['deute', 'tin', `quota${augment}`],
            },
            [`aPagar${augment}`]: {
                nom: 'Import total que pagaries',
                unitat: '€',
                op: 'totalFinsAcabar',
                de: ['deute', 'tin', `quota${augment}`],
            },
        })),
        estalvi: {
            nom: 'El que t’estalviaries pagant el doble',
            unitat: '€',
            op: 'resta',
            de: ['aPagar', 'aPagar100'],
        },
        quotaAny: {
            nom: 'Quota per acabar en un any',
            unitat: '€',
            op: 'quota',
            de: ['deute', 'tin', 'mesosAny'],
        },
        aPagarAny: {
            nom: 'Total, si acabes en un any',
            unitat: '€',
            op: 'producte',
            de: ['quotaAny', 'mesosAny'],
        },
        ...perCada(ANYS, any => ({
            [`any${any}`]: { nom: `Mesos de ${any} anys`, unitat: 'mesos', valor: 12 * any },
            [`deute${any}`]: {
                nom: `El que deuràs d’aquí a ${any} anys`,
                unitat: '€',
                op: 'quedaria',
                de: ['deute', 'tin', 'quota', `any${any}`],
            },
        })),

        // Treure diners d'un caixer
        pctCaixer: { nom: 'Comissió del caixer', unitat: '%', decimals: 0, valor: 4 },
        minimCaixer: { nom: 'Comissió mínima del caixer', unitat: '€', decimals: 0, valor: 3 },
    };

    /** La quota d'ara i el doble, a la pissarra i de costat. */
    const apunts = {
        columnes: ['Com ara', 'El doble'],
        files: [
            ['Cada mes', 'quota', 'quota100'],
            ['Durant', 'mesos', 'mesos100'],
            ['En total', 'aPagar', 'aPagar100'],
        ],
    };
    /** Els mesos que caldrien si no hi hagués interessos. */
    const senseInteressos = m => Math.ceil(m.valor('deute') / m.valor('quota'));

    const investiga = {
        obre: {
            titol: 'L’extracte de la targeta',
            text: 'Compres amb aquesta targeta i, passi el que passi, només pagues {quota} cada mes. Als dos papers hi ha més de {nombres} nombres; en {passos} preguntes sabràs on van els teus {quota}.',
            accio: 'Investiguem-lo',
        },
        preguntes: [
            {
                text: 'Deus {deute} i pagues {quota} cada mes. Si no compres res més, quan diries que acabaràs?',
                vota: [UNS_TRES, UNS_QUATRE, UNS_DEU],
                mira: 'tot',
                perque: 'D’acord. Ara ho buscarem i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'Primer, què ha passat al novembre. Quants interessos t’han cobrat?',
                toca: ['interessos'],
                mira: 'resum',
                pista: 'No són les compres: és el que et costa deure diners.',
                perque: 'T’han cobrat {interessos}: gairebé la meitat dels {quota} que has pagat. Només els altres {tornat} han servit per deure menys.',
                groc: ['pagada'],
            },
            {
                text: 'I quant has gastat amb la targeta aquest mes?',
                toca: ['compres'],
                mira: 'resum',
                pista: 'És la suma de tot el que has comprat.',
                perque: 'Has gastat {compres}, i també ho deus. Per això, encara que hagis pagat la quota, ara deus més que fa un mes: {deute}.',
                blau: ['deuteAbans', 'deute'],
            },
            {
                text: 'Si no compres res més, quants mesos et falten per acabar de pagar?',
                toca: ['mesos'],
                mira: 'previsio',
                pista: 'És a la mateixa llista que la quota d’ara.',
                perque: m =>
                    `Són {mesos}, ${m.valor('mesos') / 12} anys. Si no hi hagués interessos, amb ${senseInteressos(m)} n’hi hauria prou: els altres ${m.valor('mesos') - senseInteressos(m)} són per culpa seva.`,
                blau: ['quota'],
            },
            {
                text: 'I quan acabis, quant hauràs pagat en total?',
                toca: ['aPagar'],
                mira: 'previsio',
                pista: 'És més del que deus: també hi ha els interessos.',
                perque: 'Hauràs pagat {aPagar} per un deute de {deute}. La diferència, {interessosFuturs}, són els interessos.',
                blau: ['deute', 'interessosFuturs'],
            },
            {
                text: 'Si cada mes paguessis el doble, quant pagaries en total?',
                toca: ['aPagar100'],
                mira: 'augments',
                pista: 'El doble és un 100 % més.',
                perque: 'Pagaries {aPagar100}: {estalvi} menys. I acabaries en {mesos100} en comptes de {mesos}.',
                apunts,
            },
            {
                text: 'I com s’ha de pagar perquè no et cobrin cap interès?',
                toca: ['deCop'],
                mira: 'maneres',
                pista: 'Busca on diu 0 %.',
                perque: 'Tot a final de mes. Així la targeta no costa res: compres avui i ho pagues uns quants dies després.',
            },
        ],
        final: {
            titol: 'Quota petita, deute llarg',
            text: {
                [UNS_TRES]:
                    'És el que surt si divideixes {deute} entre {quota}. Però una part de cada quota se’n va en interessos: per això són 4 anys.',
                [UNS_QUATRE]:
                    'L’has encertada! Sense interessos serien menys de tres. Com més petita és la quota, més part se’n va en interessos.',
                [UNS_DEU]: 'Són 4 anys. Però amb una quota de 25 €, en comptes de {quota}, sí que serien 10.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'deute',
                mira: 'resum',
                pista: 'Al que devies, suma-hi els interessos i les compres, i resta-hi la quota.',
            },
            {
                text: 'Si la quota fos de 19 €, quan acabaries de pagar?',
                tria: ['Mai', 'D’aquí a uns 5 anys', 'D’aquí a uns 10 anys'],
                mira: 'resum',
                pista: 'Compara la quota amb els interessos d’aquest mes.',
                perque: 'Només d’interessos ja et cobren {interessos}. Amb 19 € no els pagaries ni tots: cada mes deuries una mica més.',
                groc: ['interessos'],
            },
            {
                text: 'T’han robat la cartera, amb la targeta a dins. Quin telèfon has de buscar?',
                toca: ['robada'],
                mira: 'full2',
                pista: 'Hi ha un telèfon per a quan la perds o te la prenen.',
                perque: 'És obert les 24 hores. Des del moment que avises, si algú fa servir la targeta, ja no ho pagues tu.',
            },
            {
                falta: 'disponible',
                mira: 'credit',
                pista: 'Del límit, resta-hi el que ja deus.',
                perque: 'No són diners teus: són els que encara et deixarien deure.',
            },
            {
                falta: 'interessos',
                mira: 'resum',
                pista: m =>
                    `Divideix el que devies entre 100 i multiplica-ho per ${m.numero('tinMes')}, l’interès de cada mes.`,
            },
            {
                text: `Treus ${DEL_CAIXER} € d’un caixer amb aquesta targeta. Quina comissió et cobren?`,
                escriu: m => Math.max(m.valor('minimCaixer'), (DEL_CAIXER * m.valor('pctCaixer')) / 100),
                unitat: '€',
                mira: 'comissions',
                pista: m => `Calcula el ${m.text('pctCaixer')} de ${DEL_CAIXER} €. Arriba al mínim?`,
                perque: `El {pctCaixer} de ${DEL_CAIXER} € són 2 €, però el mínim són {minimCaixer}. I els ${DEL_CAIXER} € són deute: fan interessos des del primer dia.`,
                blau: ['pctCaixer', 'minimCaixer'],
            },
            {
                text: '«T’apugem el límit fins a 4.000 €!» Què vol dir?',
                tria: ['Que podràs deure el doble', 'Que et regalen 2.000 €', 'Que pagaràs menys interessos'],
                mira: 'anunciLimit',
                pista: 'Pensa què és el límit: els diners que tens o els que pots deure?',
                perque: 'Cada euro que gastis l’has de tornar, i amb interessos. No has de dir que sí: el límit pot quedar com està.',
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Quan t’arribi un extracte, mira el que deus, no la quota. I si pots, paga-ho tot a final de mes: és l’única manera que no té interessos.',
        },
    };

    // ── «I si…?»: es mou la quota i es veu com baixa el deute, any rere any ─
    const mouQuota = {
        nom: 'Quota de cada mes',
        unitat: '€',
        decimals: 0,
        min: 25,
        max: 200,
        pas: 5,
        inici: m => m.valor('quota'),
        canvia: quota => ({ quota }),
    };
    const faltaran = [{ id: 'mesos', nom: 'Et falten' }];
    const prova = {
        nom: 'I si pagues més?',
        capcalera: {
            logo: 'baldufa',
            emissor: 'Targeta Baldufa',
            titol: 'El deute, passat a net',
            detall: 'Des de l’1 de desembre de 2026, sense comprar res més',
        },
        full: [
            {
                tipus: 'barres',
                id: 'dibuixDeute',
                titol: 'El que deus, any rere any',
                ara: 'deute',
                barres: [
                    { id: 'deute', etiqueta: 'Ara' },
                    ...ANYS.map(any => ({ id: `deute${any}`, etiqueta: any === 1 ? '1 any' : `${any} anys` })),
                ],
                files: [
                    { nom: 'Deus ara', nombres: ['deute'] },
                    { nom: 'Quota de cada mes', nombres: ['quota'] },
                    { nom: 'Et falten', nombres: ['mesos'] },
                    { nom: 'Pagaràs, en total', nombres: ['aPagar'], destaca: true },
                ],
            },
            {
                tipus: 'parts',
                titol: 'De què està fet el total',
                columnes: ['€'],
                barres: [{ parts: ['deute', 'interessosFuturs'] }],
                files: [
                    { nom: 'El que deus', nombres: ['deute'] },
                    { nom: 'Interessos', nombres: ['interessosFuturs'] },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Quina quota has de pagar per acabar en un any o menys?',
                ajuda: 'És el mateix deute, passat a net. Cada barra és el que deuràs aquell any.',
                mou: mouQuota,
                fet: m => m.valor('mesos') <= 12,
                fins: 125,
                resultats: faltaran,
                mira: 'dibuixDeute',
                perque: 'Amb {quota} acabes en {mesos} en comptes de {abans}. En total pagues {aPagar}: només {interessosFuturs} d’interessos.',
            },
            {
                text: 'I ara al revés: abaixa la quota fins que triguis més de 10 anys.',
                mou: mouQuota,
                fet: m => m.valor('mesos') > 120,
                fins: 25,
                resultats: faltaran,
                mira: 'dibuixDeute',
                perque: 'Pagues {aPagar}, més del doble del que deus. I amb una quota de 21 € no acabaries mai.',
            },
            {
                text: `Compra un patinet de ${PATINET} € amb la targeta i deixa la quota com estava. Quant puja el total?`,
                mou: {
                    nom: 'Preu del patinet',
                    unitat: '€',
                    decimals: 0,
                    min: 0,
                    max: 600,
                    pas: 50,
                    inici: () => 0,
                    canvia: (preu, m) => ({ compres: m.valor('compres') + preu }),
                },
                fet: (m, inicial) => Math.abs(m.valor('compres') - inicial.valor('compres') - PATINET) < 0.01,
                fins: PATINET,
                resultats: [{ id: 'aPagar', nom: 'Pagaràs, en total' }],
                mira: 'dibuixDeute',
                perque: 'Puja tant que el patinet t’acabaria costant més de 1.000 €. I trigaries {mesos} a no deure res.',
            },
        ],
        final: {
            titol: 'Ja saps què fa durar un deute',
            text: 'Una quota petita. Primer paga els interessos i, si és petita, gairebé no en queda res per tornar el que deus.',
        },
    };

    return { nom: 'La targeta de crèdit', grup: 'deutes', nodes, investiga, practica, prova };
})();
