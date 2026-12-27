/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/llum-paper.js
 * ROL: La factura de la llum tal com arriba a casa, amb tot el que hi ha en una de
 *      debò, i què vol dir cada línia. Els blocs i l'ordre segueixen el model oficial
 *      del Ministeri i les factures de mostra d'Endesa, Repsol i Naturgy; el disseny,
 *      l'empresa, els codis i els textos són fets per a aquest web.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/llum.js
 * ============================================================================
 */
'use strict';

Documents.llum.paper = () => {
    const { files, text, linia, adreca, avisos, capcalera, comparador, drets, peu } = Impres;
    const { barres, mitjana } = Documents.llum.prova.full.find(({ tipus }) => tipus === 'barres');
    const marca = { tipus: 'marca', logo: 'llum', nom: 'Electra Vilaexemple' };
    const NUM_FACTURA = 'EV26-1130-004718';
    const potencia = clau => linia(clau, [`kw${clau}`, 'dies', `preuKw${clau}:6`], `potencia${clau}`);
    const energia = clau => linia(clau, [`kwh${clau}`, `preu${clau}:6`], `energia${clau}`);
    const lectura = (nom, abans, ara, id) => [
        nom,
        abans,
        ara,
        `{${id}}`,
        {
            nom: `Lectura del període ${nom.toLowerCase()}`,
            que: `Fa un mes, el comptador marcava ${abans}, i ara marca ${ara}. Si restes aquests dos nombres, sabràs quants kWh has gastat en aquest període.`,
        },
    ];

    const cara1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'És la comercialitzadora, que és l’empresa que et ven la llum. La pots canviar quan vulguis. En canvi, els cables i el comptador són d’una altra empresa, la distribuïdora, i aquesta empresa no la pots triar.',
                    cos: [
                        marca,
                        text(
                            'petita',
                            'Electra Vilaexemple Comercialitzadora, SL · NIF B-00000000 · C. de l’Estació, 1, 00000 Vilaexemple'
                        ),
                        text(
                            'vertical',
                            'Electra Vilaexemple Comercialitzadora, SL. Inscrita al Registre Mercantil de Vilaexemple, tom 0000, foli 000, full V-00000, inscripció 1a. NIF B-00000000. Domicili social: C. de l’Estació, 1, 00000 Vilaexemple.'
                        ),
                    ],
                },
                adreca('004718 / 0213 / C5 / 02', '0047180213050260'),
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'Aquí hi ha el més important de la factura: quant has de pagar, i quins dies estàs pagant.',
                    cal: 'sempre',
                    cos: [
                        files(['Import de la factura', '{total}', { classe: 'gros' }]),
                        files(
                            ['Núm. de factura', NUM_FACTURA, COMUNES.numFactura],
                            ['Data d’emissió', '3 de desembre de 2026', COMUNES.emissio],
                            [
                                'Període de facturació',
                                'de l’1/11/2026 al 30/11/2026',
                                {
                                    id: 'periode',
                                    que: 'És el primer dia i l’últim dia que cobreix la factura. En aquest cas, cobreix tot el novembre. La llum que gastis al desembre, la pagaràs a la factura següent.',
                                },
                            ],
                            ['Dies facturats', '{dies}'],
                            ['Data de càrrec', '11 de desembre de 2026', COMUNES.carrec]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'resum',
                    titol: 'Resum de la factura',
                    que: 'Si sumes aquests quatre imports, tens el total. Al segon full pots veure d’on surt cada import.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Potència contractada', '{potencia}'],
                            ['Energia consumida', '{energia}'],
                            ['Altres conceptes', '{altres}', { cal: '' }],
                            ['Impostos', '{impostos}'],
                            ['Import total de la factura', '{total}', { classe: 'total' }]
                        ),
                        text('petita', 'Trobaràs el detall de cada concepte al full 2.'),
                    ],
                },
            ],
            [
                {
                    id: 'pagament',
                    titol: 'Dades de pagament',
                    que: 'Aquí diu de quin compte sortiran els diners, i quin dia.',
                    cal: 'no',
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària', COMUNES.domiciliacio],
                            ['Entitat', 'Banc Mestral', COMUNES.entitat],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000', COMUNES.iban],
                            ['Mandat SEPA', 'EV-000000000000-0', COMUNES.mandat],
                            ['Data de càrrec', '11/12/2026', COMUNES.carrec]
                        ),
                        text('petita', 'El càrrec al compte serveix de rebut. Localitzador: 0000 1130 0047 18.'),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'grafic',
                    titol: 'Consum dels últims 12 mesos (kWh)',
                    que: 'Cada barra és la llum que has gastat en un mes. La ratlla de punts és la mitjana de l’any.',
                    cos: [
                        { tipus: 'barres', barres, mitjana, eix: 60 },
                        files(
                            ['Consum real', '{kwhTotal}', { classe: 'llegenda-real' }],
                            ['Mitjana', '{mitjana}', { classe: 'llegenda-mitjana' }]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'consum',
                    titol: 'Informació del consum',
                    que: 'Aquí pots veure si aquest mes has gastat molta llum o poca, i comparar-ho amb el que gasten els teus veïns.',
                    cos: [
                        files(
                            ['Consum del període', '{kwhTotal}'],
                            ['Consum dels últims 12 mesos', '{kwhAny}', { cal: 'gestions' }],
                            ['Cost mitjà de cada dia', '{costDia}'],
                            [
                                'Potència màxima, punta',
                                '2,87 kW',
                                {
                                    que: 'És la potència més alta que has fet servir al mateix temps, de dia. Si sempre és molt més baixa que la potència que tens contractada, potser pots contractar menys potència i estalviar diners.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Potència màxima, vall',
                                '2,31 kW',
                                {
                                    que: 'És la potència més alta que has fet servir al mateix temps, de nit o en cap de setmana.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Consum mitjà del teu codi postal',
                                '238 kWh',
                                { que: 'És la llum que gasta cada casa del teu codi postal, de mitjana.', cal: 'no' },
                            ]
                        ),
                        text(
                            'petita',
                            'Lectures reals, fetes a distància. Pots veure el consum de cada hora al web de la teva distribuïdora.'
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
                        text('crit', 'Passa’t a la factura digital!'),
                        text('', 'Dona’t d’alta abans del 31 de gener i entra al sorteig de 10 lots de bombetes LED.*'),
                        text(
                            'petita',
                            '* Bases del sorteig al web. Promoció vàlida fins al 31/01/2027 per a clients amb contracte en vigor.'
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'telefons',
                    titol: 'Atenció al client',
                    que: 'Hi ha un telèfon diferent per a cada cosa, i no tots els telèfons són de la mateixa empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Consultes i contractes (24 h)',
                                '000 000 000',
                                {
                                    id: 'telConsultes',
                                    que: 'Truca a aquest telèfon si vols fer preguntes sobre el preu, canviar de tarifa o donar-te de baixa.',
                                },
                            ],
                            ['Reclamacions', '000 000 001', COMUNES.reclamacions],
                            [
                                'Avaries i urgències',
                                '000 000 002',
                                {
                                    id: 'telAvaries',
                                    que: 'Truca a aquest telèfon si et quedes sense llum. Hi contesta la distribuïdora, que és l’empresa que porta els cables fins a casa teva.',
                                },
                            ],
                            ['Web', 'electravilaexemple.example', COMUNES.web]
                        ),
                    ],
                },
            ],
            [comparador('Compara la teva tarifa amb les altres ofertes del mercat al comparador de la CNMC:')],
        ],
        [[peu('peu1', 'Full 1 de 2')]],
    ];

    const cara2 = [
        [[capcalera(marca, NUM_FACTURA)]],
        [
            [
                {
                    id: 'contracte',
                    titol: 'Dades del contracte',
                    que: 'Aquí diu quina tarifa tens, i fins quin dia. Necessitaràs aquestes dades si vols canviar d’empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom', COMUNES.titular],
                            ['NIF', '***0000**', COMUNES.nif],
                            [
                                'Tarifa',
                                'Llar, 3 períodes',
                                {
                                    que: 'És el nom que l’empresa ha posat a la teva tarifa. «3 períodes» vol dir que el preu de la llum canvia segons l’hora: punta, pla i vall.',
                                },
                            ],
                            [
                                'Tipus de contracte',
                                'Mercat lliure',
                                {
                                    que: 'Vol dir que el preu de la llum el decideix l’empresa. L’altra opció és el PVPC, una tarifa que regula l’Estat i que només ofereixen unes quantes empreses.',
                                },
                            ],
                            [
                                'Referència del contracte',
                                '0000 0000 0000',
                                {
                                    que: 'És el número del teu contracte amb l’empresa que et ven la llum. Si canvies d’empresa, el nou contracte tindrà un altre número.',
                                },
                            ],
                            ['Final (renovació anual)', '14/03/2027', COMUNES.finalContracte],
                            ['Permanència', 'No', COMUNES.permanencia]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'subministrament',
                    titol: 'Dades del subministrament',
                    que: 'Són les dades de la connexió de casa teva. No canvien, encara que canviïs d’empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Adreça',
                                'C. de la Mostra, 12, 3r 2a',
                                {
                                    que: 'És l’adreça del pis on arriba la llum. De vegades, la factura s’envia a una altra adreça.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'CUPS',
                                'ES00 0000 0000 0000 0000 AA 0F',
                                {
                                    id: 'cups',
                                    que: 'És el codi del punt on arriba la llum a casa teva, com si fos la matrícula del pis. Te’l demanaran per fer gairebé totes les gestions.',
                                },
                            ],
                            [
                                'Potència punta · vall',
                                '{kwPunta} · {kwVall}',
                                {
                                    nom: 'Potència punta i potència vall',
                                    que: 'És la potència que tens contractada, de dia i de nit. Com més potència contractis, més aparells podràs engegar al mateix temps. Si et passes, se’n va la llum.',
                                },
                            ],
                            [
                                'Peatge · segment de càrrecs',
                                '2.0TD · 1',
                                {
                                    nom: 'Peatge i segment de càrrecs',
                                    que: 'És el tipus de connexió que tens. Gairebé totes les cases tenen el mateix tipus, que es diu 2.0TD.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Distribuïdora',
                                'Xarxes de l’Exemple, SA',
                                {
                                    que: 'És l’empresa que s’encarrega dels cables i del comptador. A cada zona només n’hi ha una, i no la pots triar.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Contracte d’accés',
                                '000000000000',
                                {
                                    que: 'És el número que fa servir la distribuïdora per identificar la teva connexió.',
                                    cal: 'no',
                                },
                            ],
                            ['Núm. de comptador', '00 000 000 000', COMUNES.numComptador]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'detallPotencia',
                    estil: 'detall',
                    titol: 'Detall de la factura',
                    nom: 'Potència contractada',
                    que: 'Aquí pots veure d’on surt l’import de la potència. A cada línia has de multiplicar tres nombres: els kW contractats, els dies i el preu de cada kW.',
                    cos: [
                        files(
                            ['Potència contractada', '{potencia}', { classe: 'cap' }],
                            potencia('Punta'),
                            potencia('Vall')
                        ),
                    ],
                },
                {
                    id: 'detallEnergia',
                    estil: 'detall',
                    nom: 'Energia consumida',
                    que: 'Aquí pots veure d’on surt l’import de l’energia. Cada línia és un període, i has de multiplicar els kWh que has gastat pel preu de cada kWh.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Energia consumida {kwhTotal}', '{energia}', { classe: 'cap' }],
                            energia('Punta'),
                            energia('Pla'),
                            energia('Vall')
                        ),
                    ],
                },
                {
                    id: 'detallAltres',
                    estil: 'detall',
                    nom: 'Altres conceptes',
                    que: 'Aquí hi ha dos imports petits, que pagues cada dia, encara que no gastis gens de llum.',
                    cos: [
                        files(
                            ['Altres conceptes', '{altres}', { classe: 'cap' }],
                            linia('Finançament del bo social', ['dies', 'preuBoSocial:6'], 'boSocial'),
                            linia('Lloguer del comptador', ['dies', 'preuComptador:6'], 'comptador')
                        ),
                    ],
                },
                {
                    id: 'detallImpostos',
                    estil: 'detall',
                    nom: 'Impostos',
                    que: 'Aquí hi ha els dos impostos que has de pagar. Cada impost és un tant per cent, que es calcula sobre els imports que hi ha més amunt.',
                    cos: [
                        files(
                            ['Impostos', '{impostos}', { classe: 'cap' }],
                            ['Impost elèctric {tipusImpost:6} de {baseImpost}', '{impost}'],
                            ['IVA {tipusIva} de {baseIva}', '{iva}']
                        ),
                    ],
                },
                {
                    id: 'detallTotal',
                    estil: 'detall',
                    nom: 'El total',
                    que: 'És el mateix total que hi ha al primer full. A sota diu quina part va a parar a la xarxa elèctrica. Aquesta part ja va dins dels preus. Per tant, no l’has de sumar.',
                    cos: [
                        files(['Import total de la factura', '{total}', { classe: 'total' }]),
                        text(
                            'petita',
                            'Aquests imports ja inclouen 10,19 € de peatges de transport i distribució, que fixa la CNMC, i 6,77 € de càrrecs, que fixa el Ministeri.'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'lectures',
                    titol: 'Lectures del comptador (kWh)',
                    que: 'És el que marcava el comptador el primer dia i l’últim dia. Si restes les dues lectures, sabràs quants kWh has gastat.',
                    cal: 'no',
                    cos: [
                        {
                            tipus: 'taula',
                            files: [
                                ['31/10/2026', '30/11/2026', 'Consum'],
                                lectura('Punta', '8.412', '8.482', 'kwhPunta'),
                                lectura('Pla', '7.905', '7.967', 'kwhPla'),
                                lectura('Vall', '13.377', '13.475', 'kwhVall'),
                            ],
                        },
                    ],
                },
                {
                    id: 'desti',
                    titol: 'Destinació de l’import',
                    que: 'Aquí diu on van a parar els diners que pagues, en tant per cent.',
                    cal: 'no',
                    cos: [
                        { tipus: 'tires', parts: [50.1, 16.4, 10.9, 21.3, 1.3] },
                        files(
                            [
                                'Energia',
                                '50,1 %',
                                {
                                    classe: 'tira-1',
                                    que: 'És el que costa la llum, i també el que hi guanya l’empresa que te la ven.',
                                },
                            ],
                            [
                                'Peatges de transport i distribució',
                                '{pctPeatges}',
                                {
                                    classe: 'tira-2',
                                    que: 'És el que pagues per fer servir els cables, des de les centrals elèctriques fins a casa teva. Aquest preu no el decideix l’empresa que et ven la llum.',
                                },
                            ],
                            [
                                'Càrrecs',
                                '{pctCarrecs}',
                                {
                                    classe: 'tira-3',
                                    que: 'Són altres costos del sistema elèctric: per exemple, les ajudes a les energies renovables. Els fixa el Ministeri.',
                                },
                            ],
                            ['Impostos', '{pctImpostos}', { classe: 'tira-4', nom: 'Impostos' }],
                            [
                                'Lloguer del comptador',
                                '1,3 %',
                                {
                                    classe: 'tira-5',
                                    que: 'És el que pagues a la distribuïdora pel lloguer del comptador.',
                                },
                            ]
                        ),
                    ],
                },
                avisos(
                    'Els preus de la potència i de l’energia es mantenen fins al 14/03/2027. Si canvien, t’ho direm un mes abans. Els peatges, els càrrecs i els impostos poden canviar en qualsevol moment, quan ho decideix l’administració.'
                ),
            ],
        ],
        [
            [
                {
                    id: 'regulats',
                    titol: 'Peatges i càrrecs per períodes',
                    que: 'És el que costa fer servir la xarxa elèctrica. Aquests preus els fixa l’administració, i ja van dins dels preus de la factura. Per tant, no els has de sumar.',
                    cal: 'no',
                    cos: [
                        {
                            tipus: 'taula',
                            files: [
                                ['Punta', 'Pla', 'Vall'],
                                ['Potència, €/kW i any', '27,812406', '—', '0,731950'],
                                ['Energia, €/kWh', '0,096318', '0,028744', '0,003310'],
                            ],
                        },
                    ],
                },
            ],
            [
                {
                    id: 'maximes',
                    titol: 'Potències màximes de l’últim any (kW)',
                    que: 'És la potència més alta que has fet servir al mateix temps, i el dia en què va passar. Si sempre és molt més baixa que la potència contractada, potser pots contractar menys potència.',
                    cal: 'gestions',
                    cos: [
                        {
                            tipus: 'taula',
                            files: [
                                ['Desembre a maig', 'Juny a novembre'],
                                ['Punta', '2,87 (14/01)', '2,46 (21/07)'],
                                ['Vall', '2,31 (06/01)', '2,18 (15/08)'],
                            ],
                        },
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'origen',
                    titol: 'Origen i impacte de l’electricitat',
                    que: 'Aquí diu com contamina l’electricitat que compra l’empresa. La lletra A és la millor nota, i la lletra G és la pitjor. La lletra D és la mitjana del país.',
                    cal: 'no',
                    cos: [
                        {
                            tipus: 'escales',
                            escales: [
                                { nom: 'Emissions de CO₂', lletra: 'C' },
                                { nom: 'Residus radioactius', lletra: 'D' },
                            ],
                        },
                        text(
                            'petita',
                            'Renovable 58,4 %. Cogeneració 9,1 %. Gas 14,7 %. Nuclear 16,9 %. Altres 0,9 %. Dades de l’any 2025.'
                        ),
                    ],
                },
            ],
            [
                drets(
                    'El bo social és un descompte per a consumidors vulnerables. Es demana a una comercialitzadora de referència i cal tenir la tarifa regulada (PVPC).',
                    'Impost elèctric: Llei 38/1992, d’impostos especials. IVA: Llei 37/1992. Els preus de la potència i de l’energia són els del contracte.'
                ),
            ],
        ],
        [[peu('peu2')]],
    ];

    return {
        descripcio:
            'Fotografia d’una factura de la llum damunt d’una taula: dos fulls plens de nombres, taules, codis i lletra petita.',
        cares: [
            { nom: 'el full 1', marca: 'llum', franges: cara1 },
            { nom: 'el full 2', marca: 'llum', franges: cara2 },
        ],
    };
};
