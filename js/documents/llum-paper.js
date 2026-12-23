/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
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
    const { files, text, linia, adreca, capcalera, peu } = Impres;
    const { barres, mitjana } = Documents.llum.prova.full.find(({ tipus }) => tipus === 'barres');
    const marca = { tipus: 'marca', logo: 'llum', nom: 'Llums i Ombres' };
    const NUM_FACTURA = 'LO26-1130-004718';
    const potencia = clau => linia(clau, [`kw${clau}`, 'dies', `preuKw${clau}:6`], `potencia${clau}`);
    const energia = clau => linia(clau, [`kwh${clau}`, `preu${clau}:6`], `energia${clau}`);
    const lectura = (nom, abans, ara, id) => [
        nom,
        abans,
        ara,
        `{${id}}`,
        {
            nom: `Lectura del període ${nom.toLowerCase()}`,
            que: `El comptador marcava ${abans} i ara marca ${ara}. La diferència és el que has gastat.`,
        },
    ];

    const cara1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'És la comercialitzadora, l’empresa que et ven la llum. La pots canviar. Els cables i el comptador són d’una altra empresa, la distribuïdora, i aquesta no es tria.',
                    cos: [
                        marca,
                        text(
                            'petita',
                            'Llums i Ombres Comercialitzadora, SL · NIF B-00000000 · C. de la Penombra, 1, 00000 Vilaexemple'
                        ),
                        text(
                            'vertical',
                            'Llums i Ombres Comercialitzadora, SL. Inscrita al Registre Mercantil de Vilaexemple, tom 0000, foli 000, full V-00000, inscripció 1a. NIF B-00000000. Domicili social: C. de la Penombra, 1, 00000 Vilaexemple.'
                        ),
                    ],
                },
                adreca('004718 / 0213 / C5 / 02', '0047180213050260'),
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'El més important de tot: quant has de pagar i de quins dies.',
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
                                    que: 'Del primer a l’últim dia que cobreix la factura: tot el novembre. La llum que gastes al desembre anirà a la següent.',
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
                    que: 'Els quatre imports que, sumats, fan el total. Al segon full es veu d’on surt cada un.',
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
                    que: 'De quin compte surten els diners i quin dia.',
                    cal: 'no',
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària', COMUNES.domiciliacio],
                            ['Entitat', 'Banc de Boira', COMUNES.entitat],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000', COMUNES.iban],
                            ['Mandat SEPA', 'LO-000000000000-0', COMUNES.mandat],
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
                    que: 'Hi ha una barra per a cada mes. La ratlla de punts és la mitjana de l’any.',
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
                    que: 'Serveix per comparar el que gastes amb altres mesos i amb els veïns.',
                    cos: [
                        files(
                            ['Consum del període', '{kwhTotal}'],
                            ['Consum dels últims 12 mesos', '{kwhAny}', { cal: 'gestions' }],
                            ['Cost mitjà de cada dia', '{costDia}'],
                            [
                                'Potència màxima, punta',
                                '2,87 kW',
                                {
                                    que: 'El màxim que has arribat a fer servir alhora, de dia. Si sempre queda molt per sota de la potència contractada, potser en pots contractar menys i estalviar.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Potència màxima, vall',
                                '2,31 kW',
                                {
                                    que: 'El màxim que has arribat a fer servir alhora, de nit o en cap de setmana.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Consum mitjà del teu codi postal',
                                '238 kWh',
                                { que: 'El que gasta de mitjana cada casa del teu codi postal.', cal: 'no' },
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
                    que: 'És un anunci: no forma part del que has de pagar.',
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
                    que: 'Hi ha un telèfon per a cada cosa, i no tots són de la mateixa empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Consultes i contractes (24 h)',
                                '000 000 000',
                                {
                                    id: 'telConsultes',
                                    que: 'Per preguntar pel preu, canviar de tarifa o donar-te de baixa.',
                                },
                            ],
                            [
                                'Reclamacions',
                                '000 000 001',
                                {
                                    id: 'telReclamacions',
                                    que: 'Si creus que la factura està malament. Demana un número de reclamació: és la prova que has reclamat.',
                                },
                            ],
                            [
                                'Avaries i urgències',
                                '000 000 002',
                                {
                                    id: 'telAvaries',
                                    que: 'Si et quedes sense llum. Hi contesta la distribuïdora, que és qui porta els cables fins a casa.',
                                },
                            ],
                            ['Web', 'llumsiombres.example', COMUNES.web]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'comparador',
                    titol: 'Informació per al consumidor',
                    que: 'A les factures de debò, aquest codi porta al comparador oficial de la CNMC, que et diu si una altra tarifa et sortiria més barata. El d’aquí és de mostra i no porta enlloc.',
                    cos: [
                        { tipus: 'qr' },
                        'Compara la teva tarifa amb les altres ofertes del mercat al comparador de la CNMC:',
                        'comparador.cnmc.gob.es',
                    ],
                },
            ],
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
                    que: 'Quina tarifa tens i fins quan. Ho necessitaràs si vols canviar d’empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom', COMUNES.titular],
                            ['NIF', '***0000**', COMUNES.nif],
                            [
                                'Tarifa',
                                'Clarobscur, 3 períodes',
                                {
                                    que: 'El nom que l’empresa ha posat a la teva tarifa. «3 períodes» vol dir que el preu canvia segons l’hora: punta, pla i vall.',
                                },
                            ],
                            [
                                'Tipus de contracte',
                                'Mercat lliure',
                                {
                                    que: 'El preu el posa l’empresa. L’altra opció és la tarifa regulada, el PVPC, que només ofereixen unes quantes empreses.',
                                },
                            ],
                            [
                                'Referència del contracte',
                                '0000 0000 0000',
                                {
                                    que: 'El número del teu contracte amb l’empresa que et ven la llum. Si en canvies, en tindràs un altre.',
                                },
                            ],
                            [
                                'Final (renovació anual)',
                                '14/03/2027',
                                {
                                    que: 'El dia que s’acaba el contracte. Si no dius res, es renova un any més, potser amb uns altres preus.',
                                },
                            ],
                            [
                                'Permanència',
                                'No',
                                {
                                    id: 'permanencia',
                                    que: 'Vol dir que pots canviar d’empresa quan vulguis. Si hi digués que sí, et podrien cobrar una penalització per marxar abans d’hora.',
                                },
                            ]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'subministrament',
                    titol: 'Dades del subministrament',
                    que: 'Les dades de la connexió de casa teva. No canvien encara que canviïs d’empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Adreça',
                                'C. de la Mostra, 12, 3r 2a',
                                { que: 'On arriba la llum. No sempre és on arriba la carta.', cal: 'no' },
                            ],
                            [
                                'CUPS',
                                'ES00 0000 0000 0000 0000 AA 0F',
                                {
                                    id: 'cups',
                                    que: 'El codi del punt on arriba la llum a casa teva. És com la matrícula del pis: te’l demanaran per a gairebé totes les gestions.',
                                },
                            ],
                            [
                                'Potència punta · vall',
                                '{kwPunta} · {kwVall}',
                                {
                                    nom: 'Potència punta i potència vall',
                                    que: 'La potència que tens contractada, de dia i de nit. Marca quants aparells poden funcionar alhora: si et passes, se’n va la llum.',
                                },
                            ],
                            [
                                'Peatge · segment de càrrecs',
                                '2.0TD · 1',
                                {
                                    nom: 'Peatge i segment de càrrecs',
                                    que: 'El tipus de connexió. Gairebé totes les cases tenen la 2.0TD.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Distribuïdora',
                                'Xarxes de l’Exemple, SA',
                                {
                                    que: 'L’empresa dels cables i del comptador. N’hi ha una a cada zona, i no es pot triar.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Contracte d’accés',
                                '000000000000',
                                { que: 'El número amb què la distribuïdora identifica la teva connexió.', cal: 'no' },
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
                    que: 'La primera part del detall. Cada línia és una multiplicació: kW × dies × preu.',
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
                    que: 'La segona part del detall: els kWh que has gastat, separats per hores. Cada línia és una multiplicació: kWh × preu.',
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
                    que: 'La tercera part del detall: dos imports petits, que es paguen per dia.',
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
                    que: 'L’última part del detall: dos impostos, que són un tant per cent de la resta.',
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
                    que: 'El mateix total que al primer full. A sota, la part que va a parar a la xarxa elèctrica: ja és dins dels preus, i no s’ha de sumar.',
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
                    que: 'El que marcava el comptador el primer dia i l’últim. Si restes, surten els kWh que has gastat.',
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
                    que: 'A on van els diners que pagues, en tant per cent.',
                    cal: 'no',
                    cos: [
                        { tipus: 'tires', parts: [50.1, 16.4, 10.9, 21.3, 1.3] },
                        files(
                            [
                                'Energia',
                                '50,1 %',
                                {
                                    classe: 'tira-1',
                                    que: 'El que costa la llum i el que hi guanya l’empresa que te la ven.',
                                },
                            ],
                            [
                                'Peatges de transport i distribució',
                                '16,4 %',
                                {
                                    classe: 'tira-2',
                                    que: 'El que es paga per fer servir els cables, des de les centrals fins a casa. No ho decideix l’empresa que et ven la llum.',
                                },
                            ],
                            [
                                'Càrrecs',
                                '10,9 %',
                                {
                                    classe: 'tira-3',
                                    que: 'Altres costos del sistema elèctric, com ara les ajudes a les energies renovables. Els fixa el Ministeri.',
                                },
                            ],
                            ['Impostos', '{pctImpostos}', { classe: 'tira-4', nom: 'Impostos' }],
                            [
                                'Lloguer del comptador',
                                '1,3 %',
                                { classe: 'tira-5', que: 'El que es paga a la distribuïdora pel comptador.' },
                            ]
                        ),
                    ],
                },
                {
                    id: 'avisos',
                    titol: 'Informació del teu producte',
                    que: 'Fins quan et mantenen els preus. Si t’avisen que els canvien, és un bon moment per comparar ofertes.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Els preus de la potència i de l’energia es mantenen fins al 14/03/2027. Si canvien, t’ho direm un mes abans. Els peatges, els càrrecs i els impostos poden canviar en qualsevol moment, quan ho decideix l’administració.'
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'regulats',
                    titol: 'Peatges i càrrecs per períodes',
                    que: 'El que costa fer servir la xarxa elèctrica. Ho fixa l’administració, i ja és dins dels preus del detall: no s’ha de sumar.',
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
                    que: 'El màxim que has arribat a fer servir alhora, i quin dia. Si sempre queda molt per sota de la potència contractada, potser en pots contractar menys.',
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
                    que: 'Com contamina l’electricitat que compra l’empresa. La A és la millor nota i la G, la pitjor; la D és la mitjana del país.',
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
                {
                    id: 'drets',
                    titol: 'Drets i reclamacions',
                    que: 'Què pots fer si creus que la factura està malament: primer, reclamar a l’empresa; si no et respon bé, anar a l’oficina de consum.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Si no estàs d’acord amb la factura, reclama primer a la comercialitzadora. Si no et respon a temps, o la resposta no et convenç, pots anar a l’oficina de consum del teu municipi o a l’Agència Catalana del Consum.'
                        ),
                        text(
                            'petita',
                            'El bo social és un descompte per a consumidors vulnerables. Es demana a una comercialitzadora de referència i cal tenir la tarifa regulada (PVPC).'
                        ),
                        text(
                            'petita',
                            'Impost elèctric: Llei 38/1992, d’impostos especials. IVA: Llei 37/1992. Els preus de la potència i de l’energia són els del contracte.'
                        ),
                    ],
                },
            ],
        ],
        [[peu('peu2')]],
    ];

    return {
        descripcio:
            'Fotografia d’una factura de la llum damunt d’una taula: dos fulls plens de nombres, taules, codis i lletra petita.',
        cares: [
            { nom: 'Full 1', marca: 'llum', franges: cara1 },
            { nom: 'Full 2', marca: 'llum', franges: cara2 },
        ],
    };
};
