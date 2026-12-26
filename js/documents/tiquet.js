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
            'Sis brics d’un litre. Primer hi ha quants n’has agafat; després, el preu d’un, i al final, el de tots sis.'
        ),
        ous: euros(
            'Ous',
            2.85,
            'Una dotzena d’ous grossos, de la mida L. La lletra del final diu quin IVA paguen: la A és un 4 %.'
        ),
        oli: euros(
            'Oli d’oliva',
            5,
            'Aquí surt al preu normal. La rebaixa del fullet és més avall, amb les altres ofertes.'
        ),
        pesPlatans: pes('Quilos de plàtans', 0.862, 3),
        preuPlatans: { nom: 'Preu d’un quilo', unitat: '€/kg', valor: 1.95 },
        platans: opera(
            'Plàtans',
            '€',
            'producte',
            ['pesPlatans', 'preuPlatans'],
            'Es venen a pes: la caixa multiplica els quilos pel preu d’un quilo i arrodoneix al cèntim.'
        ),
        mandarines: euros('Mandarines', 2.9, 'Una malla de 2 quilos. A la caixa no es pesa: es paga la malla sencera.'),
        pa: euros('Pa de pagès', 2.6, 'El pa paga un 4 % d’IVA. La brioixeria i les galetes, un 10 %.'),
        quantsMacarrons: { nom: 'Paquets de macarrons', unitat: 'paquets', valor: 3 },
        preuMacarrons: euros('Preu d’un paquet', 1.05, 'El preu normal: el que pagues si n’agafes un o dos.'),
        macarrons: opera(
            'Macarrons',
            '€',
            'producte',
            ['quantsMacarrons', 'preuMacarrons'],
            'Els tres paquets, al preu normal. El que no pagues es resta més avall, a les ofertes.'
        ),
        quantsCafe: { nom: 'Paquets de cafè', unitat: 'paquets', valor: 2 },
        preuCafe: euros('Preu d’un paquet', 3.9, 'El preu normal: el que pagues pel primer.'),
        cafe: opera(
            'Cafè',
            '€',
            'producte',
            ['quantsCafe', 'preuCafe'],
            'Dos paquets, al preu normal. Segons el fullet, el segon anava a meitat de preu.'
        ),
        pesPollastre: pes('Quilos de pollastre', 0.54, 3),
        preuPollastre: { nom: 'Preu d’un quilo', unitat: '€/kg', valor: 7.5 },
        pollastre: opera(
            'Pit de pollastre',
            '€',
            'producte',
            ['pesPollastre', 'preuPollastre'],
            'A pes, com els plàtans. La carn i el peix paguen un 10 % d’IVA.'
        ),
        cereals: euros(
            'Cereals',
            2.95,
            'El paquet de mig quilo. Al fullet hi ha les dues mides i el que val un quilo de cada una.'
        ),
        quantsDetergent: { nom: 'Ampolles de detergent', unitat: 'ampolles', valor: 2 },
        preuDetergent: euros('Preu d’una ampolla', 6.5, 'El preu normal: el que pagues per la primera.'),
        detergent: opera(
            'Detergent',
            '€',
            'producte',
            ['quantsDetergent', 'preuDetergent'],
            'Dues ampolles, al preu normal. La rebaixa de la segona és més avall, a les ofertes.'
        ),
        paperWc: euros(
            'Paper higiènic',
            4.2,
            'Un paquet de 12 rotllos. Tot i que fa falta a totes les cases, paga un 21 % d’IVA.'
        ),
        refresc: euros(
            'Refresc de cola',
            1.85,
            'Les begudes amb sucre o amb edulcorants paguen un 21 % d’IVA. L’aigua, un 10 %.'
        ),
        bossa: euros(
            'Bossa',
            0.15,
            'Des del 2018, gairebé cap bossa de plàstic no es pot regalar: ho diu la llei. Si en portes una de casa, te l’estalvies.'
        ),

        // ── El que es rebaixa ──────────────────────────────────────────────
        rebaixaOli: { nom: 'Rebaixa de l’oli', unitat: '%', decimals: 0, valor: 20 },
        dteOli: opera(
            'Rebaixa de l’oli d’oliva',
            '€',
            'percentatge',
            ['rebaixaOli', 'oli'],
            'La més fàcil d’entendre: el 20 % del que valia, n’agafis un o n’agafis deu.'
        ),
        gratis: { nom: 'Paquets que no pagues', unitat: 'paquets', valor: 1 },
        dteMacarrons: opera(
            'Rebaixa dels macarrons',
            '€',
            'producte',
            ['gratis', 'preuMacarrons'],
            'El preu d’un paquet: n’agafes tres i en pagues dos.'
        ),
        rebaixaDetergent: { nom: 'Rebaixa de la 2a ampolla', unitat: '%', decimals: 0, valor: 70 },
        dteDetergent: opera(
            'Rebaixa del detergent',
            '€',
            'percentatge',
            ['rebaixaDetergent', 'preuDetergent'],
            'El 70 % d’una sola ampolla, la segona. De tot el que valen les dues, és un {pctDetergent}.'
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
            'El que hauries pagat sense cap oferta.'
        ),
        rebaixat: opera(
            'Total de les rebaixes',
            '€',
            'suma',
            ['dteOli', 'dteMacarrons', 'dteDetergent'],
            'La suma de les tres rebaixes que hi ha una mica més amunt.'
        ),
        total: opera(
            'Total a pagar',
            '€',
            'resta',
            ['suma', 'rebaixat'],
            'El que has pagat, amb les rebaixes fetes i l’IVA a dins.'
        ),
        bases: opera('Total sense IVA', '€', 'suma', ['baseA', 'baseB', 'baseC']),
        iva: opera(
            'IVA de tota la compra',
            '€',
            'suma',
            ['quotaA', 'quotaB', 'quotaC'],
            'Tots els impostos que has pagat amb aquesta compra. Sense IVA t’hauria costat {bases}.'
        ),

        // ── El fullet: el que val un quilo, per poder comparar ─────────────
        pesMacarrons: pes('El que pesen tres paquets', 1.5),
        lotMacarrons: opera(
            'Tres paquets, amb l’oferta',
            '€',
            'resta',
            ['macarrons', 'dteMacarrons'],
            'El que pagues pels tres: el preu de dos.'
        ),
        kgMacarrons: opera(
            'Un quilo de macarrons, amb l’oferta',
            '€/kg',
            'quocient',
            ['lotMacarrons', 'pesMacarrons'],
            'El que et surt un quilo si n’agafes tres. És el nombre que has de comparar amb els d’una altra marca.'
        ),
        pesCafe: pes('El que pesen dos paquets', 0.5),
        lotCafe: opera(
            'Dos paquets, amb l’oferta',
            '€',
            'resta',
            ['cafe', 'dteCafe'],
            'El que has de pagar pels dos: un de sencer i un a meitat de preu.'
        ),
        kgCafe: opera(
            'Un quilo de cafè, amb l’oferta',
            '€/kg',
            'quocient',
            ['lotCafe', 'pesCafe'],
            'El que et surt un quilo si n’agafes dos. Quan hi ha una oferta, també l’han de posar.'
        ),
        rentades: { nom: 'Rentades de dues ampolles', unitat: 'rentades', valor: 80 },
        lotDetergent: opera(
            'Dues ampolles, amb l’oferta',
            '€',
            'resta',
            ['detergent', 'dteDetergent'],
            'El que pagues per les dues: una de sencera i l’altra, un 70 % més barata.'
        ),
        rentada: opera(
            'Una rentada, amb l’oferta',
            '€',
            'quocient',
            ['lotDetergent', 'rentades'],
            'El detergent es compara per rentades, no per litres: si és més concentrat, amb una ampolla petita en fas més.'
        ),
        oliOferta: opera(
            'Oli d’oliva, amb la rebaixa',
            '€',
            'resta',
            ['oli', 'dteOli'],
            'El preu que has de pagar. Com que l’ampolla és d’un litre, també és el preu d’un litre.'
        ),
        cerealsPetit: euros('Paquet petit de cereals', 2.1),
        pesPetit: pes('El que pesa el paquet petit', 0.375, 3),
        kgPetit: opera(
            'Un quilo de cereals, amb el paquet petit',
            '€/kg',
            'quocient',
            ['cerealsPetit', 'pesPetit'],
            'El paquet petit val menys, i el quilo també: és el que surt més barat dels dos.'
        ),
        pesGran: pes('El que pesa el paquet gran', 0.5),
        kgGran: opera(
            'Un quilo de cereals, amb el paquet gran',
            '€/kg',
            'quocient',
            ['cereals', 'pesGran'],
            'Encara que hi digui «format estalvi», el quilo surt més car que amb el paquet petit. Passa més vegades del que sembla.'
        ),
        quantsIogurts: { nom: 'Iogurts del paquet', unitat: 'iogurts', valor: 12 },
        pesIogurts: pes('El que pesen 12 iogurts', 1.5),
        iogurts: euros('Dotze iogurts', 2.4, 'El que pagues pel paquet: el preu de vuit iogurts.'),
        cadaIogurt: opera(
            'Un iogurt',
            '€',
            'quocient',
            ['iogurts', 'quantsIogurts'],
            'El que et surt cada un, comptant-hi els que et regalen.'
        ),
        kgIogurts: opera(
            'Un quilo de iogurt',
            '€/kg',
            'quocient',
            ['iogurts', 'pesIogurts'],
            'Serveix per comparar-lo amb un pot gran: el mateix iogurt sol ser més barat en un pot d’un quilo.'
        ),
        pesMalla: pes('El que pesa la malla', 2, 0),
        kgMalla: opera(
            'Un quilo de mandarines, en malla',
            '€/kg',
            'quocient',
            ['mandarines', 'pesMalla'],
            'Surten més barates que soltes, si te les menges totes.'
        ),
        kgGranel: {
            nom: 'Un quilo de mandarines soltes',
            unitat: '€/kg',
            valor: 1.69,
            que: 'El quilo és més car, però només n’agafes les que vols.',
        },
        formatge: euros('Formatge, abans', 2.6, 'El que paga qui no té la targeta de la botiga.'),
        rebaixaFormatge: { nom: 'Rebaixa amb la targeta', unitat: '%', decimals: 0, valor: 25 },
        dteFormatge: opera('Rebaixa del formatge', '€', 'percentatge', ['rebaixaFormatge', 'formatge']),
        formatgeSoci: opera(
            'Formatge, amb la targeta',
            '€',
            'resta',
            ['formatge', 'dteFormatge'],
            'El que pagues si ensenyes la targeta de client a la caixa. Si te la deixes, no te’l rebaixen.'
        ),
        pesFormatge: pes('El que pesa el formatge', 0.2),
        kgFormatge: opera(
            'Un quilo de formatge, amb la targeta',
            '€/kg',
            'quocient',
            ['formatgeSoci', 'pesFormatge'],
            'Amb aquest nombre el pots comparar amb un formatge sencer, que surt més barat que tallat.'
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
            text: 'Has gastat {total}. Entre el tiquet i el fullet d’ofertes hi ha més de {nombres} nombres. En {passos} preguntes sabràs si t’han cobrat bé.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'Quina d’aquestes ofertes creus que rebaixa més?',
                vota: ['3 × 2', 'La 2a unitat, a meitat de preu', 'La 2a unitat, un 70 % més barata'],
                mira: 'tot',
                perque: 'Al final ho sabràs. Primer mirem si, al tiquet, te les han descomptat.',
            },
            {
                text: 'Els macarrons van a 3 × 2, i n’has agafat tres paquets. Quant t’han descomptat?',
                toca: ['dteMacarrons'],
                mira: 'ofertes',
                pista: 'Busca-hi els macarrons.',
                perque: 'Són {dteMacarrons}: el preu d’un paquet. En aquest tiquet, primer surt tot al preu normal i, al final, les rebaixes.',
            },
            {
                text: 'També has agafat dos detergents, i el segon anava un 70 % més barat. Quant t’han descomptat?',
                toca: ['dteDetergent'],
                mira: 'ofertes',
                pista: 'Busca-hi el detergent.',
                perque: 'Són {dteDetergent}, el 70 % d’una ampolla. Però n’has comprat dues: de tot el que valen, només és un {pctDetergent}.',
            },
            {
                text: 'Segons el fullet, tenien oferta l’oli, els macarrons, el cafè i el detergent. Te les han descomptat totes?',
                tria: ['No, falta la del cafè', 'Sí, hi són totes', 'No, falta la de l’oli'],
                mira: 'ofertes',
                pista: 'Busca-les una per una.',
                perque: 'Pot passar: el 2011, l’OCU, una organització de consumidors, va comprar ofertes a 91 súpers, i en 1 de cada 5 n’hi havia alguna de mal cobrada.',
            },
            {
                text: 'Aquesta era l’oferta del cafè. Quant havies de pagar pels dos paquets?',
                toca: ['lotCafe'],
                mira: 'promoCafe',
                pista: 'És el preu dels dos junts, amb l’oferta.',
                perque: 'Havien de ser {lotCafe}, i te n’han cobrat {cafe}: dos paquets sencers.',
                blau: ['preuCafe'],
            },
            {
                text: 'Quant t’han de tornar?',
                escriu: m => m.valor('dteCafe'),
                unitat: '€',
                mira: 'promoCafe',
                pista: 'És el que t’havien de rebaixar: la meitat d’un paquet.',
                perque: 'Són {resposta}. Ves al taulell d’atenció al client amb el tiquet i el fullet: el que diu un fullet d’ofertes, la botiga ho ha de complir.',
                blau: ['preuCafe'],
            },
            {
                text: 'I de tot el que has pagat, quant són impostos?',
                toca: ['iva'],
                mira: 'iva',
                pista: 'És la suma de les tres quotes.',
                perque: 'Són {iva}, i ja anaven dins dels preus. La lletra de cada producte diu quin IVA paga: A, un 4 %; B, un 10 %, i C, un 21 %.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El fullet diu que l’oli, abans, valia {oli}. Quin preu «d’abans» hi pot posar la botiga?',
                tria: ['El més baix de l’últim mes', 'El més alt de l’últim any', 'El que ella vulgui'],
                mira: 'tot',
                mostra: 'promoOli',
                pista: 'Pensa què passaria si apugessin l’oli uns dies abans de l’oferta.',
                perque: 'Així no serveix de res apujar-lo uns dies abans perquè la rebaixa sembli més gran. Si tens un tiquet de fa dues setmanes amb un preu més baix, pots reclamar.',
                font: 'Llei 7/1996, d’ordenació del comerç al detall, article 20.',
                blau: ['oli'],
            },
            {
                nivell: 3,
                text: `Agafes un cafè de {preuCafe} i un altre de ${dec(CAFE_CAR)} €, i l’oferta val per a tots dos. Quant pagaràs?`,
                escriu: m => CAFE_CAR + (1 - m.valor('rebaixaCafe') / 100) * m.valor('preuCafe'),
                unitat: '€',
                mira: 'tot',
                mostra: 'condicions',
                pista: 'La segona unitat va a meitat de preu, però quina és la segona? Ho diu la lletra petita del fullet.',
                perque: m =>
                    `{resposta}: es rebaixa la més barata de les dues. Si rebaixessin l’altra, pagaries ${dec(m.valor('preuCafe') + CAFE_CAR / 2)} €. Per això, amb aquestes ofertes convé agafar dues coses que valguin igual.`,
                formula: m => `${dec(CAFE_CAR)} + {${m.numero('preuCafe')}}/{2}`,
                blau: [],
            },
            {
                nivell: 3,
                text: 'Una família guanya {sou} al mes i en gasta {despesa} en compres com aquesta. Quin tant per cent del sou se li’n va en l’IVA d’aquestes compres?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => (100 * partIva(m) * m.valor('despesa')) / m.valor('sou'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'iva',
                pista: 'En aquest tiquet, quina part del total és IVA?',
                perque: m =>
                    `Un {resposta}. Si en guanyés 4.000 i gastés el mateix, només un ${dec((100 * partIva(m) * m.valor('despesa')) / 4000, 1)} %. Per això es diu que l’IVA és un impost regressiu: pesa més a qui guanya menys.`,
                formula: m =>
                    `{${m.numero('iva')}}/{${m.numero('total')}} · {${m.numero('despesa')}}/{${m.numero('sou')}} = ${dec((partIva(m) * m.valor('despesa')) / m.valor('sou'), 3)}`,
                blau: ['iva', 'total'],
            },
        ],
        final: {
            titol: 'Has de reclamar {dteCafe}',
            text: {
                '3 × 2':
                    'Rebaixa molt, però només si en necessites tres. Si en vols un, cap de les tres no et serveix.',
                'La 2a unitat, a meitat de preu':
                    'No és la meitat, és una quarta part: el primer el pagues sencer. Si en vols un, cap de les tres no et serveix.',
                'La 2a unitat, un 70 % més barata':
                    'És la que rebaixa més, però no un 70 %: el primer el pagues sencer. Si en vols un, cap de les tres no et serveix.',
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
                pista: 'Multiplica els quilos pel preu d’un quilo.',
            },
            {
                text: 'Hi ha dos paquets de cereals. Amb quin et surt més barat cada quilo?',
                toca: ['kgPetit'],
                mira: 'promoCereals',
                pista: 'No miris el preu del paquet: mira el d’un quilo.',
                perque: 'Amb el petit: {kgPetit}. El gran, que diu «format estalvi», surt a {kgGran}. El preu del quilo també és a l’etiqueta del prestatge: hi ha de ser per llei.',
                blau: ['kgGran'],
            },
            {
                falta: 'kgCafe',
                mira: 'promoCafe',
                pista: 'Dos paquets fan mig quilo. Quant valdria un quilo sencer?',
            },
            {
                text: 'L’anunci diu «un 50 % més, gratis»: 12 iogurts pel preu de 8. Quin descompte és?',
                tria: ['Un 33 %', 'Un 50 %', 'Un 25 %'],
                mira: 'promoIogurts',
                pista: 'De 12 iogurts, quants te’n regalen?',
                perque: 'Te’n regalen 4 de 12, una tercera part: és un 3 × 2 amb un altre nom. Un 50 % més de iogurts no és la meitat de preu.',
            },
            {
                text: 'Has comprat massa detergent i en vols tornar un. Quants dies tens?',
                toca: ['diesTornar'],
                mira: 'full1',
                pista: 'Busca on parla de canvis i devolucions.',
                perque: 'Quinze, amb el tiquet. Si el producte està bé, cap llei no obliga la botiga a acceptar-lo: cada una hi posa les seves normes.',
            },
            {
                text: 'De les coses de la lletra C has pagat {totalC}. Per què l’IVA no és el 21 % de {totalC}?',
                tria: [
                    'Perquè el 21 % es calcula sobre la base',
                    'Perquè han arrodonit els cèntims',
                    'Perquè n’hi ha que paguen un 10 %',
                ],
                mira: 'iva',
                pista: 'La base és el preu sense IVA.',
                perque: 'L’IVA s’afegeix al preu que hi havia abans. Per treure’l, divideix per 1,21: {totalC} : 1,21 = {baseC}. La resta, {quotaC}, és l’IVA.',
                groc: ['quotaC'],
                blau: ['baseC', 'totalC'],
            },
            {
                text: 'Si haguessis pagat amb tres bitllets de 20 €, quant t’haurien de tornar?',
                escriu: m => BITLLETS * 20 - m.valor('total'),
                unitat: '€',
                mira: 'total',
                pista: 'Tres bitllets de 20 € són 60 €.',
                perque: 'Són {resposta}. Ho pots fer de cap: de 51,34 a 52 hi van 66 cèntims i, de 52 a 60, 8 euros.',
                blau: ['total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: `Fa dos anys, aquesta mateixa compra valia ${dec(FA_DOS_ANYS)} €. Quin tant per cent s’ha apujat cada any, de mitjana?`,
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => 100 * pujada(m),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'total',
                pista: 'Si cada any s’apuja el mateix tant per cent, el preu es multiplica dues vegades pel mateix nombre.',
                perque: m =>
                    `Un {resposta} cada any. En dos anys, un ${dec(100 * (m.valor('total') / FA_DOS_ANYS - 1), 1)} %, una mica més del doble, perquè el segon any la pujada es calcula sobre un preu que ja havia pujat.`,
                formula: m => `({${m.numero('total')}}/{${dec(FA_DOS_ANYS)}})^{1/2} − 1 = ${dec(pujada(m), 3)}`,
                blau: ['total'],
            },
            {
                nivell: 3,
                text: 'Amb la targeta de client, la botiga apunta tot el que compres. Li pots demanar que t’ho ensenyi?',
                tria: [
                    'Sí: gratis, i en un mes com a màxim',
                    'Sí, però t’ho pot cobrar',
                    'No: les dades són de la botiga',
                ],
                mira: 'tot',
                mostra: 'client',
                pista: 'De qui són, aquestes dades?',
                perque: 'Són dades teves, encara que les guardi la botiga, i també pots demanar que les esborri. Els descomptes de la targeta no són un regal: els pagues amb aquesta informació.',
                font: 'Reglament (UE) 2016/679, de protecció de dades, articles 12, 15 i 17.',
            },
            {
                nivell: 3,
                text: 'Les mandarines surten més barates en malla que soltes, però potser alguna es farà malbé. Quin tant per cent en pots llençar, com a màxim, perquè la malla et surti a compte?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => 100 * malbaratat(m),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'promoMandarines',
                pista: 'Amb el que val la malla, quants quilos en compraries de soltes?',
                perque: m =>
                    `Un {resposta}: de {pesMalla}, uns ${Format.numero(1000 * m.valor('pesMalla') * malbaratat(m), {})} grams, tres o quatre mandarines. Si en llences més, val més comprar-les soltes.`,
                formula: m => `1 − {${m.numero('kgMalla')}}/{${m.numero('kgGranel')}} = ${dec(malbaratat(m), 3)}`,
                blau: ['kgMalla', 'kgGranel'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si dos paquets no són iguals, compara el preu d’un quilo. I si una oferta et fa agafar-ne més, mira què et rebaixen de tot plegat.',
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
                corbes: [{ id: 'pctIvaSou', nom: 'Tant per cent del sou', on: 1200 }],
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
                titol: 'El que compraràs amb 100 €, amb els preus d’avui',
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
                text: 'Tres ofertes per a les mateixes galetes. Fes que la més barata sigui el 3 × 2.',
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
                perque: 'Amb {paquets}, cada un surt a {cada3x2}. Però va de tres en tres: si n’agafes un més, aquell el pagues sencer.',
            },
            {
                text: 'Agafes dos paquets. Fes que rebaixar només el segon sigui com un 30 % de tots dos.',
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
                perque: 'Cal un {rebaixaSegon}: només te’n rebaixen un dels dos i, de tot plegat, és la meitat.',
            },
            {
                text: 'El paquet val igual, però hi posen menys galetes. Fes que el quilo sigui un 25 % més car.',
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
                perque: 'Hi ha una cinquena part menys de galetes, i el quilo és una quarta part més car. En diuen «reduflació».',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'En una família que guanya {sou} al mes, l’IVA d’aquestes compres és un {pctIvaSou} del sou. Amb quin sou seria menys d’un 2 %, si gastés el mateix?',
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
                perque: 'A partir de {sou}. L’IVA és el mateix, però pesa menys en un sou més alt. Qui guanya més sol gastar més, però no en menjar i sabó.',
            },
            {
                nivell: 3,
                text: 'Guardes 100 € en un calaix, i els preus pugen un {inflacio} cada any. D’aquí a quants anys hi compraràs menys del que avui val 80 €?',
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
                perque: 'D’aquí a {anysCalaix}. Al calaix hi continuarà havent 100 €, però hi compraràs el que avui val {valCalaix}. Si n són els anys:',
                formula: '{100}/{1,03^{n}}',
            },
        ],
        final: {
            titol: 'Quants en vols, de debò?',
            text: 'Si només en vols un, el 30 % és l’única oferta que et serveix. I si n’agafes tres, el 3 × 2 rebaixa una mica més.',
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
