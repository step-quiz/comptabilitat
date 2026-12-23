/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/aigua-paper.js
 * ROL: La factura de l'aigua tal com arriba a casa. Els blocs són els que la
 *      Diputació de Barcelona descriu per a les de debò: dades de l'empresa, del
 *      contracte i de la factura, lectures, resum, gràfic, pagament i, al segon
 *      full, el detall. El disseny, l'empresa, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/aigua.js
 * ============================================================================
 */
'use strict';

Documents.aigua.paper = model => {
    const { files, text, linia, adreca, peu } = Impres;
    const DIES = 61; // d'octubre i novembre
    const marca = { tipus: 'marca', logo: 'aigua', nom: 'Aigües Tranquil·les' };
    const delFullNet = quin => Documents.aigua.full.find(({ tipus }) => tipus === quin);
    const { trams, gastat, fins } = delFullNet('esglaons');
    const { barres, mitjana } = delFullNet('barres');

    const litresDia = (1000 * model.valor('consum')) / DIES;
    const litres = (x, decimals) => Format.text(x, { unitat: 'litres', decimals });

    // Els trams del detall: només els que tenen algun m³, com a les factures de debò
    const consumPerTrams = tarifa =>
        ['1', '2', '3', '4', '5']
            .filter(i => model.valor(`m3${tarifa}${i}`))
            .map(i => linia(`Tram ${i}`, [`m3${tarifa}${i}`, `preu${tarifa}${i}:4`], `import${tarifa}${i}`));
    const preusPerTrams = (tarifa, quants) => ({
        tipus: 'taula',
        files: [
            ['Fins a', 'Preu'],
            ...Array.from({ length: quants }, (_, i) => [
                `Tram ${i + 1}`,
                i < quants - 1 ? `{limit${tarifa}${i + 1}}` : 'sense límit',
                `{preu${tarifa}${i + 1}:4}`,
            ]),
        ],
    });

    const full1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'L’empresa que porta l’aigua fins a casa. A diferència de la de la llum, no la pots triar: a cada municipi n’hi ha una, pública o privada.',
                    soroll: true,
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
                    que: 'Quant has de pagar i de quins mesos. L’aigua se sol pagar cada dos mesos: compte si la compares amb la llum.',
                    cos: [
                        files(['Import a pagar', '{total}', 'gros']),
                        files(
                            ['Núm. de factura', '{numFactura}'],
                            ['Data d’emissió', '4 de desembre de 2026'],
                            ['Període', 'de l’1/10/2026 al 30/11/2026'],
                            ['Mesos facturats', '{mesos}'],
                            ['Data de càrrec', '14 de desembre de 2026']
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
                    que: 'El que marcava el comptador al principi i al final. Si hi diu «estimada», no l’han llegit: han calculat el consum a partir d’altres factures, i ja es corregirà.',
                    cos: [
                        files(
                            ['Lectura anterior (30/09/2026)', '{lecturaAbans}'],
                            ['Lectura actual (30/11/2026)', '{lecturaAra}'],
                            ['Consum', '{consum}', 'total']
                        ),
                        files(
                            ['Tipus de lectura', 'Real'],
                            ['Núm. de comptador', '{numComptador}'],
                            ['Diàmetre', '15 mm']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'resum',
                    titol: 'Resum de la factura bimestral',
                    que: 'Les parts del preu, cada una amb el seu total. Al detall, al segon full, es veu d’on surt cada import.',
                    cos: [
                        files(
                            ['Subministrament d’aigua', '{companyia}'],
                            ['Cànon de l’aigua', '{canonTotal}'],
                            ['Taxa de residus', '{residus}'],
                            ['IVA', '{iva}'],
                            ['Total a pagar', '{total}', 'total']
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
                    que: 'Hi ha una barra per a cada factura, de dos mesos. La línia és la mitjana. Si una barra puja molt i no saps per què, busca si hi ha una fuita.',
                    cos: [
                        { tipus: 'barres', barres, mitjana, eix: 5 },
                        files(
                            ['Aquesta factura', '{consum}', 'llegenda-real'],
                            ['Mitjana', '{mitjana}', 'llegenda-mitjana']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'comparacio',
                    titol: 'Informació del consum',
                    que: 'Serveix per comparar-te amb tu mateix i amb els altres. Els litres per persona i dia permeten comparar cases amb més gent i amb menys.',
                    cos: [
                        files(
                            ['Consum del període', '{consum}'],
                            ['Consum dels últims 12 mesos', '{m3Any}'],
                            ['Cost mitjà de cada m³', '{preuMitja}'],
                            ['Consum de cada dia', litres(litresDia)],
                            ['Per persona i dia', litres(litresDia / model.valor('persones'))],
                            ['Habitatges com el teu', '19 m³']
                        ),
                    ],
                },
                {
                    id: 'avis',
                    titol: 'Sou més de tres a casa?',
                    que: 'Aquest avís sí que et pot estalviar diners. A partir de la quarta persona els trams s’allarguen, però només si ho demaneu.',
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
                    que: 'De quin compte es cobrarà i quin dia. Comprova que el compte sigui el teu i que aquell dia hi hagi prou diners.',
                    soroll: true,
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària'],
                            ['Entitat', 'Banc del Parc'],
                            ['IBAN', '{iban}'],
                            ['Data de càrrec', '14/12/2026']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'telefons',
                    titol: 'Atenció al client',
                    que: 'Per canviar dades del contracte, truca a gestions. Si no surt aigua o veus una fuita al carrer, truca a avaries.',
                    soroll: true,
                    cos: [
                        files(
                            ['Gestions i consultes', '{telGestions}'],
                            ['Lectures del comptador', '{telLectures}'],
                            ['Avaries (24 h)', '{telAvaries}'],
                            ['Web', 'aiguestranquilles.example']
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
                    que: 'És un anunci. No forma part del que has de pagar.',
                    soroll: true,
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
        [
            [
                {
                    id: 'cap2',
                    nom: 'La capçalera del segon full',
                    que: 'Cada full repeteix l’empresa i el número de factura, per si es barregen amb els d’una altra.',
                    soroll: true,
                    cos: [marca, text('petita', 'Factura {numFactura} · Full 2 de 2')],
                },
            ],
        ],
        [
            [
                {
                    id: 'contracte',
                    titol: 'Dades del contracte',
                    que: 'Mira quantes persones hi consten: d’això depèn on s’acaba cada tram. El tipus d’habitatge fixa la quota de servei.',
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom'],
                            ['NIF', '***0000**'],
                            ['Adreça', 'C. de la Mostra, 12, 3r 2a'],
                            ['Núm. de contracte', '{numContracte}'],
                            ['Ús', 'Domèstic'],
                            ['Tipus d’habitatge', 'C'],
                            ['Persones a casa', '{persones}']
                        ),
                    ],
                },
                {
                    id: 'detall',
                    titol: 'Detall de la factura',
                    que: 'Aquí es veu d’on surt cada import. Cada línia és una multiplicació, i a cada tram li toca un preu.',
                    cos: [
                        files(
                            ['Subministrament d’aigua', '{companyia}', 'cap'],
                            linia('Quota de servei', ['mesos', 'preuQuota'], 'quota'),
                            ...consumPerTrams('Aigua'),
                            ['Cànon de l’aigua', '{canonTotal}', 'cap'],
                            linia('Part fixa', ['mesos', 'preuCanonFix'], 'canonFix'),
                            ...consumPerTrams('Canon'),
                            ['Taxa de residus', '{residus}', 'cap'],
                            linia('Recollida', ['mesos', 'preuResidus'], 'residus'),
                            ['IVA', '{iva}', 'cap'],
                            ['{tipusIva} de {baseIva}', '{iva}'],
                            ['Total a pagar', '{total}', 'total']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'dibuix',
                    titol: 'Els teus m³, tram a tram',
                    que: 'Cada esglaó és un tram. L’amplada són els m³ que hi caben i l’altura, el preu de cada un. L’àrea pintada és el que pagues per l’aigua.',
                    cos: [
                        { tipus: 'esglaons', trams, gastat, fins },
                        text('clau', 'Amplada: m³ · Altura: €/m³'),
                        files(['Àrea pintada: aigua consumida', '{aigua}', 'llegenda-real']),
                    ],
                },
                {
                    id: 'tarifes',
                    titol: 'Preus de l’aigua, cada dos mesos',
                    que: 'On s’acaba cada tram i què hi costa 1 m³. Els preus els aprova l’administració, i són els mateixos per a tothom del municipi.',
                    cos: [preusPerTrams('Aigua', 5)],
                },
                {
                    id: 'tarifesCanon',
                    titol: 'Preus del cànon, cada dos mesos',
                    que: 'El cànon té els seus propis trams, diferents dels de l’aigua. Els fixa la Generalitat.',
                    cos: [preusPerTrams('Canon', 4)],
                },
            ],
        ],
        [
            [
                {
                    id: 'desti',
                    titol: 'Destinació de l’import',
                    que: 'A on van els diners. Només una part se la queda la companyia: la resta va a la Generalitat, al municipi i a l’Estat.',
                    soroll: true,
                    cos: [
                        { tipus: 'tires', parts: ['pctCompanyia', 'pctTributs', 'pctIva'].map(model.valor) },
                        files(
                            ['Companyia', '{pctCompanyia}', 'tira-1'],
                            ['Cànon i taxa de residus', '{pctTributs}', 'tira-2'],
                            ['IVA', '{pctIva}', 'tira-3']
                        ),
                    ],
                },
                {
                    id: 'normativa',
                    titol: 'Tributs',
                    que: 'Qui cobra cada tribut i per a què serveix. La companyia només els recapta.',
                    soroll: true,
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
                    soroll: true,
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
                    que: 'Què pots fer si no hi estàs d’acord: primer reclama a la companyia i, si no et respon bé, a consum.',
                    soroll: true,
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
                    que: 'Un consell que val diners: una cisterna que perd pot gastar centenars de litres cada dia.',
                    soroll: true,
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
