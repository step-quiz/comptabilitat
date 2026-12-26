/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/tiquet-paper.js
 * ROL: El tiquet, estret i llarg, com surt de la caixa, i la portada del fullet d'ofertes
 *      que havia arribat a la bústia, i què vol dir cada línia. Com a molts tiquets de debò,
 *      primer hi ha tot al preu normal i les rebaixes són al final; i cada producte porta la
 *      lletra de l'IVA que paga. El súper, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/tiquet.js
 * ============================================================================
 */
'use strict';

Documents.tiquet.paper = model => {
    const { files, taula, text } = Impres;
    const marca = { tipus: 'marca', logo: 'nevera', nom: 'La Nevera Plena' };
    const MOSTRA = 'Paper de mostra, fet per aprendre. El súper, els preus i els codis són inventats.';

    // ── El tiquet ──────────────────────────────────────────────────────────
    const ARTICLES = 23; // els que es pesen compten com un
    const PUNTS_ABANS = 1200;
    const punts = Math.floor(model.valor('total')); // un per cada euro
    const totsElsPunts = PUNTS_ABANS + punts;

    /** Les coses que paguen un mateix IVA. Cada una: [producte, preu d'un, id de l'import]. */
    const compra = (lletra, que, ...coses) => ({
        id: `compra${lletra}`,
        estil: 'compra',
        nom: `El que has comprat, lletra ${lletra}`,
        que,
        cos: [
            taula(
                ['PREU', 'IMPORT', 'IVA'],
                ...coses.map(([producte, preu, id]) => [producte, preu, `{${id}:sol}`, lletra, { nombre: id }])
            ),
        ],
    });
    /** Una fila de la taula de l'IVA. */
    const filaIva = (lletra, que) => [
        `${lletra} {iva${lletra}}`,
        ...['base', 'quota', 'total'].map(columna => `{${columna}${lletra}:sol}`),
        { nombre: `quota${lletra}`, nom: `L’IVA de la lletra ${lletra}`, que },
    ];

    const tiquet = [
        {
            id: 'botiga',
            nom: 'La botiga',
            que: 'El nom, el NIF i l’adreça de la botiga hi han de ser per llei: si has de reclamar, és a qui ho has de dir.',
            cal: 'gestions',
            cos: [
                marca,
                text('centre', 'La Nevera Plena, SCCL · NIF F-00000000'),
                text('centre', 'C. de la Compra, 8, 00000 Vilaexemple'),
                files(
                    [
                        'Factura simplificada',
                        '0042-003-118274',
                        {
                            id: 'numTiquet',
                            que: '«Factura simplificada» és el nom legal del tiquet. El número és el d’aquesta compra, i te’l demanaran si reclames.',
                        },
                    ],
                    [
                        '5/12/2026',
                        '11:48',
                        {
                            id: 'dataTiquet',
                            nom: 'El dia i l’hora',
                            que: 'Serveixen per saber si una oferta encara valia i fins quin dia pots tornar una cosa.',
                        },
                    ],
                    [
                        'Caixa 3',
                        'Operació 0127',
                        {
                            id: 'caixa',
                            nom: 'La caixa',
                            que: 'Per quina caixa vas passar i quina compra d’aquell dia era. Només ho fa servir la botiga.',
                            cal: 'no',
                        },
                    ]
                ),
            ],
        },
        compra(
            'A',
            'Cada línia és un producte: quants n’has agafat, què val cada un i quant sumen. Els de la lletra A són els més bàsics, i paguen un 4 % d’IVA.',
            ['{llets:sol} LLET SENCERA 1 L', '{preuLlet:sol}', 'llet'],
            ['1 OUS L, UNA DOTZENA', '', 'ous'],
            ['1 OLI D’OLIVA V. EXTRA 1 L', '', 'oli'],
            ['PLÀTANS {pesPlatans}', '{preuPlatans}', 'platans'],
            ['1 MANDARINES, MALLA 2 kg', '', 'mandarines'],
            ['1 PA DE PAGÈS 800 g', '', 'pa']
        ),
        compra(
            'B',
            'La resta del menjar: la carn, la pasta, el cafè, les galetes… La lletra B vol dir que paga un 10 % d’IVA.',
            ['{quantsMacarrons:sol} MACARRONS 500 g', '{preuMacarrons:sol}', 'macarrons'],
            ['{quantsCafe:sol} CAFÈ MÒLT 250 g', '{preuCafe:sol}', 'cafe'],
            ['PIT DE POLLASTRE {pesPollastre}', '{preuPollastre}', 'pollastre'],
            ['1 CEREALS 500 g', '', 'cereals']
        ),
        compra(
            'C',
            'El que no és menjar i les begudes amb sucre. La lletra C vol dir que paguen un 21 % d’IVA, com la roba o un mòbil.',
            ['{quantsDetergent:sol} DETERGENT 40 RENTADES', '{preuDetergent:sol}', 'detergent'],
            ['1 PAPER HIGIÈNIC, 12 ROTLLOS', '', 'paperWc'],
            ['1 REFRESC DE COLA 2 L', '', 'refresc'],
            ['1 BOSSA', '', 'bossa']
        ),
        {
            id: 'ofertes',
            titol: 'Ofertes aplicades',
            que: 'El que t’han rebaixat. A molts tiquets, com aquest, no surt al costat del producte: s’ha d’anar a buscar al final.',
            cal: 'sempre',
            cos: [
                files(
                    ['−{rebaixaOli} oli d’oliva', '−{dteOli:sol}'],
                    ['3 × 2 macarrons', '−{dteMacarrons:sol}'],
                    ['2a unitat −{rebaixaDetergent} detergent', '−{dteDetergent:sol}']
                ),
            ],
        },
        {
            id: 'total',
            nom: 'El total',
            que: 'El compte final: tot al preu normal, menys les rebaixes. És el que has pagat.',
            cal: 'sempre',
            cos: [
                files(
                    ['Suma', '{suma:sol}'],
                    ['Ofertes', '−{rebaixat:sol}'],
                    ['Total a pagar', '{total}', { classe: 'gros' }],
                    [
                        'Articles',
                        String(ARTICLES),
                        {
                            id: 'articles',
                            que: `Quantes coses has comprat. Compta-les a casa: si no en tens ${ARTICLES}, potser n’han passat alguna dues vegades.`,
                            cal: '',
                        },
                    ],
                    [
                        'Targeta',
                        '**** 0000',
                        {
                            id: 'targeta',
                            que: 'Amb quina targeta has pagat. Només hi ha les últimes xifres perquè ningú no la pugui copiar.',
                            cal: 'no',
                        },
                    ],
                    [
                        'Autorització',
                        '000000',
                        {
                            id: 'autoritzacio',
                            que: 'El número amb què el banc ha acceptat el pagament. Serveix per reclamar si te’l cobren dues vegades.',
                            cal: 'gestions',
                        },
                    ]
                ),
            ],
        },
        {
            id: 'iva',
            titol: 'IVA inclòs',
            que: 'L’impost que ja anava dins dels preus. La botiga el cobra i el passa a Hisenda: no se’l queda.',
            cos: [
                taula(
                    ['Base', 'Quota', 'Total'],
                    filaIva(
                        'A',
                        'De les coses de la lletra A has pagat {totalA}: {baseA} són el preu i {quotaA}, l’impost.'
                    ),
                    filaIva(
                        'B',
                        'De les coses de la lletra B has pagat {totalB}: {baseB} són el preu i {quotaB}, l’impost.'
                    ),
                    filaIva(
                        'C',
                        'És la lletra amb què menys has gastat, {totalC}, i la que més impost paga: {quotaC}, més de la meitat de tot l’IVA.'
                    ),
                    ['Total', '{bases:sol}', '{iva:sol}', '{total:sol}', { classe: 'cap', nombre: 'iva' }]
                ),
            ],
        },
        {
            id: 'client',
            nom: 'El club de la botiga',
            que: 'Els punts et tornen una mica del que gastes si hi tornes a comprar. A canvi, el súper sap tot el que compres.',
            cal: '',
            cos: [
                files(
                    [
                        'Targeta de client',
                        '0000 0000 0000',
                        {
                            id: 'numClient',
                            que: 'El teu número de client. Cada vegada que l’ensenyes, la botiga hi apunta què t’has endut.',
                            cal: 'no',
                        },
                    ],
                    [
                        'Punts d’avui',
                        Format.numero(punts, {}),
                        { id: 'puntsAvui', que: 'En aquesta botiga, un punt per cada euro. Els cèntims no compten.' },
                    ],
                    [
                        'Punts que tens',
                        Format.numero(totsElsPunts, {}),
                        {
                            id: 'puntsTots',
                            que: `Cada 100 punts són 1 €, i ara en tens per ${Format.text(totsElsPunts / 100, { unitat: '€' })}. És com si et rebaixessin un 1 % de tot, però més tard.`,
                        },
                    ]
                ),
            ],
        },
        {
            id: 'cupo',
            estil: 'val',
            nom: 'Un cupó',
            que: 'Si en gastes 50 €, 5 € són un 10 %. Però si en gastes 100, els mateixos 5 € ja només són un 5 %.',
            cal: '',
            cos: [text('crit', 'Cupó de 5 €'), 'en una compra de 50 € o més, del 7 al 20 de desembre'],
        },
        {
            id: 'devolucions',
            nom: 'Canvis i devolucions',
            que: 'Fins quan pots tornar el que has comprat, i el codi amb què la caixa troba la teva compra.',
            cal: 'gestions',
            cos: [
                files(
                    [
                        'Canvis i devolucions',
                        '15 dies, amb tiquet',
                        {
                            id: 'diesTornar',
                            que: 'Si el producte està bé, cap llei no obliga la botiga a acceptar-lo: cada una hi posa les seves normes. Si està espatllat, sí que te l’han de canviar.',
                        },
                    ],
                    [
                        'Frescos i congelats',
                        'No es canvien',
                        {
                            id: 'frescos',
                            que: 'La botiga no pot saber com els has guardat. Però si ja eren dolents quan els vas comprar, te n’han de tornar els diners.',
                        },
                    ]
                ),
                { tipus: 'codi', xifres: '00420031182740512202600001' },
                text('centre', '0042 003 118274 05122026'),
            ],
        },
        {
            id: 'mostra1',
            estil: 'mostra1',
            nom: 'L’avís de mostra',
            que: 'Aquest tiquet no és de ningú: és fet per aprendre. Els de debò s’esborren amb la calor: si n’has de guardar un, fes-li una foto.',
            cal: 'no',
            cos: [text('centre', MOSTRA)],
        },
    ];

    // ── El fullet: vuit ofertes, dues a cada fila ──────────────────────────
    const oferta = ({ id, titol, dibuix, crit, sobre, que, cal, cos }) => ({
        id,
        estil: 'oferta',
        titol,
        que,
        cal,
        cos: [{ tipus: 'dibuix', nom: dibuix }, text('crit', crit), sobre && text('sobre', sobre), cos].filter(Boolean),
    });
    const PREU = { classe: 'preu' }; // el que l'anunci vol que es vegi
    const ofertes = [
        [
            {
                id: 'promoMacarrons',
                titol: 'Macarrons, 500 g',
                dibuix: 'pasta',
                crit: '3 × 2',
                que: 'En pagues dos i te n’emportes tres: de tot plegat, un {pctMacarrons} menys. Si només en vols un o dos, no et rebaixen res.',
                cos: files(
                    ['1 paquet', '{preuMacarrons}'],
                    ['3 paquets, {pesMacarrons}', '{lotMacarrons}', PREU],
                    ['1 kg, amb l’oferta', '{kgMacarrons}']
                ),
            },
            {
                id: 'promoCafe',
                titol: 'Cafè mòlt, 250 g',
                dibuix: 'cafe',
                crit: '2a unitat −50 %',
                que: 'El segon paquet va a meitat de preu, però el primer el pagues sencer: de tots dos junts, un {pctCafe} menys.',
                cos: files(
                    ['1 paquet', '{preuCafe}'],
                    ['2 paquets, {pesCafe}', '{lotCafe}', PREU],
                    ['1 kg, amb l’oferta', '{kgCafe}']
                ),
            },
        ],
        [
            {
                id: 'promoDetergent',
                titol: 'Detergent, 40 rentades',
                dibuix: 'detergent',
                crit: '2a unitat −70 %',
                que: 'El 70 % només és de la segona ampolla. De totes dues juntes, un {pctDetergent} menys.',
                cos: files(
                    ['1 ampolla', '{preuDetergent}'],
                    ['2 ampolles, {rentades}', '{lotDetergent}', PREU],
                    ['1 rentada, amb l’oferta', '{rentada}']
                ),
            },
            {
                id: 'promoOli',
                titol: 'Oli d’oliva verge extra, 1 L',
                dibuix: 'oli',
                crit: '−{rebaixaOli}',
                que: 'Una rebaixa de les de tota la vida: te la fan encara que només n’agafis una ampolla.',
                cos: files(
                    [
                        'Abans',
                        '{oli}',
                        {
                            nom: 'Preu d’abans',
                            que: 'Per llei, ha de ser el preu més baix de l’últim mes. Així no el poden apujar uns dies abans perquè la rebaixa sembli més gran.',
                        },
                    ],
                    ['Ara', '{oliOferta}', PREU]
                ),
            },
        ],
        [
            {
                id: 'promoCereals',
                titol: 'Cereals de blat de moro',
                dibuix: 'cereals',
                crit: 'Format estalvi!',
                que: 'La mateixa marca, en dues mides. No és cap oferta: per saber quin surt més barat, compara el preu d’un quilo.',
                cal: 'sempre',
                cos: taula(
                    ['El paquet', '1 kg'],
                    ['Paquet de 375 g', '{cerealsPetit}', '{kgPetit}', { nombre: 'kgPetit' }],
                    ['Paquet de 500 g', '{cereals}', '{kgGran}', { nombre: 'kgGran' }]
                ),
            },
            {
                id: 'promoIogurts',
                titol: 'Iogurt natural, 125 g',
                dibuix: 'iogurt',
                crit: '12 pel preu de 8',
                sobre: 'Un 50 % més, gratis!',
                que: 'Te’n regalen 4 de 12, una tercera part. És com un 3 × 2: un 33 % menys, no la meitat.',
                cos: files(
                    ['12 iogurts, {pesIogurts}', '{iogurts}', PREU],
                    ['1 iogurt', '{cadaIogurt}'],
                    ['1 kg', '{kgIogurts}']
                ),
            },
        ],
        [
            {
                id: 'promoMandarines',
                titol: 'Mandarines',
                dibuix: 'mandarina',
                crit: 'Ara és el temps!',
                que: 'La mateixa fruita, en malla o solta. Si no te les has de menjar totes, potser la malla no et surt a compte.',
                cos: taula(
                    ['La malla', '1 kg'],
                    ['Malla de {pesMalla}', '{mandarines}', '{kgMalla}', { nombre: 'kgMalla' }],
                    ['Soltes, a pes', '', '{kgGranel}']
                ),
            },
            {
                id: 'promoFormatge',
                titol: 'Formatge tendre, a talls, 200 g',
                dibuix: 'formatge',
                crit: '−{rebaixaFormatge}',
                sobre: 'Només amb la targeta de client',
                que: 'Una rebaixa només per als qui tenen la targeta de la botiga. És gratis, però amb la targeta saben què compres.',
                cos: files(
                    ['Abans', '{formatge}'],
                    ['Amb la targeta', '{formatgeSoci}', PREU],
                    ['1 kg, amb la targeta', '{kgFormatge}']
                ),
            },
        ],
    ];
    const fullet = [
        [
            [
                {
                    id: 'portada',
                    nom: 'Els dies de les ofertes',
                    que: 'Vas anar a comprar el dia 5: totes les ofertes encara valien. Un fullet d’ofertes és un compromís: si hi diu un preu, l’han de complir.',
                    cal: 'sempre',
                    cos: [
                        { tipus: 'dibuix', nom: 'nevera' },
                        marca,
                        text('crit', 'Ofertes de la setmana'),
                        'Del 3 al 9 de desembre de 2026',
                    ],
                },
            ],
        ],
        ...ofertes.map(fila => fila.map(dades => [oferta(dades)])),
        [
            [
                {
                    id: 'condicions',
                    nom: 'La lletra petita del fullet',
                    que: 'Els límits de les ofertes. «Fins que s’acabin» vol dir que no et garanteixen que en quedi.',
                    cal: '',
                    cos: [
                        text(
                            'petita',
                            'Ofertes vàlides del 3 al 9 de desembre de 2026 o fins que s’acabin els productes. Màxim, 6 unitats per client. A les ofertes de la 2a unitat es rebaixa la més barata de les dues. Tots els preus porten l’IVA inclòs.'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'mostra2',
                    nom: 'L’avís de mostra',
                    que: 'Aquest fullet no és de cap botiga: és fet per aprendre.',
                    cal: 'no',
                    cos: [text('mostra', MOSTRA)],
                },
            ],
        ],
    ];

    return {
        descripcio:
            'Fotografia d’un tiquet del súper, llarg i estret, i d’un fullet d’ofertes, damunt d’una bossa de paper. Al costat hi ha dues mandarines.',
        foto: 'compra',
        cares: [
            { nom: 'el tiquet', marca: 'nevera', estil: 'tiquet', franges: [[tiquet]] },
            { nom: 'el fullet', marca: 'nevera', estil: 'fullet', franges: fullet },
        ],
    };
};
