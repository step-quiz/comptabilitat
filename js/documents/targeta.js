/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/targeta.js
 * ROL: L'extracte d'una targeta que es paga amb una quota fixa («revolving»): cada mes es paga
 *      el mateix, compris el que compris, i la resta queda a deure amb interessos. Gairebé
 *      la meitat de la quota se'n va en interessos, i el deute triga anys a acabar-se. Si
 *      no es canvia res, es paga com si ja no s'hi comprés res més.
 *      La targeta és inventada; l'interès és com els de finals de 2026 (TAE del 20 al 26 %).
 *      A Batxillerat, el deute mes a mes i les seves asímptotes; a la universitat, el que el
 *      paper calla, la llei de la usura i què s'ha de fer amb un deute així.
 * DEPENDÈNCIES: js/documents/documents.js, js/documents/credits.js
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

        // ── El deute, mes a mes, amb la quota d'ara ────────────────────────
        mes: { nom: 'Mesos que fa que pagues', unitat: 'mesos', valor: 0 },
        deuteMes: opera('El que deuràs', '€', 'quedaria', ['deute', 'tin', 'quota', 'mes']),
        interessosProxims: opera('Interessos del mes que ve', '€', 'percentatge', ['tinMes', 'deute']),

        // ── Comprar cada mes una mica i pagar la quota ─────────────────────
        compresMes: { nom: 'El que compres cada mes', unitat: '€', decimals: 0, valor: 120 },
        quotaNeta: opera('La quota, menys les compres', '€', 'resta', ['quota', 'compresMes']),
        deuteUnAny: opera('El que deuràs d’aquí a un any', '€', 'queda', ['deute', 'tin', 'quotaNeta', 'any1'], {
            decimals: 0,
        }),

        // ── Un banc que et deixa els diners per pagar la targeta de cop ────
        tinNou: { nom: 'TIN del préstec nou', unitat: '%', valor: 19.92 },
        mesosNou: opera('Mesos amb el préstec nou', 'mesos', 'mesosFinsAcabar', ['deute', 'tinNou', 'quota']),
        totalNou: opera('Total amb el préstec nou', '€', 'totalFinsAcabar', ['deute', 'tinNou', 'quota']),
        interessosNou: opera('Interessos del préstec nou', '€', 'resta', ['totalNou', 'deute']),
    };

    // ── Els mateixos càlculs, amb uns altres nombres ───────────────────────
    const { QUOTA: FORMULA, DEUTE } = Credits;
    const { mesosFinsAcabar } = Operacions;
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const sencer = x => Format.numero(x, {});
    const cadaMes = m => m.valor('tinMes') / 100; // l'interès d'un mes, en tant per u
    const PAGANT = 100; // € cada mes
    const PUNTS = { tens: 1340, valen: 2.68 }; // els que diu el paper
    const perPagarInteressos = m => (m.valor('interessos') * PUNTS.tens) / PUNTS.valen;
    const PART = 0.05; // del que es deu: el que cobra cada mes una altra targeta
    const raoAmbPart = m => (1 + cadaMes(m)) * (1 - PART);
    const tornesDelCaixer = m => DEL_CAIXER * (1 + cadaMes(m)) + m.valor('minimCaixer');
    const COMPRES_CADA_MES = 120; // €
    /** Mesos comprant sempre el mateix i pagant la quota, fins que no queda crèdit. */
    function finsAlLimit(m) {
        let mesos = 0;
        for (let deute = m.valor('deute'); deute < m.valor('limit'); mesos++)
            deute += deute * cadaMes(m) + COMPRES_CADA_MES - m.valor('quota');
        return mesos;
    }
    const MITJANA = { tin: 18.27, marge: 6 }; // Banc d'Espanya, setembre de 2026; i els punts del Tribunal Suprem
    const ESTALVIS = 2; // % que donen cada any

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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Hi ha un deute que, pagant {quota} cada mes, no baixaria mai, encara que no compressis res més. Quin?',
                escriu: m => m.valor('quota') / cadaMes(m),
                unitat: '€',
                marge: 0.5,
                mira: 'full1',
                mostra: 'interes',
                pista: 'Si x és el deute, quants interessos et cobren cada mes? Haurien de ser la quota sencera.',
                perque: m =>
                    `Amb {resposta}, els interessos de cada mes són {quota}: la quota sencera. El teu límit és de {limit}, i l’empresa te’l vol apujar fins a ${sencer(2 * m.valor('limit'))} €.`,
                formula: m => `x · ${tantPerU(m.valor('tinMes'), 4)} = ${m.numero('quota')}`,
                blau: ['tinMes'],
            },
            {
                nivell: 2,
                text: `Si paguessis ${PAGANT} € cada mes, i no compressis res més, en quants mesos acabaries?`,
                ajuda: 'Q és la quota; C, el que deus ara; n, els mesos, i la i és l’interès d’un mes.',
                dada: FORMULA,
                escriu: m => mesosFinsAcabar.calcula(m.valor('deute'), m.valor('tin'), PAGANT),
                unitat: 'mesos',
                mira: 'full2',
                mostra: 'augments',
                pista: 'Posa els nombres del paper a la fórmula i aïlla la n. L’última quota pot ser més petita.',
                perque: m =>
                    `En {resposta}, i no en ${m.valor('mesos')}. El paper només porta els exemples que demana la llei, però amb la fórmula pots provar la quota que vulguis.`,
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 14,8',
                blau: ['mesos100', 'mesosAny'],
            },
            {
                nivell: 2,
                text: 'Si pagues el doble cada mes, acabes en la meitat de temps?',
                tria: ['En menys de la meitat', 'Just en la meitat', 'En més de la meitat'],
                mira: 'full2',
                mostra: 'augments',
                pista: 'De la primera quota, quants euros són interessos? I de la que fa el doble?',
                perque: m => {
                    const [ara, doble] = ['quota', 'quota100'].map(id => m.valor(id) - m.valor('interessosProxims'));
                    return `Els interessos del mes no depenen de la quota. Per això, dels {quota} només ${dec(ara)} serveixen per deure menys; de {quota100}, ${dec(doble)}: més del triple. Acabes en {mesos100}, i no en 24.`;
                },
                blau: ['quota100', 'mesos100'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El paper diu: «{quota} i ni un euro més, compris el que compris!». És mentida?',
                tria: [
                    'No, però calla que el deute creix',
                    'Sí: pagaràs més cada mes',
                    'No: la resta la paga l’empresa',
                ],
                mira: 'tot',
                mostra: 'evolucio',
                pista: 'Cada mes has pagat la quota. Mira què li ha passat al deute.',
                perque: 'La quota és aquesta, però les compres i els interessos s’afegeixen al deute: en cinc mesos ha passat de {saldoJuny} a {deute}.',
                font: 'Llei 3/1991, de competència deslleial, article 7: callar una informació important també és enganyar.',
                blau: ['saldoJuny', 'deute'],
            },
            {
                nivell: 3,
                text: `Si cada mes compres ${COMPRES_CADA_MES} € i en pagues {quota}, en quants mesos arribes al límit de crèdit?`,
                ajuda: 'Ho pots fer amb un full de càlcul: una fila per a cada mes.',
                escriu: finsAlLimit,
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'credit',
                pista: 'A cada fila, el que deus: el d’abans, més els interessos, més les compres, menys la quota.',
                perque: m =>
                    `En {resposta}. Llavors ja no hi podràs comprar res, però continuaràs devent {limit}. Amb una quota de {quota}, trigaries ${sencer(mesosFinsAcabar.calcula(m.valor('limit'), m.valor('tin'), m.valor('quota')) / 12)} anys a tornar-los.`,
                formula: m =>
                    `D_{n + 1} = D_{n} · ${dec(1 + cadaMes(m), 4)} + ${COMPRES_CADA_MES} − ${m.numero('quota')}`,
                blau: ['deute', 'limit'],
            },
            {
                nivell: 3,
                text: `Per al Tribunal Suprem, una targeta així és usura si supera en ${MITJANA.marge} punts la mitjana, que el setembre del 2026 era del ${dec(MITJANA.tin)} %. Ho és?`,
                tria: [
                    `No: hauria de passar del ${dec(MITJANA.tin + MITJANA.marge)} %`,
                    'Sí: passa de la mitjana',
                    'Sí: ho és qualsevol interès de més del 20 %',
                ],
                mira: 'tot',
                mostra: 'interes',
                pista: 'Suma els punts a la mitjana i compara-ho amb la TAE.',
                perque: 'És cara, però no prou. Si ho fos, el contracte seria nul: només hauries de tornar els diners que t’han deixat, sense cap interès. Molta gent ho ha reclamat i ha guanyat.',
                font: 'Llei de 23 de juliol de 1908, de repressió de la usura, i sentència 258/2023 del Tribunal Suprem.',
                blau: ['tae'],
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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Quants euros hauries de gastar en un mes perquè els punts et paguessin els interessos, {interessos}?',
                ajuda: 'Sense decimals. Toca el paper per acostar-t’hi.',
                escriu: perPagarInteressos,
                unitat: '€',
                decimals: 0,
                marge: 20,
                mira: 'full2',
                mostra: 'punts',
                pista: 'Cada euro que gastes és un punt. I quants diners val un punt?',
                perque: m =>
                    `{resposta}! Els punts et tornen un ${dec((100 * PUNTS.valen) / PUNTS.tens, 1)} % del que gastes. En canvi, el que deus et costa un {tinMes} cada mes.`,
                formula: [`{${dec(PUNTS.valen)}}/{${sencer(PUNTS.tens)}} = 0,002`, `{19,92}/{0,002} = 9.960`],
                blau: ['puntsTots', 'puntsValen'],
            },
            {
                nivell: 2,
                text: `Una altra targeta, amb el mateix interès, et fa pagar cada mes un ${sencer(100 * PART)} % del que deus. En quants mesos deuries la meitat, si no compressis res més?`,
                escriu: m => Math.ceil(Math.log(0.5) / Math.log(raoAmbPart(m))),
                unitat: 'mesos',
                mira: 'full1',
                mostra: 'interes',
                pista: 'Cada mes, primer creix amb els interessos i després baixa un 5 %. Per quin nombre es multiplica el deute?',
                perque: m =>
                    `En {resposta}. És una progressió geomètrica de raó ${dec(raoAmbPart(m), 4)}: el deute es fa cada vegada més petit, però no arriba mai a zero. I cada mes pagues menys.`,
                formula: m => [
                    `${dec(1 + cadaMes(m), 4)} · ${dec(1 - PART)} = ${dec(raoAmbPart(m), 4)}`,
                    `n = {log 0,5}/{log ${dec(raoAmbPart(m), 4)}} = ${dec(Math.log(0.5) / Math.log(raoAmbPart(m)), 1)}`,
                ],
                blau: ['tinMes'],
            },
            {
                nivell: 2,
                text: `Treus ${DEL_CAIXER} € d’un caixer amb la targeta i els tornes al cap d’un mes. Amb la comissió i els interessos, quina TAE pagues?`,
                ajuda: 'Sense decimals. Toca el paper per acostar-t’hi.',
                escriu: m => 100 * ((tornesDelCaixer(m) / DEL_CAIXER) ** 12 - 1),
                unitat: '%',
                decimals: 0,
                marge: 3,
                mira: 'full2',
                mostra: 'comissions',
                pista: 'Quants euros has de tornar? I si aquest creixement es repetís cada mes, durant un any?',
                perque: m =>
                    `Un {resposta}: per tenir ${DEL_CAIXER} € durant un mes, en tornes ${dec(tornesDelCaixer(m))}. Una comissió de {minimCaixer} sembla petita, però en un import petit és molt.`,
                formula: m =>
                    `({${dec(tornesDelCaixer(m))}}/{${DEL_CAIXER}})^{12} − 1 = ${dec((tornesDelCaixer(m) / DEL_CAIXER) ** 12 - 1)}`,
                blau: ['pctCaixer', 'minimCaixer'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: m =>
                    `Deus ${sencer(m.valor('deute'))} € a la targeta i tens ${sencer(m.valor('deute'))} € d’estalvis, que et donen un ${ESTALVIS} % l’any. Què et convé més?`,
                tria: [
                    'Pagar tota la targeta',
                    'Guardar els estalvis i pagar la quota',
                    'És igual: són els mateixos diners',
                ],
                mira: 'tot',
                mostra: 'interes',
                pista: 'Què et donen els estalvis en un any? I què et costa el deute?',
                perque: m =>
                    `En un any, els estalvis donen ${sencer((m.valor('deute') * ESTALVIS) / 100)} €; el deute, si no en tornes res, en costa ${sencer((m.valor('deute') * m.valor('tae')) / 100)}. Si no et vols quedar sense res, paga’n una part: cada euro que tornes compta.`,
                blau: ['tae'],
            },
            {
                nivell: 3,
                text: 'El segon full explica quant t’estalviaries amb una quota més alta. Per què l’hi posen?',
                tria: ['Perquè ho mana la llei', 'Perquè volen que acabis abans', 'Perquè els ho has demanat'],
                mira: 'tot',
                mostra: 'augments',
                pista: 'Si apugessis la quota, qui hi guanyaria i qui hi perdria?',
                perque: 'Cada tres mesos han de dir quan acabaràs, quant pagaràs i què passaria si paguessis més. A ells no els convé: si acabes abans, cobren {estalvi} menys d’interessos.',
                font: 'Ordre EHA/2899/2011, de transparència dels serveis bancaris, article 33 quinquies.',
                blau: ['quota100', 'aPagar100'],
            },
            {
                nivell: 3,
                text: 'T’han robat la targeta i, abans que hi truquessis, algú hi ha gastat 400 €. Quant has de pagar tu, com a màxim?',
                tria: ['50 €', 'Els 400 €', 'Res'],
                mira: 'tot',
                mostra: 'telefons',
                pista: 'La llei reparteix aquesta pèrdua entre tu i l’empresa, però no a parts iguals.',
                perque: 'I del que hi gastin després que hagis trucat, res. Però si tenies el PIN apuntat al costat de la targeta, ho pots haver de pagar tot: és una negligència greu.',
                font: 'Reial decret llei 19/2018, de serveis de pagament, article 46.',
                blau: ['robada'],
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
            logo: 'ponent',
            emissor: 'Targeta Ponent',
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
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaDeute',
                titol: 'El que deuràs, mes a mes',
                x: { id: 'mes', fins: 48, pas: 1, marques: [0, 12, 24, 36, 48] },
                eix: 500,
                corbes: [{ id: 'deuteMes', nom: 'El deute', on: 14 }],
                files: [
                    { nom: 'Mesos que fa que pagues', nombres: ['mes'] },
                    { nom: 'Deuràs', nombres: ['deuteMes'], corba: 1 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaTotal',
                titol: 'El que pagaràs en total, segons la quota',
                x: { id: 'quota', des: 22, fins: 60, pas: 1, marques: [30, 40, 50, 60] },
                eix: 1000,
                corbes: [{ id: 'aPagar', nom: 'En total', on: 45 }],
                files: [
                    { nom: 'Quota de cada mes', nombres: ['quota'] },
                    { nom: 'Pagaràs, en total', nombres: ['aPagar'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaCompres',
                titol: 'El que deuràs, segons el que compres',
                x: { id: 'compresMes', fins: 120, pas: 10, marques: [0, 20, 40, 60, 80, 100, 120] },
                eix: 500,
                corbes: [
                    { id: 'deuteUnAny', nom: 'D’aquí a un any', on: 100 },
                    { id: 'deute', nom: 'Ara', on: 115 },
                ],
                files: [
                    { nom: 'Compres de cada mes', nombres: ['compresMes'] },
                    { nom: 'D’aquí a un any', nombres: ['deuteUnAny'], corba: 1 },
                    { nom: 'Ara', nombres: ['deute'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaBanc',
                titol: 'Els interessos, segons el TIN del préstec nou',
                x: { id: 'tinNou', des: 1.92, fins: 19.92, pas: 1, marques: [5, 10, 15] },
                eix: 200,
                corbes: [{ id: 'interessosNou', nom: 'Interessos', on: 17.92 }],
                files: [
                    { nom: 'TIN del préstec nou', nombres: ['tinNou'] },
                    { nom: 'Et falten', nombres: ['mesosNou'] },
                    { nom: 'Interessos, en total', nombres: ['interessosNou'], corba: 1 },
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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Si no compres res més, quin és el primer mes que deuràs menys de la meitat?',
                mou: {
                    nom: 'Mesos que fa que pagues',
                    unitat: 'mesos',
                    min: 0,
                    max: 48,
                    pas: 1,
                    inici: m => m.valor('mes'),
                    canvia: mes => ({ mes }),
                    punt: true,
                },
                fet: primerCop('mes', -1, m => m.valor('deuteMes') < m.valor('deute') / 2),
                fins: 29,
                resultats: [{ id: 'deuteMes', nom: 'Deuràs' }],
                mira: 'corbaDeute',
                perque: m =>
                    `El ${m.valor('mes')}, i no el ${m.valor('mesos') / 2}, que és la meitat del temps. Al principi, més de la meitat de la quota són interessos. Després, el deute baixa cada vegada més de pressa.`,
                formula: DEUTE,
            },
            {
                nivell: 2,
                text: 'Abaixa la quota fins que acabis pagant, en total, més del doble del que deus.',
                mou: { ...mouQuota, min: 22, max: 60, pas: 1 },
                fet: primerCop('quota', 1, m => m.valor('aPagar') > 2 * m.valor('deute')),
                fins: 27,
                resultats: [
                    { id: 'aPagar', nom: 'Pagaràs, en total' },
                    { id: 'mesos', nom: 'Et falten' },
                ],
                mira: 'corbaTotal',
                perque: 'Amb {quota}. Com més s’acosta la quota als {interessosProxims} d’interessos, més creix el total, sense límit: és una asímptota. Amb una quota més petita, no acabaries mai.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Vols continuar comprant amb la targeta i pagant {quota} cada mes. Quant hi pots gastar cada mes, com a màxim, sense que el deute creixi?',
                mou: {
                    nom: 'El que compres cada mes',
                    unitat: '€',
                    decimals: 0,
                    min: 0,
                    max: 120,
                    pas: 2,
                    inici: m => m.valor('compresMes'),
                    canvia: compresMes => ({ compresMes }),
                },
                fet: primerCop('compresMes', 2, m => m.valor('deuteUnAny') <= m.valor('deute')),
                fins: 18,
                resultats: [{ id: 'deuteUnAny', nom: 'Deuràs, en un any' }],
                mira: 'corbaCompres',
                perque: 'Uns {compresMes}. Dels {quota} que pagues, {interessosProxims} són interessos, i només queda la resta. I així no tornes res: per deure menys, hi has de gastar encara menys.',
            },
            {
                nivell: 3,
                text: m =>
                    `Un banc et deixa els ${sencer(m.valor('deute'))} € per pagar la targeta de cop, i continues pagant {quota} cada mes. Amb quin TIN pagaries la meitat d’interessos?`,
                mou: {
                    nom: 'TIN del préstec nou',
                    unitat: '%',
                    min: 1.92,
                    max: 19.92,
                    pas: 1,
                    inici: m => m.valor('tinNou'),
                    canvia: tinNou => ({ tinNou }),
                },
                fet: primerCop('tinNou', 1, m => m.valor('interessosNou') <= m.valor('interessosFuturs') / 2),
                fins: 11.92,
                resultats: [{ id: 'interessosNou', nom: 'Interessos, en total' }],
                mira: 'corbaBanc',
                perque: 'Amb un {tinNou}: {interessosNou} en comptes de {interessosFuturs}. Hi ha bancs que en cobren menys d’un 8. Però només serveix si no tornes a omplir la targeta: si no, deuràs dues coses.',
            },
        ],
        final: {
            titol: 'Ja saps què fa durar un deute',
            text: 'Una quota petita. Primer paga els interessos i, si és petita, gairebé no en queda res per tornar el que deus.',
        },
    };

    return { nom: 'La targeta de crèdit', grup: 'deutes', nodes, investiga, practica, prova };
})();
