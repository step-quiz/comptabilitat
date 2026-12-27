/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/tiquet.js
 * ROL: El tiquet d'una compra al súper i el fullet d'ofertes d'aquella setmana: el preu
 *      d'un quilo, l'IVA que ja va dins dels preus i què rebaixa de debò cada oferta. N'hi
 *      ha una que al tiquet no hi és: per això s'investiga. El súper és inventat; els preus
 *      són com els de finals de 2026.
 *      No té preguntes de Batxillerat: les que es van proposar no eren de la vida de debò. Sí
 *      d'universitat: què diuen la llei i la lletra petita, a qui pesa més l'IVA i la inflació.
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.tiquet = (() => {
    const BITLLETS = 3; // de 20 €, per a la pregunta del canvi

    const euros = (nom, valor, que) => ({ nom, unitat: '€', valor, que });
    const pes = (nom, valor, decimals = 1) => ({ nom, unitat: 'kg', decimals, valor });
    const opera = (nom, unitat, op, de, que) => ({ nom, unitat, op, de, que });

    /** L'IVA de cada lletra: el que sumen les seves coses, el que se'n rebaixa i les dues parts del que queda. */
    const LLETRES = [
        { lletra: 'A', iva: 4, dte: 'dteOli', coses: ['llet', 'ous', 'oli', 'platans', 'mandarines', 'pa'] },
        { lletra: 'B', iva: 10, dte: 'dteMacarrons', coses: ['macarrons', 'cafe', 'pollastre', 'cereals'] },
        { lletra: 'C', iva: 21, dte: 'dteDetergent', coses: ['detergent', 'paperWc', 'refresc', 'bossa'] },
    ];
    const lletres = perCada(LLETRES, ({ lletra: l, iva, dte, coses }) => ({
        [`suma${l}`]: opera(`Coses de la lletra ${l}`, '€', 'suma', coses),
        [`total${l}`]: opera(`Coses de la lletra ${l}, amb la rebaixa`, '€', 'resta', [`suma${l}`, dte]),
        [`iva${l}`]: { nom: 'Tipus d’IVA', unitat: '%', decimals: 0, valor: iva },
        [`factor${l}`]: opera('El que pagues per cada euro sense IVA', '€', 'apuja', ['unEuro', `iva${l}`]),
        [`base${l}`]: opera('El preu sense IVA', '€', 'quocient', [`total${l}`, `factor${l}`]),
        [`quota${l}`]: opera(`IVA del ${iva} %`, '€', 'percentatge', [`iva${l}`, `base${l}`]),
    }));

    const nodes = {
        // ── La compra: primer, tot al preu normal ──────────────────────────
        llets: { nom: 'Brics de llet', unitat: 'brics', valor: 6 },
        preuLlet: euros('Preu d’un bric', 0.96),
        llet: opera(
            'Llet sencera',
            '€',
            'producte',
            ['llets', 'preuLlet'],
            'Has comprat sis brics de llet d’un litre. El primer nombre diu quants brics has agafat; el segon, el preu d’un bric, i l’últim, el preu de tots sis.'
        ),
        ous: euros(
            'Ous',
            2.85,
            'Has comprat una dotzena d’ous grossos: la lletra L és la mida. La lletra del final diu quin IVA paguen, i la A vol dir un 4 %.'
        ),
        oli: euros(
            'Oli d’oliva',
            5,
            'Aquí l’oli surt al preu normal. La rebaixa que anuncia el fullet és més avall, amb les altres ofertes.'
        ),
        pesPlatans: pes('Quilos de plàtans', 0.862, 3),
        preuPlatans: { nom: 'Preu d’un quilo', unitat: '€/kg', valor: 1.95 },
        platans: opera(
            'Plàtans',
            '€',
            'producte',
            ['pesPlatans', 'preuPlatans'],
            'Els plàtans es venen a pes. La caixa multiplica els quilos que has agafat pel preu d’un quilo, i arrodoneix el resultat al cèntim.'
        ),
        mandarines: euros(
            'Mandarines',
            2.9,
            'Has comprat una malla de 2 quilos. A la caixa no la pesen, perquè la malla sencera té un preu fix.'
        ),
        pa: euros('Pa de pagès', 2.6, 'El pa paga un 4 % d’IVA. En canvi, la brioixeria i les galetes paguen un 10 %.'),
        quantsMacarrons: { nom: 'Paquets de macarrons', unitat: 'paquets', valor: 3 },
        preuMacarrons: euros(
            'Preu d’un paquet',
            1.05,
            'És el preu normal d’un paquet de macarrons. Si només n’agafes un o dos, no tens dret a l’oferta i pagues aquest preu per cada paquet.'
        ),
        macarrons: opera(
            'Macarrons',
            '€',
            'producte',
            ['quantsMacarrons', 'preuMacarrons'],
            'Són els tres paquets de macarrons, al preu normal. El que no has de pagar es resta més avall, a la part de les ofertes.'
        ),
        quantsCafe: { nom: 'Paquets de cafè', unitat: 'paquets', valor: 2 },
        preuCafe: euros(
            'Preu d’un paquet',
            3.9,
            'És el preu normal d’un paquet de cafè, i és el que pagues pel primer paquet.'
        ),
        cafe: opera(
            'Cafè',
            '€',
            'producte',
            ['quantsCafe', 'preuCafe'],
            'Són els dos paquets de cafè, al preu normal. Segons el fullet, el segon paquet havia de valer la meitat.'
        ),
        pesPollastre: pes('Quilos de pollastre', 0.54, 3),
        preuPollastre: { nom: 'Preu d’un quilo', unitat: '€/kg', valor: 7.5 },
        pollastre: opera(
            'Pit de pollastre',
            '€',
            'producte',
            ['pesPollastre', 'preuPollastre'],
            'El pollastre es ven a pes, com els plàtans. La carn i el peix paguen un 10 % d’IVA.'
        ),
        cereals: euros(
            'Cereals',
            2.95,
            'Has comprat el paquet de mig quilo. Al fullet hi ha els dos paquets que ven la botiga, i també què et costa un quilo amb cada paquet.'
        ),
        quantsDetergent: { nom: 'Ampolles de detergent', unitat: 'ampolles', valor: 2 },
        preuDetergent: euros(
            'Preu d’una ampolla',
            6.5,
            'És el preu normal d’una ampolla de detergent, i és el que pagues per la primera ampolla.'
        ),
        detergent: opera(
            'Detergent',
            '€',
            'producte',
            ['quantsDetergent', 'preuDetergent'],
            'Són les dues ampolles de detergent, al preu normal. La rebaixa de la segona ampolla és més avall, a la part de les ofertes.'
        ),
        paperWc: euros(
            'Paper higiènic',
            4.2,
            'Has comprat un paquet de 12 rotllos. El paper higiènic fa falta a totes les cases, però paga un 21 % d’IVA, el més alt de tots.'
        ),
        refresc: euros(
            'Refresc de cola',
            1.85,
            'Les begudes amb sucre o amb edulcorants paguen un 21 % d’IVA. En canvi, l’aigua paga un 10 %.'
        ),
        bossa: euros(
            'Bossa',
            0.15,
            'Des del 2018, la llei diu que les botigues no poden regalar gairebé cap bossa de plàstic. Si portes una bossa de casa, no has de pagar res.'
        ),

        // ── El que es rebaixa ──────────────────────────────────────────────
        rebaixaOli: { nom: 'Rebaixa de l’oli', unitat: '%', decimals: 0, valor: 20 },
        dteOli: opera(
            'Rebaixa de l’oli d’oliva',
            '€',
            'percentatge',
            ['rebaixaOli', 'oli'],
            'És la rebaixa més fàcil d’entendre: et descompten el 20 % del preu de cada ampolla, encara que només n’agafis una.'
        ),
        gratis: { nom: 'Paquets que no pagues', unitat: 'paquets', valor: 1 },
        dteMacarrons: opera(
            'Rebaixa dels macarrons',
            '€',
            'producte',
            ['gratis', 'preuMacarrons'],
            'És el preu d’un paquet de macarrons, perquè n’agafes tres i només en pagues dos.'
        ),
        rebaixaDetergent: { nom: 'Rebaixa de la 2a ampolla', unitat: '%', decimals: 0, valor: 70 },
        dteDetergent: opera(
            'Rebaixa del detergent',
            '€',
            'percentatge',
            ['rebaixaDetergent', 'preuDetergent'],
            'És el 70 % del preu d’una ampolla, la segona. Si ho compares amb el preu de les dues ampolles juntes, la rebaixa és d’un {pctDetergent}.'
        ),
        rebaixaCafe: { nom: 'Rebaixa del 2n paquet', unitat: '%', decimals: 0, valor: 50 },
        dteCafe: opera('El que falta descomptar', '€', 'percentatge', ['rebaixaCafe', 'preuCafe']),
        ...perCada(
            [
                ['Macarrons', 'macarrons'],
                ['Cafe', 'cafe'],
                ['Detergent', 'detergent'],
            ],
            ([clau, sencer]) => ({
                [`pct${clau}`]: {
                    ...opera('Rebaixa, de tot el que agafes', '%', 'proporcio', [`dte${clau}`, sencer]),
                    decimals: 0,
                },
            })
        ),

        // ── El compte final i l'IVA ────────────────────────────────────────
        unEuro: euros('Un euro', 1),
        ...lletres,
        suma: opera(
            'Suma, al preu normal',
            '€',
            'suma',
            ['sumaA', 'sumaB', 'sumaC'],
            'És el que hauries pagat si no hi hagués cap oferta.'
        ),
        rebaixat: opera(
            'Total de les rebaixes',
            '€',
            'suma',
            ['dteOli', 'dteMacarrons', 'dteDetergent'],
            'És la suma de les tres rebaixes que hi ha una mica més amunt.'
        ),
        total: opera(
            'Total a pagar',
            '€',
            'resta',
            ['suma', 'rebaixat'],
            'És el que has pagat: les rebaixes ja estan descomptades i l’IVA ja hi està inclòs.'
        ),
        bases: opera('Total sense IVA', '€', 'suma', ['baseA', 'baseB', 'baseC']),
        iva: opera(
            'IVA de tota la compra',
            '€',
            'suma',
            ['quotaA', 'quotaB', 'quotaC'],
            'Són tots els impostos que has pagat amb aquesta compra. Sense l’IVA, la compra t’hauria costat {bases}.'
        ),

        // ── El fullet: el que val un quilo, per poder comparar ─────────────
        pesMacarrons: pes('El que pesen tres paquets', 1.5),
        lotMacarrons: opera(
            'Tres paquets, amb l’oferta',
            '€',
            'resta',
            ['macarrons', 'dteMacarrons'],
            'És el que pagues pels tres paquets de macarrons: el preu de dos paquets.'
        ),
        kgMacarrons: opera(
            'Un quilo de macarrons, amb l’oferta',
            '€/kg',
            'quocient',
            ['lotMacarrons', 'pesMacarrons'],
            'És el que et costa un quilo de macarrons si n’agafes tres paquets. Et serveix per comparar aquests macarrons amb els macarrons d’una altra marca.'
        ),
        pesCafe: pes('El que pesen dos paquets', 0.5),
        lotCafe: opera(
            'Dos paquets, amb l’oferta',
            '€',
            'resta',
            ['cafe', 'dteCafe'],
            'És el que has de pagar pels dos paquets de cafè: un paquet sencer i un altre paquet a meitat de preu.'
        ),
        kgCafe: opera(
            'Un quilo de cafè, amb l’oferta',
            '€/kg',
            'quocient',
            ['lotCafe', 'pesCafe'],
            'És el que et costa un quilo de cafè si n’agafes dos paquets. Quan hi ha una oferta, la botiga també ha de posar el preu del quilo.'
        ),
        rentades: { nom: 'Rentades de dues ampolles', unitat: 'rentades', valor: 80 },
        lotDetergent: opera(
            'Dues ampolles, amb l’oferta',
            '€',
            'resta',
            ['detergent', 'dteDetergent'],
            'És el que pagues per les dues ampolles: la primera, sencera, i la segona, un 70 % més barata.'
        ),
        rentada: opera(
            'Una rentada, amb l’oferta',
            '€',
            'quocient',
            ['lotDetergent', 'rentades'],
            'Els detergents es comparen per rentades, i no per litres. Si un detergent és més concentrat, amb una ampolla petita pots fer més rentades.'
        ),
        oliOferta: opera(
            'Oli d’oliva, amb la rebaixa',
            '€',
            'resta',
            ['oli', 'dteOli'],
            'És el que has de pagar per l’ampolla. Com que l’ampolla és d’un litre, també és el preu d’un litre d’oli.'
        ),
        cerealsPetit: euros('Paquet petit de cereals', 2.1),
        pesPetit: pes('El que pesa el paquet petit', 0.375, 3),
        kgPetit: opera(
            'Un quilo de cereals, amb el paquet petit',
            '€/kg',
            'quocient',
            ['cerealsPetit', 'pesPetit'],
            'El paquet petit val menys diners que el gran, i a més cada quilo de cereals et surt més barat.'
        ),
        pesGran: pes('El que pesa el paquet gran', 0.5),
        kgGran: opera(
            'Un quilo de cereals, amb el paquet gran',
            '€/kg',
            'quocient',
            ['cereals', 'pesGran'],
            'Encara que el paquet digui «format estalvi», cada quilo et surt més car que amb el paquet petit. Passa més sovint del que sembla.'
        ),
        quantsIogurts: { nom: 'Iogurts del paquet', unitat: 'iogurts', valor: 12 },
        pesIogurts: pes('El que pesen 12 iogurts', 1.5),
        iogurts: euros('Dotze iogurts', 2.4, 'És el que pagues pel paquet de 12 iogurts, i és el preu de 8 iogurts.'),
        cadaIogurt: opera(
            'Un iogurt',
            '€',
            'quocient',
            ['iogurts', 'quantsIogurts'],
            'És el que et costa cada iogurt, si comptes també els iogurts que et regalen.'
        ),
        kgIogurts: opera(
            'Un quilo de iogurt',
            '€/kg',
            'quocient',
            ['iogurts', 'pesIogurts'],
            'Et serveix per comparar aquests iogurts amb un pot gran: el mateix iogurt sol ser més barat en un pot d’un quilo.'
        ),
        pesMalla: pes('El que pesa la malla', 2, 0),
        kgMalla: opera(
            'Un quilo de mandarines, en malla',
            '€/kg',
            'quocient',
            ['mandarines', 'pesMalla'],
            'Les mandarines de la malla et surten més barates que les mandarines soltes, si te les menges totes.'
        ),
        kgGranel: {
            nom: 'Un quilo de mandarines soltes',
            unitat: '€/kg',
            valor: 1.69,
            que: 'Cada quilo et surt més car, però pots agafar només les mandarines que et menjaràs.',
        },
        formatge: euros('Formatge, abans', 2.6, 'És el preu que paga qui no té la targeta de la botiga.'),
        rebaixaFormatge: { nom: 'Rebaixa amb la targeta', unitat: '%', decimals: 0, valor: 25 },
        dteFormatge: opera('Rebaixa del formatge', '€', 'percentatge', ['rebaixaFormatge', 'formatge']),
        formatgeSoci: opera(
            'Formatge, amb la targeta',
            '€',
            'resta',
            ['formatge', 'dteFormatge'],
            'És el que pagues si ensenyes la targeta de client a la caixa. Si te la deixes a casa, pagues el preu normal.'
        ),
        pesFormatge: pes('El que pesa el formatge', 0.2),
        kgFormatge: opera(
            'Un quilo de formatge, amb la targeta',
            '€/kg',
            'quocient',
            ['formatgeSoci', 'pesFormatge'],
            'Amb aquest nombre pots comparar aquest formatge amb un formatge sencer, que sol ser més barat que el formatge tallat.'
        ),

        // ── «I si…?»: tres ofertes per a les mateixes galetes ──────────────
        paquets: { nom: 'Paquets que agafes', unitat: 'paquets', valor: 2 },
        preuGaletes: euros('Preu d’un paquet', 2.4),
        tres: { nom: 'Paquets de cada 3 × 2', unitat: 'paquets', valor: 3 },
        dos: { nom: 'Paquets de cada parella', unitat: 'paquets', valor: 2 },
        senseOferta: opera('Sense cap oferta', '€', 'producte', ['paquets', 'preuGaletes']),
        regalats: opera('Paquets que no pagues', 'paquets', 'lots', ['paquets', 'tres']),
        dte3x2: opera('Rebaixa del 3 × 2', '€', 'producte', ['regalats', 'preuGaletes']),
        paga3x2: opera('Pagues, amb el 3 × 2', '€', 'resta', ['senseOferta', 'dte3x2']),
        parelles: opera('Parelles que fas', 'parelles', 'lots', ['paquets', 'dos']),
        rebaixaSegon: { nom: 'Rebaixa del 2n paquet', unitat: '%', decimals: 0, valor: 50 },
        dteSegon: opera('El que rebaixen d’un paquet', '€', 'percentatge', ['rebaixaSegon', 'preuGaletes']),
        dteSegons: opera('Rebaixa de tots els segons', '€', 'producte', ['parelles', 'dteSegon']),
        pagaSegon: opera('Pagues, amb el 2n rebaixat', '€', 'resta', ['senseOferta', 'dteSegons']),
        rebaixaTots: { nom: 'Rebaixa de tots els paquets', unitat: '%', decimals: 0, valor: 30 },
        dteTots: opera('El que rebaixen de tots', '€', 'percentatge', ['rebaixaTots', 'senseOferta']),
        pagaTots: opera('Pagues, amb tots rebaixats', '€', 'resta', ['senseOferta', 'dteTots']),
        cada3x2: opera('Cada paquet, amb el 3 × 2', '€', 'quocient', ['paga3x2', 'paquets']),
        cadaSegon: opera('Cada paquet, amb el 2n rebaixat', '€', 'quocient', ['pagaSegon', 'paquets']),
        cadaTots: opera('Cada paquet, amb tots rebaixats', '€', 'quocient', ['pagaTots', 'paquets']),
        grams: { nom: 'Grams de cada paquet', unitat: 'g', valor: 500 },
        gramsQuilo: { nom: 'Grams d’un quilo', unitat: 'g', valor: 1000 },
        pesGaletes: opera('El que pesa un paquet', 'kg', 'quocient', ['grams', 'gramsQuilo']),
        kgGaletes: opera('Un quilo de galetes', '€/kg', 'quocient', ['preuGaletes', 'pesGaletes']),

        // ── A qui pesa més l'IVA ───────────────────────────────────────────
        despesa: { nom: 'Compres com aquesta, en un mes', unitat: '€', decimals: 0, valor: 500 },
        pctIva: opera('Part d’aquesta compra que és IVA', '%', 'proporcio', ['iva', 'total']),
        ivaMes: opera('IVA d’un mes de compres', '€', 'percentatge', ['pctIva', 'despesa']),
        sou: { nom: 'El que guanya la família en un mes', unitat: '€', decimals: 0, valor: 1500 },
        pctIvaSou: opera('Part del sou que se’n va en IVA', '%', 'proporcio', ['ivaMes', 'sou']),

        // ── Diners en un calaix ────────────────────────────────────────────
        calaix: { nom: 'Diners al calaix', unitat: '€', decimals: 0, valor: 100 },
        inflacio: { nom: 'El que pugen els preus cada any', unitat: '%', decimals: 0, valor: 3 },
        anysCalaix: { nom: 'Anys al calaix', unitat: 'anys', valor: 0 },
        valCalaix: opera('El que compren, amb els preus d’avui', '€', 'descompta', [
            'calaix',
            'inflacio',
            'anysCalaix',
        ]),
    };

    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const CAFE_CAR = 5.2; // €, el d'una altra marca
    const FA_DOS_ANYS = 46.9; // €, la mateixa compra
    const partIva = m => m.valor('iva') / m.valor('total');
    const pujada = m => (m.valor('total') / FA_DOS_ANYS) ** (1 / 2) - 1; // cada any, de mitjana
    const malbaratat = m => 1 - m.valor('kgMalla') / m.valor('kgGranel');

    const investiga = {
        obre: {
            titol: 'El tiquet del súper',
            text: 'Has gastat {total}. El tiquet de compra i el fullet d’ofertes tenen un munt de nombres. En uns quants passos sabràs si t’han cobrat el que toca, i si has aprofitat bé les ofertes.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'A primera vista, quina d’aquestes tres ofertes creus que rebaixa més el preu?',
                vota: ['3 × 2', 'La 2a unitat, a meitat de preu', 'La 2a unitat, un 70 % més barata'],
                mira: 'tot',
                perque: 'Al final sabràs si ho has encertat. Abans, però, et mostrarem com pots comprovar si t’han aplicat totes les ofertes.',
            },
            {
                text: 'Els macarrons tenen l’oferta 3 × 2: t’emportes tres paquets i en pagues dos. Quants euros t’han descomptat dels macarrons?',
                toca: ['dteMacarrons'],
                mira: 'ofertes',
                pista: 'Al tiquet hi ha una part que es diu «Ofertes aplicades». Busca-hi la línia dels macarrons.',
                perque: 'T’han descomptat {dteMacarrons}, que és el que val un paquet de macarrons. En aquest tiquet, primer hi ha tots els productes al preu normal, i les rebaixes surten totes juntes al final.',
            },
            {
                text: 'També has comprat dues ampolles de detergent, i la segona ampolla tenia una rebaixa del 70 %. Quants euros t’han descomptat del detergent?',
                toca: ['dteDetergent'],
                mira: 'ofertes',
                pista: 'Torna a mirar la part que es diu «Ofertes aplicades», i busca-hi la línia del detergent.',
                perque: 'T’han descomptat {dteDetergent}, que és el 70 % del preu d’una ampolla. Però n’has comprat dues: si compares la rebaixa amb el preu de les dues ampolles, només és d’un {pctDetergent}.',
            },
            {
                text: 'Segons el fullet, aquella setmana hi havia ofertes d’oli, de macarrons, de cafè i de detergent. T’han descomptat totes quatre ofertes?',
                tria: ['No, falta l’oferta del cafè', 'Sí, hi són totes quatre', 'No, falta l’oferta de l’oli'],
                mira: 'ofertes',
                pista: 'Fixa’t en la part que es diu «Ofertes aplicades», i busca-hi els quatre productes, un per un.',
                perque: 'Aquestes coses passen. El 2011, una organització de consumidors, l’OCU, va comprar ofertes en 91 súpers, i en un de cada cinc n’hi havia alguna de mal cobrada.',
            },
            {
                text: 'Aquesta és l’oferta del cafè que hi ha al fullet. Quant havies de pagar pels dos paquets de cafè?',
                toca: ['lotCafe'],
                mira: 'promoCafe',
                pista: 'A l’oferta hi ha el preu d’un paquet i el preu dels dos paquets junts. Tu n’has comprat dos.',
                perque: 'Pels dos paquets havies de pagar {lotCafe}. En canvi, te n’han cobrat {cafe}, com si el cafè no tingués cap oferta.',
                blau: ['preuCafe'],
            },
            {
                text: 'Quants euros t’ha de tornar la botiga?',
                escriu: m => m.valor('dteCafe'),
                unitat: '€',
                mira: 'promoCafe',
                pista: 'T’havien de rebaixar el segon paquet de cafè, i no ho han fet. Calcula la meitat del que val un paquet.',
                perque: 'T’han de tornar {resposta}. Ves al taulell d’atenció al client amb el tiquet i amb el fullet, i reclama’ls: la botiga està obligada a complir les ofertes que anuncia.',
                blau: ['preuCafe'],
            },
            {
                text: 'De tots els diners que has pagat, quants euros són d’impostos?',
                toca: ['iva'],
                mira: 'iva',
                pista: 'A la part de l’IVA hi ha tres quotes, una per a cada lletra. Busca el total de les tres quotes.',
                perque: 'Has pagat {iva} d’IVA, que ja anaven dins dels preus. La lletra de cada producte diu quin IVA porta: la A, un 4 %; la B, un 10 %, i la C, un 21 %.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El fullet diu que l’oli, abans de l’oferta, valia {oli}. Segons la llei, quin preu «d’abans» hi ha de posar la botiga?',
                tria: [
                    'El preu més baix de l’últim mes',
                    'El preu més alt de l’últim any',
                    'El preu que la botiga vulgui',
                ],
                mira: 'tot',
                mostra: 'promoOli',
                pista: 'La llei vol evitar un truc: apujar el preu de l’oli uns dies abans de l’oferta, perquè la rebaixa sembli més gran. Quin d’aquests tres preus evita aquest truc?',
                perque: 'Així, no serveix de res apujar el preu uns dies abans de l’oferta. Si guardes un tiquet de fa dues setmanes on l’oli era més barat que aquest preu «d’abans», pots reclamar.',
                font: 'Llei 7/1996, d’ordenació del comerç al detall, article 20.',
                blau: ['oli'],
            },
            {
                nivell: 3,
                text: `Compres un paquet de cafè de {preuCafe} i un altre paquet de ${dec(CAFE_CAR)} €, i l’oferta serveix per a tots dos. Quant pagaràs en total?`,
                escriu: m => CAFE_CAR + (1 - m.valor('rebaixaCafe') / 100) * m.valor('preuCafe'),
                unitat: '€',
                mira: 'tot',
                mostra: 'condicions',
                pista: 'La segona unitat val la meitat, però quina és la segona unitat? Busca-ho a la lletra petita del fullet, a la part de baix.',
                perque: m =>
                    `Pagaràs {resposta}, perquè la botiga rebaixa el paquet més barat dels dos. Si rebaixés l’altre paquet, pagaries ${dec(m.valor('preuCafe') + CAFE_CAR / 2)} €. Per això, amb aquestes ofertes et surt més a compte agafar dos paquets que valguin igual.`,
                formula: m => `${dec(CAFE_CAR)} + {${m.numero('preuCafe')}}/{2}`,
                blau: [],
            },
            {
                nivell: 3,
                text: 'Una família guanya {sou} cada mes, i en gasta {despesa} en compres com aquesta. Quin tant per cent del sou paga en l’IVA d’aquestes compres?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => (100 * partIva(m) * m.valor('despesa')) / m.valor('sou'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'iva',
                pista: 'En primer lloc, divideix l’IVA d’aquest tiquet entre el total. Després, multiplica el resultat per {despesa}: ja saps quant IVA paga la família cada mes. Compara’l amb el sou.',
                perque: m =>
                    `Paga un {resposta} del sou. En canvi, si guanyés 4.000 € i gastés el mateix, només seria un ${dec((100 * partIva(m) * m.valor('despesa')) / 4000, 1)} %. Per això es diu que l’IVA és un impost regressiu: pesa més a qui guanya menys.`,
                formula: m =>
                    `{${m.numero('iva')}}/{${m.numero('total')}} · {${m.numero('despesa')}}/{${m.numero('sou')}} = ${dec((partIva(m) * m.valor('despesa')) / m.valor('sou'), 3)}`,
                blau: ['iva', 'total'],
            },
        ],
        final: {
            titol: 'Has de reclamar {dteCafe}',
            text: {
                '3 × 2':
                    'Has triat el 3 × 2. Rebaixa molt, però no és l’oferta que rebaixa més, i has de comprar tres paquets. Si només en necessites un, cap de les tres ofertes no et serveix.',
                'La 2a unitat, a meitat de preu':
                    'Sembla que pagues la meitat, però només és una rebaixa d’una quarta part, perquè el primer paquet el pagues sencer. Si només en necessites un, cap de les tres ofertes no et serveix.',
                'La 2a unitat, un 70 % més barata':
                    'Ho has encertat: és l’oferta que rebaixa més. Però no rebaixa un 70 %, perquè la primera unitat la pagues sencera. Si només en necessites una, cap de les tres ofertes no et serveix.',
            },
            apunts: {
                columnes: ['Rebaixa real'],
                files: [
                    ['2a unitat, un 70 % menys', 'pctDetergent'],
                    ['3 × 2', 'pctMacarrons'],
                    ['2a unitat, a meitat de preu', 'pctCafe'],
                ],
            },
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'platans',
                mira: 'compraA',
                pista: 'Multiplica els quilos de plàtans que has comprat pel preu d’un quilo.',
            },
            {
                text: 'El súper ven els mateixos cereals en dos paquets, un de petit i un de gran. Amb quin paquet et surt més barat cada quilo de cereals?',
                toca: ['kgPetit'],
                mira: 'promoCereals',
                pista: 'No comparis el preu dels dos paquets, perquè no pesen el mateix. Compara el preu d’un quilo amb cada paquet.',
                perque: 'Et surt més barat amb el paquet petit, a {kgPetit}. En canvi, amb el paquet gran, que diu «format estalvi», et surt a {kgGran}. Per llei, a l’etiqueta del prestatge també hi ha d’haver el preu d’un quilo.',
                blau: ['kgGran'],
            },
            {
                falta: 'kgCafe',
                mira: 'promoCafe',
                pista: 'Els dos paquets junts pesen mig quilo. Per tant, per saber què val un quilo de cafè, multiplica per dos el preu dels dos paquets.',
            },
            {
                text: 'L’anunci diu «un 50 % més, gratis»: t’emportes 12 iogurts i en pagues 8. Quin descompte et fan, de veritat?',
                tria: ['Un 33 %', 'Un 50 %', 'Un 25 %'],
                mira: 'promoIogurts',
                pista: 'Calcula quants iogurts et regalen, i divideix-los entre tots els iogurts que t’emportes.',
                perque: 'Dels 12 iogurts que t’emportes, te’n regalen 4, que són una tercera part. És com un 3 × 2, però amb un altre nom. Fixa’t que un 50 % més de iogurts no és la meitat de preu.',
            },
            {
                text: 'Has comprat massa detergent, i vols tornar una ampolla a la botiga. Quants dies tens per tornar-la?',
                toca: ['diesTornar'],
                mira: 'full1',
                pista: 'Busca la part del tiquet que parla de canvis i devolucions.',
                perque: 'Tens 15 dies, i hi has d’anar amb el tiquet. Si el producte està bé, cap llei no obliga la botiga a acceptar-lo: cada botiga posa les seves normes.',
            },
            {
                text: 'Pels productes de la lletra C has pagat {totalC}, i aquests productes porten un 21 % d’IVA. Per què l’IVA no és el 21 % de {totalC}?',
                tria: [
                    'Perquè el 21 % es calcula sobre la base',
                    'Perquè han arrodonit els cèntims',
                    'Perquè alguns productes paguen un 10 %',
                ],
                mira: 'iva',
                pista: 'Al tiquet hi ha una columna que es diu «Base»: és el que valen els productes sense l’IVA. Calcula el 21 % de la base de la lletra C i compara’l amb la quota.',
                perque: 'L’IVA s’afegeix al preu que tenien els productes abans. Per trobar aquest preu, divideix per 1,21: {totalC} : 1,21 = {baseC}. Els {quotaC} que falten fins a {totalC} són l’IVA.',
                groc: ['quotaC'],
                blau: ['baseC', 'totalC'],
            },
            {
                text: 'Si pagues aquesta compra amb tres bitllets de 20 €, quant t’han de tornar?',
                escriu: m => BITLLETS * 20 - m.valor('total'),
                unitat: '€',
                mira: 'total',
                pista: 'Tres bitllets de 20 € són 60 €. Resta’n el total de la compra.',
                perque: 'T’han de tornar {resposta}. Ho pots calcular mentalment: de 51,34 € a 52 € hi falten 66 cèntims, i de 52 € a 60 € hi falten 8 €.',
                blau: ['total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `Fa dos anys, aquesta mateixa compra et costava ${dec(FA_DOS_ANYS)} €. Quin tant per cent s’han apujat els preus cada any, de mitjana?`,
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => 100 * pujada(m),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'total',
                pista: 'Si els preus s’apugen el mateix tant per cent cada any, el total es multiplica dues vegades pel mateix nombre. Divideix el total d’ara entre el total de fa dos anys, i fes-ne l’arrel quadrada.',
                perque: m =>
                    `S’han apujat un {resposta} cada any. En dos anys, la pujada és d’un ${dec(100 * (m.valor('total') / FA_DOS_ANYS - 1), 1)} %, una mica més del doble, perquè el segon any es calcula sobre uns preus que ja havien pujat.`,
                formula: m => `({${m.numero('total')}}/{${dec(FA_DOS_ANYS)}})^{1/2} − 1 = ${dec(pujada(m), 3)}`,
                blau: ['total'],
            },
            {
                nivell: 3,
                text: 'Amb la targeta de client, la botiga apunta tot el que compres. Pots demanar a la botiga que t’ensenyi aquestes dades?',
                tria: [
                    'Sí: gratis, i en un mes com a màxim',
                    'Sí, però la botiga t’ho pot cobrar',
                    'No: les dades són de la botiga',
                ],
                mira: 'tot',
                mostra: 'client',
                pista: 'Pensa de qui són aquestes dades: de la botiga que les guarda, o de la persona que compra?',
                perque: 'Les dades són teves, encara que les guardi la botiga, i també pots demanar que les esborrin. Per tant, els descomptes de la targeta no són un regal: els pagues amb aquesta informació.',
                font: 'Reglament (UE) 2016/679, de protecció de dades, articles 12, 15 i 17.',
            },
            {
                nivell: 3,
                text: 'Les mandarines en malla són més barates que les mandarines soltes, però potser alguna se’t farà malbé. Quin tant per cent en pots llençar, com a màxim, perquè la malla et surti a compte?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => 100 * malbaratat(m),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'promoMandarines',
                pista: 'Calcula quants quilos de mandarines soltes podries comprar amb el que val la malla. Després, compara aquests quilos amb els quilos que hi ha a la malla.',
                perque: m =>
                    `En pots llençar un {resposta}. Com que la malla pesa {pesMalla}, són uns ${Format.numero(1000 * m.valor('pesMalla') * malbaratat(m), {})} grams: tres o quatre mandarines. Si creus que en llençaràs més, et surt més a compte comprar-les soltes.`,
                formula: m => `1 − {${m.numero('kgMalla')}}/{${m.numero('kgGranel')}} = ${dec(malbaratat(m), 3)}`,
                blau: ['kgMalla', 'kgGranel'],
            },
        ],
        final: {
            titol: 'Ja saps comparar els preus d’un súper',
            text: 'Quan vagis a comprar, compara el preu d’un quilo. I si una oferta et fa agafar més paquets, calcula quant et rebaixen de tots els paquets junts.',
        },
    };

    // ── «I si…?»: es mou un nombre i es tornen a comparar les tres ofertes ──
    const prova = {
        nom: 'I si en vols més?',
        capcalera: {
            logo: 'nevera',
            emissor: 'La Nevera Plena',
            titol: 'Tres ofertes, passades a net',
            detall: 'Les mateixes galetes, rebaixades de tres maneres',
        },
        full: [
            {
                tipus: 'barres',
                id: 'dibuixOfertes',
                titol: 'El que et surt cada paquet',
                eix: 1,
                ara: '',
                barres: [
                    { id: 'cada3x2', etiqueta: '3 × 2' },
                    { id: 'cadaSegon', etiqueta: '2n rebaixat' },
                    { id: 'cadaTots', etiqueta: 'Tots rebaixats' },
                ],
                columnes: ['3 × 2', 'El 2n', 'Tots'],
                files: [
                    { nom: 'Rebaixa', nombres: [null, 'rebaixaSegon', 'rebaixaTots'] },
                    { nom: 'Pagues', nombres: ['paga3x2', 'pagaSegon', 'pagaTots'] },
                    { nom: 'Cada paquet', nombres: ['cada3x2', 'cadaSegon', 'cadaTots'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'La teva compra',
                files: [
                    { nom: 'Paquets que agafes', nombres: ['paquets'] },
                    { nom: 'Preu d’un paquet, sense oferta', nombres: ['preuGaletes'] },
                ],
            },
            {
                tipus: 'taula',
                id: 'paquet',
                titol: 'El paquet de galetes',
                files: [
                    { nom: 'Preu del paquet', nombres: ['preuGaletes'] },
                    { nom: 'El que hi ha a dins', nombres: ['grams'] },
                    { nom: 'Preu d’un quilo', nombres: ['kgGaletes'], suma: true },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaSou',
                titol: 'La part del sou que se’n va en IVA',
                x: { id: 'sou', des: 800, fins: 5000, pas: 100, marques: [1000, 2000, 3000, 4000, 5000] },
                eix: 2,
                corbes: [{ id: 'pctIvaSou', nom: 'Tant per cent del sou', on: 3000 }],
                files: [
                    { nom: 'El que guanya en un mes', nombres: ['sou'] },
                    { nom: 'IVA d’un mes de compres', nombres: ['ivaMes'] },
                    { nom: 'IVA, del sou', nombres: ['pctIvaSou'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaCalaix',
                titol: 'Què hi compraràs, any rere any',
                x: { id: 'anysCalaix', fins: 20, pas: 1, marques: [0, 5, 10, 15, 20] },
                eix: 20,
                corbes: [{ id: 'valCalaix', nom: 'Euros d’avui', on: 14 }],
                files: [
                    { nom: 'Anys al calaix', nombres: ['anysCalaix'] },
                    { nom: 'El que hi compraràs', nombres: ['valCalaix'], corba: 1 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Tens tres ofertes per a les mateixes galetes. Canvia els paquets que agafes fins que el 3 × 2 sigui l’oferta més barata.',
                mou: {
                    nom: 'Paquets que agafes',
                    unitat: 'paquets',
                    min: 1,
                    max: 12,
                    pas: 1,
                    inici: m => m.valor('paquets'),
                    canvia: paquets => ({ paquets }),
                },
                fet: m => m.valor('cada3x2') < Math.min(m.valor('cadaSegon'), m.valor('cadaTots')),
                fins: 3,
                resultats: [{ id: 'cada3x2', nom: 'Cada un, amb el 3 × 2' }],
                mira: 'dibuixOfertes',
                perque: 'Si agafes {paquets}, cada paquet et costa {cada3x2}. Però aquesta oferta va de tres en tres: si n’agafes un més, aquell paquet el pagues sencer.',
            },
            {
                text: 'Agafes dos paquets de galetes, i només et rebaixen el segon. Quina rebaixa ha de tenir el segon paquet perquè sigui com un 30 % de tots dos?',
                mou: {
                    nom: 'Rebaixa del segon paquet',
                    unitat: '%',
                    decimals: 0,
                    min: 50,
                    max: 100,
                    pas: 5,
                    inici: m => m.valor('rebaixaSegon'),
                    canvia: rebaixaSegon => ({ rebaixaSegon }),
                },
                fet: m => m.valor('pagaSegon') === m.valor('pagaTots'),
                fins: 60,
                resultats: [
                    { id: 'pagaSegon', nom: 'Amb el 2n rebaixat' },
                    { id: 'pagaTots', nom: 'Amb un 30 % menys' },
                ],
                mira: 'dibuixOfertes',
                perque: 'El segon paquet ha de tenir una rebaixa del {rebaixaSegon}. Com que només et rebaixen un dels dos paquets, la rebaixa de tota la compra és la meitat.',
            },
            {
                text: 'El paquet de galetes val el mateix, però ara hi posen menys galetes. Treu-ne fins que el quilo sigui un 25 % més car.',
                mou: {
                    nom: 'El que hi ha a dins',
                    unitat: 'g',
                    min: 300,
                    max: 500,
                    pas: 10,
                    inici: m => m.valor('grams'),
                    canvia: grams => ({ grams }),
                },
                fet: (m, inicial) => m.valor('kgGaletes') >= 1.25 * inicial.valor('kgGaletes'),
                fins: 400,
                resultats: [{ id: 'kgGaletes', nom: 'Preu d’un quilo' }],
                mira: 'paquet',
                perque: 'Amb una cinquena part menys de galetes, el quilo ja és una quarta part més car. És un truc que costa de veure, perquè el preu del paquet no canvia. Se’n diu «reduflació».',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una família guanya {sou} cada mes, i l’IVA d’aquestes compres és un {pctIvaSou} del sou. Si gastés el mateix, a partir de quin sou seria menys d’un 2 %?',
                mou: {
                    nom: 'El que guanya en un mes',
                    unitat: '€',
                    decimals: 0,
                    min: 800,
                    max: 5000,
                    pas: 100,
                    inici: m => m.valor('sou'),
                    canvia: sou => ({ sou }),
                },
                fet: primerCop('sou', -100, m => m.valor('pctIvaSou') < 2),
                fins: 2400,
                resultats: [{ id: 'pctIvaSou', nom: 'IVA, del sou' }],
                mira: 'corbaSou',
                perque: 'Hauria de guanyar {sou} cada mes. Paga el mateix IVA, però en un sou més alt pesa menys. És veritat que qui guanya el doble sol gastar més en menjar, però no en gasta el doble.',
            },
            {
                nivell: 3,
                text: 'Guardes 100 € en un calaix, i els preus pugen un {inflacio} cada any. D’aquí a quants anys podràs comprar menys coses que les que avui valen 80 €?',
                mou: {
                    nom: 'Anys al calaix',
                    unitat: 'anys',
                    min: 0,
                    max: 20,
                    pas: 1,
                    inici: m => m.valor('anysCalaix'),
                    canvia: anysCalaix => ({ anysCalaix }),
                },
                fet: primerCop('anysCalaix', -1, m => m.valor('valCalaix') < 80),
                fins: 8,
                resultats: [{ id: 'valCalaix', nom: 'El que hi compraràs' }],
                mira: 'corbaCalaix',
                perque: 'Passarà d’aquí a {anysCalaix}. Al calaix hi continuarà havent 100 €, però només podràs comprar les coses que avui valen {valCalaix}. Al cap de n anys, el valor d’aquests 100 € és:',
                formula: '{100}/{1,03^{n}}',
            },
        ],
        final: {
            titol: 'Tot depèn dels paquets que necessites',
            text: 'Si només vols un paquet, l’única oferta que et serveix és la del 30 %. En canvi, si en vols tres, el 3 × 2 rebaixa una mica més.',
            apunts: {
                columnes: ['Rebaixa real'],
                files: [
                    ['3 × 2, si n’agafes tres', 'pctMacarrons'],
                    ['Un 30 % menys, sempre', 'rebaixaTots'],
                    ['2n a meitat, si n’agafes dos', 'pctCafe'],
                ],
            },
        },
    };

    return { nom: 'El tiquet del súper', grup: 'casa', nodes, investiga, practica, prova };
})();
