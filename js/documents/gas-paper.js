/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/gas-paper.js
 * ROL: La factura del gas tal com arriba a casa, i què vol dir cada línia. Els blocs són
 *      els que Endesa i la CNMC descriuen per a les de debò: empresa, dades de la factura,
 *      resum i pagament, consum amb el factor de conversió, ofertes i, al segon full,
 *      contracte, detall i telèfons; els consells de seguretat i la inspecció surten dels
 *      avisos oficials, i els graus que es recomanen, de l'IDAE. El disseny, l'empresa, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/gas.js
 * ============================================================================
 */
'use strict';

Documents.gas.paper = model => {
    const { files, text, linia, adreca, avisos, capcalera, comparador, drets, peu } = Impres;
    const { barres, mitjana } = Documents.gas.prova.full.find(({ tipus }) => tipus === 'barres');
    const DIES = 61; // d'octubre i novembre
    const NUM_FACTURA = 'GV26-06-003391';
    const marca = { tipus: 'marca', logo: 'gas', nom: 'Gas Vilaexemple' };

    const full1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'És la comercialitzadora, que és l’empresa que et ven el gas. La pots canviar quan vulguis. En canvi, les canonades i el comptador són d’una altra empresa, la distribuïdora, i aquesta empresa no la pots triar.',
                    cos: [
                        marca,
                        text(
                            'petita',
                            'Gas Vilaexemple Comercialitzadora, SL · NIF B-00000000 · Av. de la Indústria, 7, 00000 Vilaexemple'
                        ),
                    ],
                },
                adreca('003391 / 0148 / C2 / 01', '0033910148020106'),
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'Aquí hi ha el més important de la factura: quant has de pagar, i quins mesos estàs pagant.',
                    cal: 'sempre',
                    cos: [
                        files(['Import de la factura', '{total}', { classe: 'gros' }]),
                        files(
                            ['Núm. de factura', NUM_FACTURA, COMUNES.numFactura],
                            ['Data d’emissió', '7 de desembre de 2026', COMUNES.emissio],
                            ['Període de facturació', 'de l’1/10/2026 al 30/11/2026', COMUNES.dosMesos],
                            ['Mesos facturats', '{mesos}'],
                            ['Data de càrrec', '16 de desembre de 2026', COMUNES.carrec]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'lectures',
                    titol: 'Lectures i consum',
                    que: 'El comptador mesura el gas en m³, però tu el pagues en kWh. Aquí pots veure com es passa d’una unitat a l’altra, amb el factor de conversió.',
                    cos: [
                        files(
                            ['Lectura anterior (30/09/2026)', '{lecturaAbans}'],
                            ['Lectura actual (30/11/2026)', '{lecturaAra}'],
                            ['Gas consumit', '{m3}'],
                            ['Factor de conversió', '{factor}'],
                            ['Energia consumida', '{kwh}', { classe: 'total', cal: 'sempre' }]
                        ),
                        files(
                            ['Tipus de lectura', 'Real', COMUNES.lecturaReal],
                            ['Núm. de comptador', '00000000 G4', COMUNES.numComptador]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'resum',
                    titol: 'Resum de la factura',
                    que: 'Si sumes aquests quatre imports, tens el total. Al segon full pots veure d’on surt cada import.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Gas natural', '{gas}'],
                            ['Serveis i comptador', '{serveis}'],
                            ['Impost sobre hidrocarburs', '{impost}', { cal: '' }],
                            ['IVA', '{iva}', { cal: '' }],
                            ['Import total de la factura', '{total}', { classe: 'total' }]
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
                    titol: 'Consum de l’últim any (kWh)',
                    que: 'Cada barra és una factura de dos mesos. La ratlla de punts és la mitjana de l’any.',
                    cos: [
                        { tipus: 'barres', barres, mitjana, eix: 600 },
                        files(
                            ['Aquesta factura', '{kwh}', { classe: 'llegenda-real' }],
                            ['Mitjana', '{mitjana}', { classe: 'llegenda-mitjana' }]
                        ),
                    ],
                },
                {
                    id: 'consell',
                    titol: 'Consells per gastar menys',
                    que: 'Moltes factures porten consells com aquests. No tenen res a veure amb el que has de pagar.',
                    cal: 'no',
                    cos: [
                        files(
                            [
                                'Temperatura recomanada a l’hivern',
                                'de 19 a 21 °C',
                                {
                                    que: 'És la temperatura que recomanen de dia, quan hi ha algú a casa. A la nit, als dormitoris n’hi ha prou amb uns 16 °C.',
                                },
                            ],
                            ['Un grau menys de calefacció', '{pctGrau} menys de gas']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'comparacio',
                    titol: 'Informació del consum',
                    que: 'Et serveix per saber si has gastat més gas del normal, o menys.',
                    cos: [
                        files(
                            ['Consum del període', '{kwh}'],
                            ['Mateix període de l’any passat', '{kwhPassat}', { cal: 'sempre' }],
                            ['Consum dels últims 12 mesos', '{kwhAny}', { cal: 'gestions' }],
                            ['Cost mitjà de cada kWh', '{costKwh}'],
                            [
                                'Cost mitjà de cada dia',
                                Format.text(model.valor('total') / DIES, { unitat: '€' }),
                                {
                                    que: 'És el total, dividit entre els dies que cobreix la factura. Et serveix per comparar dues factures que no cobreixen els mateixos dies.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'inspeccio',
                    titol: 'Inspecció periòdica de la instal·lació',
                    que: 'Aquesta inspecció és obligatòria cada cinc anys. La fa la distribuïdora, que t’avisa per escrit i te la cobra a la factura.',
                    cos: [
                        files(
                            [
                                'Última inspecció',
                                '14/05/2024',
                                {
                                    que: 'És l’últim dia que van venir a revisar la instal·lació de gas de casa teva.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Pròxima inspecció',
                                'any 2029',
                                {
                                    que: 'T’avisaran per escrit uns mesos abans. Per tant, si no has rebut cap avís, no has de deixar entrar ningú.',
                                },
                            ],
                            [
                                'Com es paga',
                                'a la factura',
                                {
                                    que: 'La inspecció no es paga mai a la porta, ni en efectiu. Si algú et demana diners a casa teva, és una estafa.',
                                    cal: 'sempre',
                                },
                            ]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'pagament',
                    titol: 'Dades de pagament',
                    que: 'Aquí diu de quin compte sortiran els diners, i quin dia.',
                    cal: 'no',
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària', COMUNES.domiciliacio],
                            ['Entitat', 'Banc Garbí', COMUNES.entitat],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000', COMUNES.iban],
                            ['Mandat SEPA', 'GV-000000000000-0', COMUNES.mandat]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'telefons',
                    titol: 'Atenció al client',
                    que: 'Hi ha un telèfon diferent per a cada cosa, i no tots els telèfons són de la mateixa empresa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Consultes i contractes',
                                '000 000 400',
                                {
                                    id: 'telConsultes',
                                    que: 'Truca a aquest telèfon si vols fer preguntes sobre el preu, canviar de tarifa o donar-te de baixa d’un servei.',
                                },
                            ],
                            ['Reclamacions', '000 000 401', COMUNES.reclamacions],
                            [
                                'Urgències de gas (24 h)',
                                '000 000 402',
                                {
                                    id: 'telUrgencies',
                                    que: 'Truca a aquest telèfon si fa olor de gas. Hi contesta la distribuïdora, a qualsevol hora.',
                                    cal: 'sempre',
                                },
                            ],
                            ['Web', 'gasvilaexemple.example', COMUNES.web]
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
                        { tipus: 'dibuix', nom: 'gas' },
                        text('crit', 'Caldera nova, vida nova!'),
                        text('', 'Canvia-la abans del 31 de gener i gasta fins a un 30 % menys de gas.*'),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'asterisc',
                    nom: 'L’asterisc de l’anunci',
                    que: 'És la part de l’anunci que gairebé ningú no llegeix. Aquí diu amb quina caldera comparen la caldera nova, i què has de pagar a part.',
                    cal: '',
                    cos: [
                        text(
                            'petita',
                            '* Comparat amb una caldera de més de 20 anys. La instal·lació no hi és inclosa. Oferta per a clients de Gas Vilaexemple.'
                        ),
                    ],
                },
            ],
            [peu('peu1', 'Full 1 de 2')],
        ],
    ];

    const full2 = [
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
                                'Preu Fix 12',
                                {
                                    que: 'És el nom que l’empresa ha posat a la teva tarifa. El 12 vol dir que el preu no canvia durant dotze mesos.',
                                },
                            ],
                            [
                                'Tipus de contracte',
                                'Mercat lliure',
                                {
                                    id: 'mercat',
                                    que: 'Vol dir que el preu del gas el decideix l’empresa. L’altra opció és la TUR, una tarifa regulada: el preu el fixa el Govern, i canvia cada tres mesos.',
                                    cal: 'sempre',
                                },
                            ],
                            [
                                'Referència del contracte',
                                '0000 0000 0000',
                                {
                                    que: 'És el número del teu contracte amb l’empresa que et ven el gas. Si canvies d’empresa, el nou contracte tindrà un altre número.',
                                },
                            ],
                            ['Final (renovació anual)', '30/06/2027', COMUNES.finalContracte],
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
                                    que: 'És l’adreça del pis on arriba el gas. De vegades, la factura s’envia a una altra adreça.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'CUPS',
                                'ES00 0000 0000 0000 0000 AA',
                                {
                                    id: 'cups',
                                    que: 'És el codi del punt on arriba el gas a casa teva. No és el mateix codi que el de la llum: el gas té un codi, i la llum en té un altre.',
                                },
                            ],
                            [
                                'Tipus de gas',
                                'Natural',
                                {
                                    que: 'És el gas que arriba a casa per una canonada. El gas de les bombones és diferent: es diu butà, i no es paga amb una factura com aquesta.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Pressió',
                                '22 mbar',
                                {
                                    que: 'És la força amb què arriba el gas. Aquesta és la pressió normal en un pis, i no fa canviar el que pagues.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Peatge d’accés',
                                'RL.2',
                                {
                                    que: 'És el grup que et toca, segons el gas que gastes en un any. El grup RL.2 és el dels pisos amb calefacció, que gasten entre 5.000 i 15.000 kWh.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Distribuïdora',
                                'Canonades de l’Exemple, SA',
                                {
                                    que: 'És l’empresa que s’encarrega de les canonades i del comptador. A cada zona només n’hi ha una, i no la pots triar.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'detallGas',
                    estil: 'detall',
                    titol: 'Detall de la factura',
                    nom: 'Gas natural',
                    que: 'Aquí pots veure d’on surt l’import del gas: una quota fixa, i els kWh que has gastat. A cada línia has de fer una multiplicació.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Gas natural', '{gas}', { classe: 'cap' }],
                            linia('Terme fix', ['mesos', 'preuFix'], 'fix'),
                            linia('Consum', ['kwh', 'preuGas:6'], 'consum')
                        ),
                    ],
                },
                {
                    id: 'detallServeis',
                    estil: 'detall',
                    nom: 'Serveis i comptador',
                    que: 'Aquí hi ha el lloguer del comptador, i també els serveis que has contractat a part. Mira bé aquests serveis, perquè te’n pots donar de baixa.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Serveis i comptador', '{serveis}', { classe: 'cap' }],
                            linia('Servei Caldera Plus', ['mesosServei', 'preuServei'], 'servei'),
                            linia('Lloguer del comptador', ['mesos', 'preuComptador'], 'comptador')
                        ),
                    ],
                },
                {
                    id: 'detallImpostos',
                    estil: 'detall',
                    nom: 'Impostos',
                    que: 'Aquí hi ha els dos impostos: un impost que pagues per cada kWh, i l’IVA, que és un tant per cent de tota la resta de la factura.',
                    cos: [
                        files(
                            ['Impostos', '{impostos}', { classe: 'cap' }],
                            linia('Hidrocarburs', ['kwh', 'preuImpost:6'], 'impost'),
                            ['IVA {tipusIva} de {baseIva}', '{iva}']
                        ),
                    ],
                },
                {
                    id: 'detallTotal',
                    estil: 'detall',
                    nom: 'El total',
                    que: 'És el mateix total que hi ha al primer full.',
                    cos: [files(['Import total de la factura', '{total}', { classe: 'total' }])],
                },
            ],
            [
                {
                    id: 'servei',
                    titol: 'El teu Servei Caldera Plus',
                    que: 'És un servei de manteniment, que no és obligatori. Aquí diu què inclou aquest servei, i com te’n pots donar de baixa.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Inclou',
                                '1 revisió cada any',
                                {
                                    que: 'La caldera s’ha de revisar cada dos anys. La revisió la pot fer qualsevol tècnic autoritzat, i no només el de l’empresa del gas.',
                                },
                            ],
                            [
                                'Quota',
                                '{preuServei}',
                                {
                                    nom: 'Quota del servei',
                                    que: 'És el que pagues cada mes, tant si et venen a revisar la caldera com si no. A aquest preu, encara hi has d’afegir l’IVA.',
                                },
                            ],
                            [
                                'Renovació',
                                'automàtica, cada any',
                                { que: 'Vol dir que, si no dius res, continuaràs pagant aquest servei un any més.' },
                            ],
                            [
                                'Baixa',
                                'per telèfon, sense cost',
                                {
                                    que: 'Si et vols donar de baixa, truca al telèfon de consultes, i demana que t’ho confirmin per escrit.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'desti',
                    titol: 'Destinació de l’import',
                    que: 'Aquí diu on van a parar els diners que pagues, en tant per cent.',
                    cal: 'no',
                    cos: [
                        { tipus: 'tires', parts: ['pctConsum', 'pctFixos', 'pctImpostos'].map(model.valor) },
                        files(
                            ['Gas consumit', '{pctConsum}', { classe: 'tira-1' }],
                            ['Quotes fixes', '{pctFixos}', { classe: 'tira-2' }],
                            ['Impostos', '{pctImpostos}', { classe: 'tira-3' }]
                        ),
                    ],
                },
                {
                    id: 'regulada',
                    titol: 'Preus de la tarifa regulada (TUR 2)',
                    que: 'És el que costaria el gas amb la tarifa que fixa el Govern. Si el preu del teu contracte és molt més alt, val la pena que comparis les dues tarifes.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Terme fix', '{fixRegulat}'],
                            ['Preu del gas', '{preuTur:6}'],
                            [
                                'Vigència',
                                'de l’1/10 al 31/12/2026',
                                {
                                    que: 'El Govern canvia aquests preus cada tres mesos. Per tant, poden pujar o poden baixar.',
                                },
                            ]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'seguretat',
                    titol: 'Si fa olor de gas',
                    que: 'Aquí diu què has de fer si hi ha una fuita de gas, i en quin ordre. És l’única part de la factura que val la pena saber de memòria.',
                    cal: 'sempre',
                    cos: [
                        '1. No encenguis cap llum, cap foc ni cap aparell.',
                        '2. Obre les portes i les finestres.',
                        '3. Tanca la clau del gas.',
                        '4. Surt i truca a urgències des de fora.',
                    ],
                },
            ],
            [
                comparador(
                    'Si gastes menys de 50.000 kWh l’any, pots tenir la tarifa regulada (TUR). Compara-la amb la teva al comparador de la CNMC:'
                ),
            ],
        ],
        [
            [
                drets(
                    'Impost sobre hidrocarburs: Llei 38/1992, d’impostos especials. IVA: Llei 37/1992. Els preus del terme fix i del consum són els del contracte.'
                ),
            ],
            [
                avisos(
                    'El preu del terme fix i el del consum es mantenen fins al 30/06/2027. Si canvien, t’ho direm un mes abans. Els impostos poden canviar en qualsevol moment, quan ho decideix l’administració.'
                ),
            ],
        ],
        [[peu('peu2')]],
    ];

    return {
        descripcio:
            'Fotografia d’una factura del gas damunt d’una taula: dos fulls plens de nombres, taules, codis i lletra petita.',
        cares: [
            { nom: 'el full 1', marca: 'gas', franges: full1 },
            { nom: 'el full 2', marca: 'gas', franges: full2 },
        ],
    };
};
