/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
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
    const NUM_FACTURA = 'AV26-06-012207';
    const marca = { tipus: 'marca', logo: 'aigua', nom: 'Aigües de Vilaexemple' };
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
                            ? 'És el preu dels m³ que ja no caben als altres trams.'
                            : i === 0
                              ? `És el preu dels primers m³, fins a ${model.text(`limit${tarifa}1`)} cada dos mesos.`
                              : `És el preu dels m³ que passen de ${model.text(`limit${tarifa}${i}`)}, i fins a ${model.text(`limit${tarifa}${n}`)}.`,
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
                    que: 'És l’empresa que porta l’aigua fins a casa teva. Aquesta empresa no la pots triar: cada municipi en té una, que pot ser pública o privada.',
                    cos: [
                        { tipus: 'ones' },
                        marca,
                        text(
                            'petita',
                            'Aigües de Vilaexemple, SA · NIF A-00000000 · Pl. Major, 1, 00000 Vilaexemple. Servei municipal d’aigua potable.'
                        ),
                    ],
                },
                adreca('012207 / 0026 / A1 / 01', '0122070026010106'),
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'Aquí hi ha el més important de la factura: quant has de pagar, i quins mesos estàs pagant.',
                    cal: 'sempre',
                    cos: [
                        files(['Import a pagar', '{total}', { classe: 'gros' }]),
                        files(
                            ['Núm. de factura', NUM_FACTURA, COMUNES.numFactura],
                            ['Data d’emissió', '4 de desembre de 2026', COMUNES.emissio],
                            ['Període', 'de l’1/10/2026 al 30/11/2026', COMUNES.dosMesos],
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
                    que: 'És el que marcava el comptador el primer dia i l’últim dia. Si restes les dues lectures, sabràs quants m³ d’aigua has gastat.',
                    cos: [
                        files(
                            ['Lectura anterior (30/09/2026)', '{lecturaAbans}'],
                            ['Lectura actual (30/11/2026)', '{lecturaAra}'],
                            ['Consum', '{consum}', { classe: 'total', cal: 'sempre' }]
                        ),
                        files(
                            ['Tipus de lectura', 'Real', COMUNES.lecturaReal],
                            ['Núm. de comptador', '00AA000000', COMUNES.numComptador],
                            [
                                'Diàmetre',
                                '15 mm',
                                {
                                    que: 'És la mida del comptador. Gairebé tots els pisos tenen un comptador petit, com aquest.',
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
                    que: 'Si sumes aquests quatre imports, tens el total. «Bimestral» vol dir que la factura és de dos mesos.',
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
                    que: 'Cada barra és una factura de dos mesos. Si una barra és molt alta, i no saps per què, potser hi ha una fuita d’aigua.',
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
                    que: 'Et serveix per saber si a casa teva gasteu molta aigua o poca, i per comparar-ho amb altres cases.',
                    cos: [
                        files(
                            ['Consum del període', '{consum}'],
                            ['Consum dels últims 12 mesos', '{m3Any}'],
                            ['Cost mitjà de cada m³', '{preuMitja}'],
                            [
                                'Consum de cada dia',
                                litres(litresDia),
                                {
                                    que: 'Són els litres d’aigua que gasteu cada dia, de mitjana, entre totes les persones que viviu a casa.',
                                },
                            ],
                            [
                                'Per persona i dia',
                                litres(litresDia / model.valor('persones')),
                                {
                                    que: 'Són els litres que gasta cada persona en un dia, de mitjana. Et serveix per comparar una casa on viu molta gent amb una casa on viu poca gent.',
                                },
                            ],
                            [
                                'Habitatges com el teu',
                                '19 m³',
                                {
                                    que: 'És l’aigua que gasten en dos mesos, de mitjana, les cases que s’assemblen a la teva.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'avis',
                    titol: 'Sou més de tres a casa?',
                    que: 'Aquest avís et pot fer estalviar diners. A partir de la quarta persona, els trams són més llargs, però només si ho demanes.',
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
                    que: 'Aquí diu de quin compte sortiran els diners, i quin dia.',
                    cal: 'no',
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària', COMUNES.domiciliacio],
                            ['Entitat', 'Banc Garbí', COMUNES.entitat],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000', COMUNES.iban],
                            ['Mandat SEPA', 'AV-000000000000-0', COMUNES.mandat]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'telefons',
                    titol: 'Atenció al client',
                    que: 'Hi ha un telèfon diferent per a cada cosa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Gestions i consultes',
                                '000 000 100',
                                {
                                    id: 'telGestions',
                                    que: 'Truca a aquest telèfon si vols canviar alguna dada del contracte. Per exemple, el nombre de persones que viviu a casa.',
                                },
                            ],
                            [
                                'Lectures del comptador',
                                '000 000 101',
                                {
                                    id: 'telLectures',
                                    que: 'De vegades el comptador és dins de casa, i no hi ha ningú quan el venen a llegir. Si et passa això, truca a aquest telèfon i digues què marca el comptador.',
                                },
                            ],
                            [
                                'Avaries (24 h)',
                                '000 000 102',
                                {
                                    id: 'telAvaries',
                                    que: 'Truca a aquest telèfon si no surt aigua de l’aixeta, o si veus una fuita al carrer. Contesten a qualsevol hora.',
                                },
                            ],
                            ['Web', 'aiguesdevilaexemple.example', COMUNES.web]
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
                    que: 'És un anunci de l’empresa. No té res a veure amb el que has de pagar.',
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
                    que: 'Aquí diu qui té el contracte, i com és la casa. D’aquestes dades depenen la quota de servei i els trams.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom', COMUNES.titular],
                            ['NIF', '***0000**', COMUNES.nif],
                            [
                                'Adreça',
                                'C. de la Mostra, 12, 3r 2a',
                                {
                                    que: 'És l’adreça del pis on arriba l’aigua. De vegades, la factura s’envia a una altra adreça.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Núm. de contracte',
                                '0000000-0',
                                {
                                    id: 'numContracte',
                                    que: 'És el número del teu contracte. Te’l demanaran per fer qualsevol gestió: canviar el titular, el compte del banc o el nombre de persones que viviu a casa.',
                                },
                            ],
                            [
                                'Ús',
                                'Domèstic',
                                {
                                    que: 'Vol dir que l’aigua és per a una casa. Els negocis tenen uns altres preus.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Tipus d’habitatge',
                                'C',
                                {
                                    que: 'És una lletra que depèn de les aixetes que hi ha a casa teva. La quota de servei depèn d’aquesta lletra.',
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
                    que: 'Aquí pots veure d’on surt l’import de l’aigua: una quota fixa, i els m³ que has gastat, separats per trams. A cada línia has de fer una multiplicació.',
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
                    que: 'Aquí pots veure d’on surt l’import del cànon, que és un impost de la Generalitat. Una part del cànon és fixa, i l’altra part va per trams.',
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
                    que: 'Aquesta part no té res a veure amb l’aigua: és el que pagues per la recollida de les escombraries.',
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
                    que: 'Aquí hi ha l’IVA, i la suma de tot el que has de pagar.',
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
                    que: 'Cada esglaó és un tram: l’amplada són els m³ que hi caben, i l’altura és el preu de cada m³. L’àrea pintada és el que pagues per l’aigua.',
                    cos: [
                        { tipus: 'esglaons', trams, gastat, fins },
                        text('clau', 'Amplada: m³ · Altura: €/m³'),
                        files(['Àrea pintada: aigua consumida', '{aigua}', { classe: 'llegenda-real' }]),
                    ],
                },
                {
                    id: 'tarifes',
                    titol: 'Preus de l’aigua, cada dos mesos',
                    que: 'Aquí diu on s’acaba cada tram, i quant costa 1 m³ en cada tram. Aquests preus els aprova l’administració, i són els mateixos per a tot el municipi.',
                    cal: 'no',
                    cos: [preusPerTrams('Aigua', 5)],
                },
                {
                    id: 'tarifesCanon',
                    titol: 'Preus del cànon, cada dos mesos',
                    que: 'El cànon també es paga per trams, però aquests trams són diferents dels trams de l’aigua. Aquests preus els fixa la Generalitat.',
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
                    que: 'Aquí diu on van a parar els diners que pagues, en tant per cent. La companyia només es queda una part d’aquests diners.',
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
                    que: 'Aquí diu qui es queda cada impost, i per a què serveix. La companyia només te’l cobra, i després l’ha de pagar a l’administració.',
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
                    que: 'Aquí diu quines substàncies porta l’aigua de l’aixeta, i quin és el màxim permès. És una informació sobre la salut, i no té res a veure amb el preu.',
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
                    que: 'Aquí diu què pots fer si creus que la factura està malament. En primer lloc, has de reclamar a la companyia. Si la resposta no et convenç, pots anar a l’oficina de consum.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Pots reclamar per telèfon, al web o a l’oficina. Si no et responen a temps, o la resposta no et convenç, pots anar a l’oficina de consum del teu municipi o a l’Agència Catalana del Consum. Si no pots pagar la factura, avisa’ns: abans de tallar l’aigua hem de demanar un informe als serveis socials (Llei 24/2015).'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'fuites',
                    titol: 'Tens una fuita?',
                    que: 'Aquí expliquen com pots saber si a casa teva es perd aigua. Una cisterna que perd aigua pot gastar centenars de litres cada dia.',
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
            { nom: 'el full 1', marca: 'aigua', franges: full1 },
            { nom: 'el full 2', marca: 'aigua', franges: full2 },
        ],
    };
};
