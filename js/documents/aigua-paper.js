/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/aigua-paper.js
 * ROL: La factura de l'aigua tal com arriba a casa, i què vol dir cada línia. Els
 *      blocs són els que la Diputació de Barcelona descriu per a les de debò: dades de
 *      l'empresa, del contracte i de la factura, lectures, resum, gràfic, pagament i,
 *      al segon full, el detall. El disseny, l'empresa, els codis i els textos són
 *      inventats. L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/aigua.js
 * ============================================================================
 */
'use strict';

Documents.aigua.paper = model => {
    const { files, text, linia, adreca, capcalera, peu } = Impres;
    const DIES = 61; // d'octubre i novembre
    const NUM_FACTURA = 'AT26-06-012207';
    const marca = { tipus: 'marca', logo: 'aigua', nom: 'Aigües Tranquil·les' };
    const delFullNet = quin => Documents.aigua.prova.full.find(({ tipus }) => tipus === quin);
    const { trams, gastat, fins } = delFullNet('esglaons');
    const { barres, mitjana } = delFullNet('barres');

    const litresDia = (1000 * model.valor('consum')) / DIES;
    const litres = (x, decimals) => Format.text(x, { unitat: 'litres', decimals });

    // Els trams del detall: només els que tenen algun m³, com a les factures de debò
    const consumPerTrams = tarifa =>
        ['1', '2', '3', '4', '5']
            .filter(i => model.valor(`m3${tarifa}${i}`))
            .map(i => linia(`Tram ${i}`, [`m3${tarifa}${i}`, `preu${tarifa}${i}:4`], `import${tarifa}${i}`));

    /** La llista de preus. A cada tram, `on` és fins on arriba: «12 m³» o «sense límit». */
    const preusPerTrams = (tarifa, quants) => ({
        tipus: 'taula',
        files: [
            ['Fins a', 'Preu'],
            ...Array.from({ length: quants }, (_, i) => {
                const [n, ultim] = [i + 1, i === quants - 1];
                return [
                    `Tram ${n}`,
                    ultim ? 'sense límit' : `{limit${tarifa}${n}}`,
                    `{preu${tarifa}${n}:4}`,
                    {
                        nom: `Preu del tram ${n}`,
                        que: ultim
                            ? 'El preu de tots els m³ que ja no caben als altres trams.'
                            : i === 0
                              ? `El preu dels primers m³: fins a ${model.text(`limit${tarifa}1`)} cada dos mesos.`
                              : `El preu dels m³ a partir de ${model.text(`limit${tarifa}${i}`)} i fins a ${model.text(`limit${tarifa}${n}`)}.`,
                    },
                ];
            }),
        ],
    });

    const full1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'L’empresa que porta l’aigua fins a casa. No es pot triar: cada municipi en té una, pública o privada.',
                    cos: [
                        { tipus: 'ones' },
                        marca,
                        text(
                            'petita',
                            'Aigües Tranquil·les, SA · NIF A-00000000 · Pl. de la Bassa, 1, 00000 Vilaexemple. Servei municipal d’aigua potable.'
                        ),
                    ],
                },
                adreca('012207 / 0026 / A1 / 01', '0122070026010106'),
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'El més important de tot: quant has de pagar i de quins mesos.',
                    cal: 'sempre',
                    cos: [
                        files(['Import a pagar', '{total}', { classe: 'gros' }]),
                        files(
                            ['Núm. de factura', NUM_FACTURA, COMUNES.numFactura],
                            ['Data d’emissió', '4 de desembre de 2026', COMUNES.emissio],
                            [
                                'Període',
                                'de l’1/10/2026 al 30/11/2026',
                                {
                                    id: 'periode',
                                    que: 'Del primer a l’últim dia que cobreix la factura: tot l’octubre i tot el novembre.',
                                },
                            ],
                            ['Mesos facturats', '{mesos}'],
                            ['Data de càrrec', '14 de desembre de 2026', COMUNES.carrec]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'lectures',
                    titol: 'Lectures del comptador',
                    que: 'El que marcava el comptador el primer dia i l’últim. La diferència és el que has gastat.',
                    cos: [
                        files(
                            ['Lectura anterior (30/09/2026)', '{lecturaAbans}'],
                            ['Lectura actual (30/11/2026)', '{lecturaAra}'],
                            ['Consum', '{consum}', { classe: 'total', cal: 'sempre' }]
                        ),
                        files(
                            [
                                'Tipus de lectura',
                                'Real',
                                {
                                    que: 'Vol dir que han llegit el comptador. Si hi digués «estimada», el consum seria aproximat, i el corregirien en una altra factura.',
                                    cal: 'sempre',
                                },
                            ],
                            ['Núm. de comptador', '00AA000000', COMUNES.numComptador],
                            [
                                'Diàmetre',
                                '15 mm',
                                {
                                    que: 'La mida del comptador. Gairebé tots els pisos en tenen un de petit, com aquest.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'resum',
                    titol: 'Resum de la factura bimestral',
                    que: 'Els quatre imports que, sumats, fan el total. Bimestral vol dir de dos mesos.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Subministrament d’aigua', '{companyia}'],
                            ['Cànon de l’aigua', '{canonTotal}'],
                            ['Taxa de residus', '{residus}'],
                            ['IVA', '{iva}'],
                            ['Total a pagar', '{total}', { classe: 'total' }]
                        ),
                        text('petita', 'Trobaràs el detall de cada concepte al full 2.'),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'grafic',
                    titol: 'Consum de l’últim any (m³)',
                    que: 'Hi ha una barra per a cada factura, de dos mesos. Si una puja molt i no saps per què, potser hi ha una fuita.',
                    cos: [
                        { tipus: 'barres', barres, mitjana, eix: 5 },
                        files(
                            ['Aquesta factura', '{consum}', { classe: 'llegenda-real' }],
                            ['Mitjana', '{mitjana}', { classe: 'llegenda-mitjana' }]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'comparacio',
                    titol: 'Informació del consum',
                    que: 'Serveix per comparar el que gasteu amb altres mesos i amb altres cases.',
                    cos: [
                        files(
                            ['Consum del període', '{consum}'],
                            ['Consum dels últims 12 mesos', '{m3Any}'],
                            ['Cost mitjà de cada m³', '{preuMitja}'],
                            [
                                'Consum de cada dia',
                                litres(litresDia),
                                { que: 'Els litres que heu gastat cada dia, de mitjana, entre tots els de casa.' },
                            ],
                            [
                                'Per persona i dia',
                                litres(litresDia / model.valor('persones')),
                                {
                                    que: 'Els litres que ha gastat cadascú, cada dia. Serveix per comparar cases on viu més gent amb cases on en viu menys.',
                                },
                            ],
                            [
                                'Habitatges com el teu',
                                '19 m³',
                                { que: 'El que gasten de mitjana, en dos mesos, les cases que s’assemblen a la teva.' },
                            ]
                        ),
                    ],
                },
                {
                    id: 'avis',
                    titol: 'Sou més de tres a casa?',
                    que: 'Aquest avís sí que us pot estalviar diners. Des de la quarta persona, els trams s’allarguen, però només si ho demaneu.',
                    cos: [
                        text(
                            '',
                            'Demana l’ampliació de trams: truca al telèfon de gestions i tingues a mà el volant de convivència.'
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'pagament',
                    titol: 'Dades per al pagament',
                    que: 'De quin compte surten els diners i quin dia.',
                    cal: 'no',
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària', COMUNES.domiciliacio],
                            ['Entitat', 'Banc del Parc', COMUNES.entitat],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000', COMUNES.iban],
                            ['Mandat SEPA', 'AT-000000000000-0', COMUNES.mandat]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'telefons',
                    titol: 'Atenció al client',
                    que: 'Hi ha un telèfon per a cada cosa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Gestions i consultes',
                                '000 000 100',
                                {
                                    id: 'telGestions',
                                    que: 'Per canviar qualsevol dada del contracte, com ara les persones que viviu a casa.',
                                },
                            ],
                            [
                                'Lectures del comptador',
                                '000 000 101',
                                {
                                    id: 'telLectures',
                                    que: 'Si el comptador és dins de casa i no hi havia ningú quan el van venir a llegir, aquí pots dir què marca.',
                                },
                            ],
                            [
                                'Avaries (24 h)',
                                '000 000 102',
                                {
                                    id: 'telAvaries',
                                    que: 'Si no surt aigua o si veus una fuita al carrer. Contesten a qualsevol hora.',
                                },
                            ],
                            ['Web', 'aiguestranquilles.example', COMUNES.web]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'anunci',
                    nom: 'Publicitat',
                    que: 'És un anunci: no forma part del que has de pagar.',
                    cal: 'no',
                    cos: [
                        { tipus: 'ones' },
                        text('crit', 'Menys paper i la mateixa aigua: passa’t a la factura digital!'),
                        text('', 'Descarrega’t l’app i mira el consum de cada dia.*'),
                        text('petita', '* Només per a comptadors amb telelectura.'),
                    ],
                },
            ],
        ],
        [[peu('peu1', 'Full 1 de 2')]],
    ];

    const full2 = [
        [[capcalera(marca, NUM_FACTURA)]],
        [
            [
                {
                    id: 'contracte',
                    titol: 'Dades del contracte',
                    que: 'Qui té el contracte i com és la casa. D’aquí surten la quota i on s’acaba cada tram.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom', COMUNES.titular],
                            ['NIF', '***0000**', COMUNES.nif],
                            [
                                'Adreça',
                                'C. de la Mostra, 12, 3r 2a',
                                { que: 'On arriba l’aigua. No sempre és on arriba la carta.', cal: 'no' },
                            ],
                            [
                                'Núm. de contracte',
                                '0000000-0',
                                {
                                    id: 'numContracte',
                                    que: 'Te’l demanaran per a qualsevol gestió: canviar el titular, el compte o les persones que viviu a casa.',
                                },
                            ],
                            [
                                'Ús',
                                'Domèstic',
                                { que: 'Vol dir que és una casa. Els negocis tenen uns altres preus.', cal: 'no' },
                            ],
                            [
                                'Tipus d’habitatge',
                                'C',
                                {
                                    que: 'Una lletra que depèn de les aixetes que hi ha a casa. Fixa la quota de servei.',
                                    cal: 'no',
                                },
                            ],
                            ['Persones a casa', '{persones}']
                        ),
                    ],
                },
                {
                    id: 'detallAigua',
                    estil: 'detall',
                    titol: 'Detall de la factura',
                    nom: 'Subministrament d’aigua',
                    que: 'La primera part del detall: una quota fixa i els m³ que has gastat, separats per trams. Cada línia és una multiplicació.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Subministrament d’aigua', '{companyia}', { classe: 'cap' }],
                            linia('Quota de servei', ['mesos', 'preuQuota'], 'quota'),
                            ...consumPerTrams('Aigua')
                        ),
                    ],
                },
                {
                    id: 'detallCanon',
                    estil: 'detall',
                    nom: 'Cànon de l’aigua',
                    que: 'La segona part del detall: un impost de la Generalitat, que també té una part fixa i una de trams.',
                    cos: [
                        files(
                            ['Cànon de l’aigua', '{canonTotal}', { classe: 'cap' }],
                            linia('Part fixa', ['mesos', 'preuCanonFix'], 'canonFix'),
                            ...consumPerTrams('Canon')
                        ),
                    ],
                },
                {
                    id: 'detallResidus',
                    estil: 'detall',
                    nom: 'Taxa de residus',
                    que: 'La tercera part del detall. No és aigua: és la recollida de les escombraries.',
                    cos: [
                        files(
                            ['Taxa de residus', '{residus}', { classe: 'cap' }],
                            linia('Recollida', ['mesos', 'preuResidus'], 'residus')
                        ),
                    ],
                },
                {
                    id: 'detallIva',
                    estil: 'detall',
                    nom: 'IVA i total',
                    que: 'L’última part del detall: l’IVA i la suma de tot.',
                    cos: [
                        files(
                            ['IVA', '{iva}', { classe: 'cap' }],
                            ['{tipusIva} de {baseIva}', '{iva}'],
                            ['Total a pagar', '{total}', { classe: 'total' }]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'dibuix',
                    titol: 'Els teus m³, tram a tram',
                    que: 'Cada esglaó és un tram: l’amplada són els m³ que hi caben, i l’altura, el preu. L’àrea pintada és el que pagues per l’aigua.',
                    cos: [
                        { tipus: 'esglaons', trams, gastat, fins },
                        text('clau', 'Amplada: m³ · Altura: €/m³'),
                        files(['Àrea pintada: aigua consumida', '{aigua}', { classe: 'llegenda-real' }]),
                    ],
                },
                {
                    id: 'tarifes',
                    titol: 'Preus de l’aigua, cada dos mesos',
                    que: 'On s’acaba cada tram i què hi costa 1 m³. Són iguals per a tothom del municipi: els aprova l’administració.',
                    cal: 'no',
                    cos: [preusPerTrams('Aigua', 5)],
                },
                {
                    id: 'tarifesCanon',
                    titol: 'Preus del cànon, cada dos mesos',
                    que: 'El cànon té els seus trams, diferents dels de l’aigua. Els fixa la Generalitat.',
                    cal: 'no',
                    cos: [preusPerTrams('Canon', 4)],
                },
            ],
        ],
        [
            [
                {
                    id: 'desti',
                    titol: 'Destinació de l’import',
                    que: 'A on van els diners que pagues, en tant per cent. La companyia només se’n queda una part.',
                    cal: 'no',
                    cos: [
                        { tipus: 'tires', parts: ['pctCompanyia', 'pctTributs', 'pctIva'].map(model.valor) },
                        files(
                            ['Companyia', '{pctCompanyia}', { classe: 'tira-1' }],
                            ['Cànon i taxa de residus', '{pctTributs}', { classe: 'tira-2' }],
                            ['IVA', '{pctIva}', { classe: 'tira-3' }]
                        ),
                    ],
                },
                {
                    id: 'normativa',
                    titol: 'Tributs',
                    que: 'Qui cobra cada tribut i per a què serveix. La companyia només els recull.',
                    cal: 'no',
                    cos: [
                        text(
                            'petita',
                            'El cànon de l’aigua és un tribut de la Generalitat amb finalitat ecològica. La companyia el recapta i l’ingressa a l’Agència Catalana de l’Aigua. La taxa de residus és municipal i no porta IVA. Les llars en situació de vulnerabilitat poden demanar el cànon social.'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'qualitat',
                    titol: 'Qualitat de l’aigua',
                    que: 'Què porta l’aigua de l’aixeta i quin és el màxim permès. És informació per a la salut: no té res a veure amb el preu.',
                    cal: 'no',
                    cos: [
                        {
                            tipus: 'taula',
                            files: [
                                ['Mitjana', 'Límit'],
                                ['Clor lliure (mg/l)', '0,6', '1,0'],
                                ['Nitrats (mg/l)', '8', '50'],
                                ['Sodi (mg/l)', '61', '200'],
                                ['pH', '7,7', '6,5 a 9,5'],
                                ['Duresa (°f)', '27', '—'],
                            ],
                        },
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'drets',
                    titol: 'Reclamacions',
                    que: 'Què pots fer si creus que la factura està malament: primer, reclamar a la companyia; si no et respon bé, anar a l’oficina de consum.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Pots reclamar per telèfon, al web o a l’oficina. Si no et responen a temps, o la resposta no et convenç, pots anar a l’oficina de consum del teu municipi o a l’Agència Catalana del Consum.'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'fuites',
                    titol: 'Tens una fuita?',
                    que: 'Com pots saber si es perd aigua. Una cisterna que perd pot gastar centenars de litres cada dia.',
                    cos: [
                        text(
                            'petita',
                            'Tanca totes les aixetes i mira el comptador una estona. Si es mou, hi ha una fuita. Comença per les cisternes: posa-hi un paper sec a la part de darrere i mira si es mulla.'
                        ),
                    ],
                },
            ],
        ],
        [[peu('peu2')]],
    ];

    return {
        descripcio:
            'Fotografia d’una factura de l’aigua damunt d’una taula: dos fulls plens de nombres, taules, gràfics i lletra petita.',
        cares: [
            { nom: 'Full 1', marca: 'aigua', franges: full1 },
            { nom: 'Full 2', marca: 'aigua', franges: full2 },
        ],
    };
};
