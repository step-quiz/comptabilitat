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
            'Vas comprar aquestes sabatilles en un moment, però les aniràs pagant durant anys, amb la resta del deute.',
        ],
        [
            'series',
            'Subscripció de sèries',
            8.99,
            'Aquesta subscripció te la cobren cada mes, encara que no la facis servir.',
        ],
        ['concert', 'Entrada d’un concert', 38, 'El concert només dura una nit. En canvi, el deute dura molts mesos.'],
        ['pizza', 'Pizzeria', 13.14, 'Ja t’has menjat la pizza, però encara l’has de pagar.'],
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
            que: 'Són els diners que devies l’1 de novembre, per les compres que havies fet abans.',
        },
        tin: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            valor: 19.92,
            que: 'És l’interès que et cobren cada any pels diners que deus. L’interès d’un préstec d’un banc sol ser de menys de la meitat.',
        },
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        tinMes: {
            nom: 'Interès de cada mes',
            unitat: '%',
            op: 'quocient',
            de: ['tin', 'mesosAny'],
            que: 'És el TIN, dividit entre 12 mesos. Per tant, és el tant per cent que et cobren cada mes pels diners que deus.',
        },
        tae: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'taeDelTin',
            de: ['tin'],
            que: 'És el que et costa deure diners durant tot un any. La TAE és més alta que el TIN, perquè els interessos que no pagues també fan interessos.',
        },
        interessos: {
            nom: 'Interessos del mes',
            unitat: '€',
            op: 'percentatge',
            de: ['tinMes', 'deuteAbans'],
            que: 'És el que et cobren aquest mes per deure diners. Aquests euros no et serveixen per tornar el deute.',
        },
        ...perCada(SALDOS, ([mes, quan, valor]) => ({
            [`saldo${mes}`]: {
                nom: `El que devies a final ${quan}`,
                unitat: '€',
                valor,
                que: 'Aquell mes també vas pagar la quota. Però les compres i els interessos sumaven més que la quota, i el deute va créixer.',
            },
        })),
        ...perCada(COMPRES, ([clau, nom, valor, que]) => ({ [clau]: { nom, unitat: '€', valor, que } })),
        compres: {
            nom: 'Compres del mes',
            unitat: '€',
            op: 'suma',
            de: COMPRES.map(([clau]) => clau),
            que: 'És tot el que has comprat amb la targeta al novembre. Aquests diners també els deus.',
        },
        quota: {
            nom: 'Quota mensual',
            unitat: '€',
            decimals: 0,
            valor: QUOTA,
            que: 'És el que pagues cada mes, compris el que compris. Primer et cobren els interessos i, amb els diners que queden, tornes una mica del que deus.',
        },
        pagada: {
            nom: 'Quota pagada',
            unitat: '€',
            valor: QUOTA,
            que: 'És el que has pagat al novembre. Una part d’aquests diners són interessos, i només la resta fa baixar el deute.',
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
            que: 'És tot el que deus ara. És el nombre més important del paper, encara que la quota surti amb xifres molt més grosses.',
        },
        limit: {
            nom: 'Límit de crèdit',
            unitat: '€',
            decimals: 0,
            valor: 2000,
            que: 'És el màxim que pots deure amb aquesta targeta. Si vols, pots demanar que t’abaixin el límit.',
        },
        disponible: {
            nom: 'Crèdit disponible',
            unitat: '€',
            op: 'resta',
            de: ['limit', 'deute'],
            que: 'Són els diners que encara et deixarien gastar. No són diners teus: si els gastes, els hauràs de tornar.',
        },

        // A partir d'ara, si no es compra res més
        mesos: {
            nom: 'Mesos que falten',
            unitat: 'mesos',
            op: 'mesosFinsAcabar',
            de: ['deute', 'tin', 'quota'],
            que: 'Són els mesos que et falten per acabar de pagar, si no compres res més. Cada compra nova hi afegeix mesos, perquè la quota no canvia.',
        },
        aPagar: {
            nom: 'Import total que pagaràs',
            unitat: '€',
            op: 'totalFinsAcabar',
            de: ['deute', 'tin', 'quota'],
            que: 'És tot el que hauràs pagat el dia que ja no deguis res: el deute, i els interessos.',
        },
        interessosFuturs: {
            nom: 'Interessos que pagaràs',
            unitat: '€',
            op: 'resta',
            de: ['aPagar', 'deute'],
            que: 'És el que et costarà pagar el deute a poc a poc.',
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
            text: 'Compres amb aquesta targeta i, passi el que passi, només pagues {quota} cada mes. Hi ha un munt de nombres als papers. Et mostrarem, en uns quants passos, on van a parar aquests {quota}.',
            accio: 'Investiguem-lo',
        },
        preguntes: [
            {
                text: 'Deus {deute}, i pagues {quota} cada mes. Si no compres res més, quan creus que acabaràs de pagar?',
                vota: [UNS_TRES, UNS_QUATRE, UNS_DEU],
                mira: 'tot',
                perque: 'Al final sabràs si ho has encertat. Abans, però, et mostrarem què ha passat aquest mes.',
            },
            {
                text: 'En primer lloc, mira què ha passat al novembre. Quants euros t’han cobrat d’interessos?',
                toca: ['interessos'],
                mira: 'resum',
                pista: 'Els interessos no són les compres, sinó el que et costa deure diners. Busca la paraula «interessos».',
                perque: 'T’han cobrat {interessos}, gairebé la meitat dels {quota} que has pagat. Per tant, només els altres {tornat} t’han servit per deure menys diners.',
                groc: ['pagada'],
            },
            {
                text: 'I quants euros has gastat amb la targeta aquest mes?',
                toca: ['compres'],
                mira: 'resum',
                pista: 'Busca la línia on hi ha la suma de totes les compres.',
                perque: 'Has gastat {compres}, i aquests diners també els deus. Per això, encara que has pagat la quota, ara deus més diners que fa un mes: {deute}.',
                blau: ['deuteAbans', 'deute'],
            },
            {
                text: 'Si no compres res més, quants mesos et falten per acabar de pagar?',
                toca: ['mesos'],
                mira: 'previsio',
                pista: 'Mira la llista on hi ha la quota d’ara, i busca un nombre de mesos.',
                perque: m =>
                    `Et falten {mesos}, que són ${m.valor('mesos') / 12} anys. Si no et cobressin interessos, només et faltarien ${senseInteressos(m)} mesos. Per tant, els altres ${m.valor('mesos') - senseInteressos(m)} mesos són per culpa dels interessos.`,
                blau: ['quota'],
            },
            {
                text: 'Quan acabis de pagar, quants diners hauràs pagat en total?',
                toca: ['aPagar'],
                mira: 'previsio',
                pista: 'Has de pagar el que deus, i també els interessos. Per tant, busca un import més gran que el deute.',
                perque: 'Hauràs pagat {aPagar} per un deute de {deute}. La diferència, {interessosFuturs}, són els interessos.',
                blau: ['deute', 'interessosFuturs'],
            },
            {
                text: 'Si cada mes paguessis el doble de quota, quants diners pagaries en total?',
                toca: ['aPagar100'],
                mira: 'augments',
                pista: 'Cada línia és una quota més alta. Pagar el doble vol dir pagar un 100 % més.',
                perque: 'Pagaries {aPagar100}, que són {estalvi} menys. A més, acabaries de pagar en {mesos100}, en lloc de {mesos}.',
                apunts,
            },
            {
                text: 'De quina manera has de pagar, perquè no et cobrin interessos?',
                toca: ['deCop'],
                mira: 'maneres',
                pista: 'Cada línia és una manera de pagar, amb el seu interès. Busca un 0 %.',
                perque: 'Ho has de pagar tot a final de mes. Així la targeta no et costa res: compres avui, i ho pagues al cap d’uns quants dies.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Cada mes pagues {quota}, i no compres res més. Amb quin deute no acabaries mai de pagar, perquè sempre deuries el mateix?',
                escriu: m => m.valor('quota') / cadaMes(m),
                unitat: '€',
                marge: 0.5,
                mira: 'full1',
                mostra: 'interes',
                pista: 'Si x és el deute, escriu quants interessos et cobren cada mes. El deute no baixa si aquests interessos són iguals que la quota.',
                perque: m =>
                    `Amb un deute de {resposta}, els interessos de cada mes són {quota}, igual que la quota. Ara el límit de la targeta és de {limit}, però l’empresa el vol apujar fins a ${sencer(2 * m.valor('limit'))} €.`,
                formula: m => `x · ${tantPerU(m.valor('tinMes'), 4)} = ${m.numero('quota')}`,
                blau: ['tinMes'],
            },
            {
                nivell: 2,
                text: `Si cada mes paguessis ${PAGANT} €, i no compressis res més, en quants mesos acabaries de pagar?`,
                ajuda: 'Q és la quota; C són els diners que deus ara; n és el nombre de mesos, i la i és l’interès d’un mes.',
                dada: FORMULA,
                escriu: m => mesosFinsAcabar.calcula(m.valor('deute'), m.valor('tin'), PAGANT),
                unitat: 'mesos',
                mira: 'full2',
                mostra: 'augments',
                pista: 'Substitueix els nombres del paper a la fórmula, i aïlla la n. Si et surten decimals, arrodoneix cap amunt, perquè l’última quota pot ser més petita.',
                perque: m =>
                    `Acabaries en {resposta}, en lloc de ${m.valor('mesos')}. El paper només porta els exemples que demana la llei. En canvi, amb la fórmula pots provar la quota que vulguis.`,
                formula: 'n = −{log (1 − C · i / Q)}/{log (1 + i)} = 14,8',
                blau: ['mesos100', 'mesosAny'],
            },
            {
                nivell: 2,
                text: 'Si pagues el doble cada mes, acabes en la meitat de temps?',
                tria: ['En menys de la meitat', 'Just en la meitat', 'En més de la meitat'],
                mira: 'full2',
                mostra: 'augments',
                pista: 'Calcula quants euros de la quota són interessos, i quants euros et serveixen per deure menys. Després, fes el mateix amb una quota que sigui el doble.',
                perque: m => {
                    const [ara, doble] = ['quota', 'quota100'].map(id => m.valor(id) - m.valor('interessosProxims'));
                    return `Els interessos del mes no depenen de la quota. Dels {quota}, només ${dec(ara)} € et serveixen per deure menys. En canvi, de {quota100} te’n serveixen ${dec(doble)} €, més del triple. Per això acabes en {mesos100}, i no en 24.`;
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
                pista: 'Cada mes has pagat la quota. Mira al gràfic què li ha passat al deute.',
                perque: 'És veritat que només pagues aquesta quota. Però les compres i els interessos s’afegeixen al deute, que en cinc mesos ha passat de {saldoJuny} a {deute}.',
                font: 'Llei 3/1991, de competència deslleial, article 7: callar una informació important també és enganyar.',
                blau: ['saldoJuny', 'deute'],
            },
            {
                nivell: 3,
                text: `Cada mes compres ${COMPRES_CADA_MES} € amb la targeta, però només pagues la quota de {quota}. En quants mesos arribaràs al límit de crèdit?`,
                ajuda: 'Pots fer servir un full de càlcul, amb una fila per a cada mes.',
                escriu: finsAlLimit,
                unitat: 'mesos',
                mira: 'tot',
                mostra: 'credit',
                pista: 'A cada fila, calcula quants diners deus: els que devies a la fila d’abans, més els interessos, més les compres, menys la quota.',
                perque: m =>
                    `Hi arribaràs en {resposta}. Llavors ja no podràs comprar res més amb la targeta, però continuaràs devent {limit}. Amb una quota de {quota}, trigaries ${sencer(mesosFinsAcabar.calcula(m.valor('limit'), m.valor('tin'), m.valor('quota')) / 12)} anys a tornar aquests diners.`,
                formula: m =>
                    `D_{n + 1} = D_{n} · ${dec(1 + cadaMes(m), 4)} + ${COMPRES_CADA_MES} − ${m.numero('quota')}`,
                blau: ['deute', 'limit'],
            },
            {
                nivell: 3,
                text: `El Tribunal Suprem diu que una targeta així és usura si supera en ${MITJANA.marge} punts l’interès mitjà, que el setembre del 2026 era d’un ${dec(MITJANA.tin)} %. Aquesta targeta és usura?`,
                tria: [
                    `No: hauria de passar del ${dec(MITJANA.tin + MITJANA.marge)} %`,
                    'Sí: passa de la mitjana',
                    'Sí: ho és qualsevol interès de més del 20 %',
                ],
                mira: 'tot',
                mostra: 'interes',
                pista: 'Suma els punts a l’interès mitjà, i compara el resultat amb la TAE de la targeta.',
                perque: 'És una targeta cara, però no prou per ser usura. Si ho fos, el contracte seria nul, i només hauries de tornar els diners que t’han deixat, sense interessos. Molta gent ho ha reclamat, i ha guanyat.',
                font: 'Llei de 23 de juliol de 1908, de repressió de la usura, i sentència 258/2023 del Tribunal Suprem.',
                blau: ['tae'],
            },
        ],
        final: {
            titol: 'Amb una quota petita, el deute dura molt',
            text: {
                [UNS_TRES]:
                    'Surten uns 3 anys si divideixes {deute} entre {quota}. Però una part de cada quota són interessos. Per això trigaràs 4 anys a acabar de pagar.',
                [UNS_QUATRE]:
                    'Ho has encertat! Si no et cobressin interessos, acabaries en menys de 3 anys. Com més petita és la quota, més gran és la part que se’n va en interessos.',
                [UNS_DEU]:
                    'Trigaràs 4 anys. En canvi, si la quota fos de 25 €, en lloc de {quota}, sí que trigaries uns 10 anys a acabar de pagar.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'deute',
                mira: 'resum',
                pista: 'Comença pels diners que devies abans. Suma-hi els interessos i les compres, i resta’n la quota que has pagat.',
            },
            {
                text: 'Si la quota fos de 19 €, quan acabaries de pagar?',
                tria: ['Mai', 'D’aquí a uns 5 anys', 'D’aquí a uns 10 anys'],
                mira: 'resum',
                pista: 'Compara una quota de 19 € amb els interessos que t’han cobrat aquest mes.',
                perque: 'Només d’interessos, ja et cobren {interessos}. Amb 19 € no podries pagar ni tots els interessos. Per tant, cada mes deuries una mica més.',
                groc: ['interessos'],
            },
            {
                text: 'T’han robat la cartera, amb la targeta a dins. A quin telèfon has de trucar?',
                toca: ['robada'],
                mira: 'full2',
                pista: 'Hi ha un telèfon que només serveix per avisar que has perdut la targeta, o que te l’han robat.',
                perque: 'Contesten a aquest telèfon les 24 hores. Des del moment que avises, si algú fa servir la targeta, ja no ho has de pagar tu.',
            },
            {
                falta: 'disponible',
                mira: 'credit',
                pista: 'El crèdit disponible és el que encara pots gastar. Resta el que ja deus del límit de crèdit.',
                perque: 'No són diners teus, sinó diners que encara et deixarien. Si els gastes, els hauràs de tornar amb interessos.',
            },
            {
                falta: 'interessos',
                mira: 'resum',
                pista: m =>
                    `L’interès de cada mes és un ${m.text('tinMes')} del que devies. Divideix el que devies entre 100, i multiplica el resultat per ${m.numero('tinMes')}.`,
            },
            {
                text: `Treus ${DEL_CAIXER} € d’un caixer amb aquesta targeta. Quants euros et cobren de comissió?`,
                escriu: m => Math.max(m.valor('minimCaixer'), (DEL_CAIXER * m.valor('pctCaixer')) / 100),
                unitat: '€',
                mira: 'comissions',
                pista: m =>
                    `Calcula el ${m.text('pctCaixer')} de ${DEL_CAIXER} €, i mira si arriba a la comissió mínima.`,
                perque: `Et cobren {minimCaixer}, que és la comissió mínima, perquè el {pctCaixer} de ${DEL_CAIXER} € només són 2 €. A més, aquests ${DEL_CAIXER} € els deus, i pagues interessos des del primer dia.`,
                blau: ['pctCaixer', 'minimCaixer'],
            },
            {
                text: 'L’empresa et diu: «T’apugem el límit fins a 4.000 €!» Què vol dir?',
                tria: ['Que podràs deure el doble', 'Que et regalen 2.000 €', 'Que pagaràs menys interessos'],
                mira: 'anunciLimit',
                pista: 'Pensa si el límit de crèdit són diners teus, o bé diners que et deixen.',
                perque: 'Cada euro que gastes, l’has de tornar amb interessos. Pots dir que no, i el límit quedarà com està.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Aquest mes t’han cobrat {interessos} d’interessos. Quants euros hauries de gastar en un mes, perquè els punts et paguessin aquests interessos?',
                ajuda: 'Escriu el nombre sense decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: perPagarInteressos,
                unitat: '€',
                decimals: 0,
                marge: 20,
                mira: 'full2',
                mostra: 'punts',
                pista: 'Per cada euro que gastes, et donen un punt. Calcula quants diners val un punt, i divideix els interessos entre aquest valor.',
                perque: m =>
                    `Hauries de gastar {resposta}! Els punts et tornen un ${dec((100 * PUNTS.valen) / PUNTS.tens, 1)} % del que gastes. En canvi, els diners que deus et costen un {tinMes} cada mes.`,
                formula: [`{${dec(PUNTS.valen)}}/{${sencer(PUNTS.tens)}} = 0,002`, `{19,92}/{0,002} = 9.960`],
                blau: ['puntsTots', 'puntsValen'],
            },
            {
                nivell: 2,
                text: `Una altra targeta té el mateix interès, però cada mes has de pagar un ${sencer(100 * PART)} % del que deus. Si no compres res més, en quants mesos deuràs la meitat?`,
                escriu: m => Math.ceil(Math.log(0.5) / Math.log(raoAmbPart(m))),
                unitat: 'mesos',
                mira: 'full1',
                mostra: 'interes',
                pista: 'Cada mes, el deute primer creix amb els interessos, i després baixa un 5 %. Busca per quin nombre es multiplica cada mes.',
                perque: m =>
                    `Deuràs la meitat en {resposta}. Els deutes de cada mes formen una progressió geomètrica de raó ${dec(raoAmbPart(m), 4)}. Per tant, el deute és cada vegada més petit, però no arriba mai a zero.`,
                formula: m => [
                    `${dec(1 + cadaMes(m), 4)} · ${dec(1 - PART)} = ${dec(raoAmbPart(m), 4)}`,
                    `n = {log 0,5}/{log ${dec(raoAmbPart(m), 4)}} = ${dec(Math.log(0.5) / Math.log(raoAmbPart(m)), 1)}`,
                ],
                blau: ['tinMes'],
            },
            {
                nivell: 2,
                text: `Treus ${DEL_CAIXER} € d’un caixer amb la targeta, i els tornes al cap d’un mes. Si comptes la comissió i els interessos, quina TAE pagues?`,
                ajuda: 'Escriu la TAE sense decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => 100 * ((tornesDelCaixer(m) / DEL_CAIXER) ** 12 - 1),
                unitat: '%',
                decimals: 0,
                marge: 3,
                mira: 'full2',
                mostra: 'comissions',
                pista: 'En primer lloc, calcula quants euros has de tornar. Després, imagina’t que el deute creix igual cada mes, durant dotze mesos.',
                perque: m =>
                    `Pagues una TAE del {resposta}. Per tenir ${DEL_CAIXER} € durant un mes, has de tornar ${dec(tornesDelCaixer(m))} €. Una comissió de {minimCaixer} sembla petita, però és molt per a un import tan petit.`,
                formula: m =>
                    `({${dec(tornesDelCaixer(m))}}/{${DEL_CAIXER}})^{12} − 1 = ${dec((tornesDelCaixer(m) / DEL_CAIXER) ** 12 - 1)}`,
                blau: ['pctCaixer', 'minimCaixer'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: m =>
                    `Deus ${sencer(m.valor('deute'))} € a la targeta. També tens ${sencer(m.valor('deute'))} € estalviats, que et donen un ${ESTALVIS} % cada any. Què et surt més a compte?`,
                tria: [
                    'Pagar tot el deute de la targeta',
                    'Guardar els estalvis i pagar la quota',
                    'És igual: són els mateixos diners',
                ],
                mira: 'tot',
                mostra: 'interes',
                pista: 'Calcula quants euros et donen els estalvis en un any, i quants euros et costa el deute.',
                perque: m =>
                    `En un any, els estalvis et donen ${sencer((m.valor('deute') * ESTALVIS) / 100)} €. En canvi, el deute et costa ${sencer((m.valor('deute') * m.valor('tae')) / 100)} €, si no en tornes res. Si no et vols quedar sense estalvis, paga una part del deute.`,
                blau: ['tae'],
            },
            {
                nivell: 3,
                text: 'El segon full explica quants diners t’estalviaries amb una quota més alta. Per quin motiu t’ho explica l’empresa?',
                tria: ['Perquè la llei l’obliga', 'Perquè vol que acabis abans', 'Perquè tu ho has demanat'],
                mira: 'tot',
                mostra: 'augments',
                pista: 'Pensa qui hi guanyaria i qui hi perdria, si apugessis la quota.',
                perque: 'Cada tres mesos, l’empresa t’ha de dir quan acabaràs, quant pagaràs, i què passaria si paguessis més. A l’empresa no li convé: si pagues el doble, cobra {estalvi} menys d’interessos.',
                font: 'Ordre EHA/2899/2011, de transparència dels serveis bancaris, article 33 quinquies.',
                blau: ['quota100', 'aPagar100'],
            },
            {
                nivell: 3,
                text: 'T’han robat la targeta i, abans que avisessis l’empresa, algú ha gastat 400 €. Quants euros has de pagar tu, com a màxim?',
                tria: ['50 €', 'Els 400 €', 'Res'],
                mira: 'tot',
                mostra: 'telefons',
                pista: 'La llei diu que tu i l’empresa us heu de repartir aquesta pèrdua, però no a parts iguals.',
                perque: 'Si algú gasta diners després que hagis avisat, no has de pagar res. Però si tenies el PIN apuntat al costat de la targeta, potser ho has de pagar tot, perquè és una negligència greu.',
                font: 'Reial decret llei 19/2018, de serveis de pagament, article 46.',
                blau: ['robada'],
            },
        ],
        final: {
            titol: 'Ja saps llegir l’extracte d’una targeta',
            text: 'Quan t’arribi un extracte, no miris només la quota, sinó tot el que deus. Si pots, paga-ho tot a final de mes, perquè és l’única manera de no pagar interessos.',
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
                text: 'Vols acabar de pagar en un any o menys. Quina quota has de pagar cada mes?',
                ajuda: 'Aquest és el mateix deute, passat a net. Cada barra són els diners que deuràs aquell any.',
                mou: mouQuota,
                fet: m => m.valor('mesos') <= 12,
                fins: 125,
                resultats: faltaran,
                mira: 'dibuixDeute',
                perque: 'Amb una quota de {quota}, acabes en {mesos}, en lloc de {abans}. En total pagues {aPagar}, i només {interessosFuturs} són interessos.',
            },
            {
                text: 'Ara al revés. Baixa la quota, fins que triguis més de 10 anys a acabar de pagar.',
                mou: mouQuota,
                fet: m => m.valor('mesos') > 120,
                fins: 25,
                resultats: faltaran,
                mira: 'dibuixDeute',
                perque: 'En total pagaries {aPagar}, més del doble del que deus. A més, amb una quota de 21 € no acabaries mai de pagar.',
            },
            {
                text: `Compra un patinet de ${PATINET} € amb la targeta, sense canviar la quota, i mira quants euros puja el total.`,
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
                perque: 'El total puja tant que el patinet t’acabaria costant més de 1.000 €. A més, trigaries {mesos} a pagar-ho tot.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Si no compres res més, quin és el primer mes que deuràs menys de la meitat que ara?',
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
                    `És el mes ${m.valor('mes')}, i no el mes ${m.valor('mesos') / 2}, que és la meitat del temps. Al principi, més de la meitat de la quota són interessos. Després, el deute baixa cada vegada més de pressa.`,
                formula: DEUTE,
            },
            {
                nivell: 2,
                text: 'Baixa la quota, fins que en total acabis pagant més del doble del que deus.',
                mou: { ...mouQuota, min: 22, max: 60, pas: 1 },
                fet: primerCop('quota', 1, m => m.valor('aPagar') > 2 * m.valor('deute')),
                fins: 27,
                resultats: [
                    { id: 'aPagar', nom: 'Pagaràs, en total' },
                    { id: 'mesos', nom: 'Et falten' },
                ],
                mira: 'corbaTotal',
                perque: 'Passa amb una quota de {quota}. Com més s’acosta la quota als {interessosProxims} d’interessos, més creix el total, sense límit: hi ha una asímptota vertical. Amb una quota més petita, no acabaries mai de pagar.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Vols continuar comprant amb la targeta, i pagant {quota} cada mes. Quants euros pots gastar cada mes, com a màxim, sense que el deute creixi?',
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
                perque: 'Pots gastar uns {compresMes}. Dels {quota} que pagues, {interessosProxims} són interessos, i només queda la resta per a les compres. Però així el deute no baixa: si vols deure menys, has de gastar encara menys.',
            },
            {
                nivell: 3,
                text: m =>
                    `Un banc et deixa ${sencer(m.valor('deute'))} € per pagar de cop tot el deute de la targeta. Si també pagues {quota} cada mes al banc, amb quin TIN pagaries la meitat d’interessos?`,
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
                perque: 'Amb un TIN del {tinNou}, pagaries {interessosNou} d’interessos, en lloc de {interessosFuturs}. Hi ha bancs que cobren menys d’un 8 %. Però si tornes a comprar amb la targeta, tindràs dos deutes.',
            },
        ],
        final: {
            titol: 'Ja saps per què un deute dura tant',
            text: 'Primer pagues els interessos. Si la quota és petita, gairebé no queden diners per tornar el que deus, i el deute dura molts anys.',
        },
    };

    return { nom: 'La targeta de crèdit', grup: 'deutes', nodes, investiga, practica, prova };
})();
