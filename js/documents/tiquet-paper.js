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
            que: 'Són el nom, el NIF i l’adreça de la botiga. Hi han de ser per llei, perquè sàpigues a qui has de reclamar si hi ha algun problema.',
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
                            que: '«Factura simplificada» és el nom legal del tiquet de compra. El número identifica aquesta compra, i te’l demanaran si has de reclamar.',
                        },
                    ],
                    [
                        '5/12/2026',
                        '11:48',
                        {
                            id: 'dataTiquet',
                            nom: 'El dia i l’hora',
                            que: 'És el dia i l’hora en què vas pagar. Et serveixen per saber si una oferta encara era vàlida, i fins quin dia pots tornar un producte.',
                        },
                    ],
                    [
                        'Caixa 3',
                        'Operació 0127',
                        {
                            id: 'caixa',
                            nom: 'La caixa',
                            que: 'Diuen per quina caixa vas passar, i quina compra d’aquell dia era la teva. Són dades que només fa servir la botiga.',
                            cal: 'no',
                        },
                    ]
                ),
            ],
        },
        compra(
            'A',
            'Cada línia és un producte: quantes unitats n’has agafat, quant val cada unitat i quant sumen. Els productes de la lletra A són els més bàsics, i paguen un 4 % d’IVA.',
            ['{llets:sol} LLET SENCERA 1 L', '{preuLlet:sol}', 'llet'],
            ['1 OUS L, UNA DOTZENA', '', 'ous'],
            ['1 OLI D’OLIVA V. EXTRA 1 L', '', 'oli'],
            ['PLÀTANS {pesPlatans}', '{preuPlatans}', 'platans'],
            ['1 MANDARINES, MALLA 2 kg', '', 'mandarines'],
            ['1 PA DE PAGÈS 800 g', '', 'pa']
        ),
        compra(
            'B',
            'Aquí hi ha la resta del menjar: la carn, la pasta, el cafè, els cereals… La lletra B vol dir que aquests productes paguen un 10 % d’IVA.',
            ['{quantsMacarrons:sol} MACARRONS 500 g', '{preuMacarrons:sol}', 'macarrons'],
            ['{quantsCafe:sol} CAFÈ MÒLT 250 g', '{preuCafe:sol}', 'cafe'],
            ['PIT DE POLLASTRE {pesPollastre}', '{preuPollastre}', 'pollastre'],
            ['1 CEREALS 500 g', '', 'cereals']
        ),
        compra(
            'C',
            'Aquí hi ha les begudes amb sucre i tot el que no és menjar. La lletra C vol dir que aquests productes paguen un 21 % d’IVA, com la roba o un mòbil.',
            ['{quantsDetergent:sol} DETERGENT 40 RENTADES', '{preuDetergent:sol}', 'detergent'],
            ['1 PAPER HIGIÈNIC, 12 ROTLLOS', '', 'paperWc'],
            ['1 REFRESC DE COLA 2 L', '', 'refresc'],
            ['1 BOSSA', '', 'bossa']
        ),
        {
            id: 'ofertes',
            titol: 'Ofertes aplicades',
            que: 'Són els euros que t’han rebaixat. En molts tiquets, com en aquest, les rebaixes no surten al costat de cada producte, i les has d’anar a buscar al final.',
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
            que: 'És el que has pagat: el preu normal de tots els productes, menys les rebaixes.',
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
                            que: `És el nombre de productes que has comprat. Quan arribis a casa, compta’ls: si no en tens ${ARTICLES}, potser te n’han cobrat algun dues vegades.`,
                            cal: '',
                        },
                    ],
                    [
                        'Targeta',
                        '**** 0000',
                        {
                            id: 'targeta',
                            que: 'És la targeta amb què has pagat. Només hi surten les últimes xifres, perquè ningú no pugui copiar el número sencer.',
                            cal: 'no',
                        },
                    ],
                    [
                        'Autorització',
                        '000000',
                        {
                            id: 'autoritzacio',
                            que: 'És el número amb què el banc ha acceptat el pagament. Et serveix per reclamar, si algun dia et cobren la mateixa compra dues vegades.',
                            cal: 'gestions',
                        },
                    ]
                ),
            ],
        },
        {
            id: 'iva',
            titol: 'IVA inclòs',
            que: 'L’IVA és un impost que ja anava dins dels preus. La botiga te’l cobra, però no se’l queda: després l’ha de pagar a Hisenda.',
            cos: [
                taula(
                    ['Base', 'Quota', 'Total'],
                    filaIva(
                        'A',
                        'Pels productes de la lletra A has pagat {totalA}: {baseA} són el preu, i {quotaA} són l’impost.'
                    ),
                    filaIva(
                        'B',
                        'Pels productes de la lletra B has pagat {totalB}: {baseB} són el preu, i {quotaB} són l’impost.'
                    ),
                    filaIva(
                        'C',
                        'Amb els productes de la lletra C has gastat menys diners que amb els altres: {totalC}. En canvi, són els que paguen més impost: {quotaC}, més de la meitat de tot l’IVA.'
                    ),
                    ['Total', '{bases:sol}', '{iva:sol}', '{total:sol}', { classe: 'cap', nombre: 'iva' }]
                ),
            ],
        },
        {
            id: 'client',
            nom: 'El club de la botiga',
            que: 'Si tornes a comprar en aquest súper, amb els punts et fan un petit descompte. A canvi, el súper sap tot el que compres.',
            cal: '',
            cos: [
                files(
                    [
                        'Targeta de client',
                        '0000 0000 0000',
                        {
                            id: 'numClient',
                            que: 'És el teu número de client. Cada vegada que ensenyes la targeta, la botiga apunta què has comprat.',
                            cal: 'no',
                        },
                    ],
                    [
                        'Punts d’avui',
                        Format.numero(punts, {}),
                        {
                            id: 'puntsAvui',
                            que: 'En aquesta botiga et donen un punt per cada euro que gastes. Els cèntims no compten.',
                        },
                    ],
                    [
                        'Punts que tens',
                        Format.numero(totsElsPunts, {}),
                        {
                            id: 'puntsTots',
                            que: `Cada 100 punts valen 1 €. Per tant, els punts que tens ara valen ${Format.text(totsElsPunts / 100, { unitat: '€' })}. És com un descompte de l’1 % en totes les compres, però te’l fan més endavant.`,
                        },
                    ]
                ),
            ],
        },
        {
            id: 'cupo',
            estil: 'val',
            nom: 'Un cupó',
            que: 'Si gastes 50 €, un descompte de 5 € és un 10 %. En canvi, si gastes 100 €, els mateixos 5 € només són un 5 %.',
            cal: '',
            cos: [text('crit', 'Cupó de 5 €'), 'en una compra de 50 € o més, del 7 al 20 de desembre'],
        },
        {
            id: 'devolucions',
            nom: 'Canvis i devolucions',
            que: 'Aquí diu fins quin dia pots tornar el que has comprat. El codi de barres serveix perquè la caixa trobi la teva compra.',
            cal: 'gestions',
            cos: [
                files(
                    [
                        'Canvis i devolucions',
                        '15 dies, amb tiquet',
                        {
                            id: 'diesTornar',
                            que: 'Si el producte està bé, cap llei no obliga la botiga a acceptar-lo: cada botiga posa les seves normes. En canvi, si el producte està espatllat, te l’ha de canviar.',
                        },
                    ],
                    [
                        'Frescos i congelats',
                        'No es canvien',
                        {
                            id: 'frescos',
                            que: 'La botiga no pot saber si a casa has guardat bé aquests aliments. Però si ja eren dolents quan els vas comprar, t’ha de tornar els diners.',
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
            que: 'Aquest tiquet no és de ningú: l’hem inventat perquè aprenguis a llegir els tiquets de veritat. La tinta dels tiquets s’esborra amb la calor. Per tant, si n’has de guardar un, fes-li una foto.',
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
                que: 'Pagues dos paquets i te n’emportes tres. Per tant, el descompte és d’un {pctMacarrons}. Però si només vols un paquet o dos, no et rebaixen res.',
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
                que: 'El segon paquet val la meitat, però el primer paquet el pagues sencer. Per tant, si comptes els dos paquets junts, el descompte només és d’un {pctCafe}.',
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
                que: 'La rebaixa del 70 % només és per a la segona ampolla. Si comptes les dues ampolles juntes, el descompte és d’un {pctDetergent}.',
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
                que: 'És una rebaixa de les de tota la vida: te la fan encara que només compris una ampolla d’oli.',
                cos: files(
                    [
                        'Abans',
                        '{oli}',
                        {
                            nom: 'Preu d’abans',
                            que: 'Per llei, ha de ser el preu més baix que ha tingut l’oli durant l’últim mes. Així, la botiga no pot apujar el preu uns dies abans perquè la rebaixa sembli més gran.',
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
                que: 'Són els mateixos cereals, en paquets de dues mides. No és cap oferta: per saber quin paquet et surt més a compte, compara el preu d’un quilo.',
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
                que: 'Dels 12 iogurts que t’emportes, te’n regalen 4, que són una tercera part. Per tant, pagues un 33 % menys, i no la meitat. És com un 3 × 2.',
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
                que: 'Són les mateixes mandarines, en una malla o soltes. Si no te les has de menjar totes, potser la malla no et surt a compte.',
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
                que: 'Aquesta rebaixa només és per a qui té la targeta de la botiga. La targeta és gratis, però a canvi la botiga sap què compres.',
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
                    que: 'Vas anar a comprar el dia 5. Per tant, totes les ofertes encara eren vàlides. Si un fullet anuncia un preu, la botiga està obligada a complir-lo.',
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
                    que: 'Són els límits de les ofertes. «Fins que s’acabin» vol dir que la botiga no et garanteix que en quedi quan hi vagis.',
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
                    que: 'Aquest fullet no és de cap botiga: l’hem inventat perquè aprenguis a llegir els fullets de veritat.',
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
