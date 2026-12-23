/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/llum-paper.js
 * ROL: La factura de la llum tal com arriba a casa, amb tot el que hi ha en una de
 *      debò. Els blocs i l'ordre segueixen el model oficial del Ministeri i les
 *      factures de mostra d'Endesa, Repsol i Naturgy; el disseny, l'empresa, els
 *      codis i els textos són fets per a aquest web.
 *        cares → franges → columnes → zones: { id, titol, nom?, que, soroll?, cos }
 *        `que`: què diu la fitxa de la zona quan es toca
 *        `soroll`: no cal per entendre el preu
 *        `cos`: textos i blocs (js/ui/paper.js). {id} és un nombre del document;
 *               {id:6}, el mateix amb sis decimals.
 * DEPENDÈNCIES: js/documents/llum.js
 * ============================================================================
 */
'use strict';

Documents.llum.paper = (() => {
    const FACTURA = 'LO26-1130-004718';
    const { barres, mitjana } = Documents.llum.full.find(({ tipus }) => tipus === 'barres');
    const files = (...llista) => ({ tipus: 'files', files: llista });
    const text = (classe, contingut) => ({ tipus: 'text', classe, text: contingut });
    const marca = { tipus: 'marca', logo: 'llum', nom: 'Llums i Ombres' };
    const mostra = text(
        'mostra',
        'Factura de mostra, feta per aprendre. L’empresa, els preus, els codis i les persones són inventats.'
    );

    // Les línies del detall: tot el que es multiplica i, al final, l'import
    const potencia = (nom, clau) => [`${nom} {kw${clau}} × {dies} × {preuKw${clau}:6}`, `{potencia${clau}}`];
    const energia = clau => [`${clau} {kwh${clau}} × {preu${clau}:6}`, `{energia${clau}}`];
    const perDia = (nom, preu, id) => [`${nom} {dies} × {${preu}:6}`, `{${id}}`];

    const cara1 = [
        [
            [
                {
                    id: 'empresa',
                    nom: 'Qui t’envia la factura',
                    que: 'És la comercialitzadora: l’empresa que et ven la llum. La pots canviar. Qui porta la llum fins a casa és la distribuïdora, i aquesta no es tria.',
                    soroll: true,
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
                {
                    id: 'adreca',
                    nom: 'A qui va la factura',
                    que: 'El nom i l’adreça de qui va signar el contracte. Els números i les ratlles de dalt són per a la impremta i per a Correus.',
                    soroll: true,
                    cos: [
                        text('petita', '004718 / 0213 / C5 / 02'),
                        { tipus: 'codi', xifres: '0047180213050260' },
                        text('postal', 'NOM COGNOM COGNOM'),
                        text('postal', 'C. DE LA MOSTRA, 12, 3R 2A'),
                        text('postal', '00000 VILAEXEMPLE'),
                    ],
                },
            ],
            [
                {
                    id: 'dades',
                    titol: 'Dades de la factura',
                    que: 'El més important: quant has de pagar i de quins dies. El número de factura te’l demanaran si reclames.',
                    cos: [
                        files(['Import de la factura', '{total}', 'gros']),
                        files(
                            ['Núm. de factura', FACTURA],
                            ['Data d’emissió', '3 de desembre de 2026'],
                            ['Període de facturació', 'de l’1/11/2026 al 30/11/2026'],
                            ['Dies facturats', '{dies}'],
                            ['Data de càrrec', '11 de desembre de 2026']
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
                    que: 'Les parts del preu, cada una amb el seu total. Al detall, al segon full, es veu d’on surt cada import.',
                    cos: [
                        files(
                            ['Potència contractada', '{potencia}'],
                            ['Energia consumida', '{energia}'],
                            ['Altres conceptes', '{altres}'],
                            ['Impostos', '{impostos}'],
                            ['Import total de la factura', '{total}', 'total']
                        ),
                        text('petita', 'Trobaràs el detall de cada concepte al full 2.'),
                    ],
                },
            ],
            [
                {
                    id: 'pagament',
                    titol: 'Dades de pagament',
                    que: 'De quin compte es cobrarà i quin dia. Comprova que el compte sigui el teu i que aquell dia hi hagi prou diners.',
                    soroll: true,
                    cos: [
                        files(
                            ['Forma de pagament', 'Domiciliació bancària'],
                            ['Entitat', 'Banc de Boira'],
                            ['IBAN', 'ES00 0000 0000 00** **** 0000'],
                            ['Mandat SEPA', 'LO-000000000000-0'],
                            ['Data de càrrec', '11/12/2026']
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
                    que: 'Hi ha una barra per a cada mes: com més alta, més energia es va gastar. La línia és la mitjana.',
                    cos: [
                        { tipus: 'barres', barres, mitjana, eix: 60 },
                        files(
                            ['Consum real', '{kwhTotal}', 'llegenda-real'],
                            ['Mitjana', '{mitjana}', 'llegenda-mitjana']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'consum',
                    titol: 'Informació del consum',
                    que: 'Serveix per comparar-te amb els altres mesos i amb els veïns. Si la potència màxima és molt més baixa que la contractada, potser en pots contractar menys.',
                    cos: [
                        files(
                            ['Consum del període', '{kwhTotal}'],
                            ['Consum dels últims 12 mesos', '{kwhAny}'],
                            ['Cost mitjà de cada dia', '{costDia}'],
                            ['Potència màxima, punta', '2,87 kW'],
                            ['Potència màxima, vall', '2,31 kW'],
                            ['Consum mitjà del teu codi postal', '238 kWh']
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
                    que: 'És un anunci. No forma part del que has de pagar.',
                    soroll: true,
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
                    que: 'Per a dubtes i reclamacions, truca a la comercialitzadora. Si et quedes sense llum, truca al telèfon d’avaries, que és de la distribuïdora.',
                    soroll: true,
                    cos: [
                        files(
                            ['Consultes i contractes (24 h)', '000 000 000'],
                            ['Reclamacions', '000 000 001'],
                            ['Avaries i urgències', '000 000 002'],
                            ['Web', 'llumsiombres.example']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'comparador',
                    titol: 'Informació per al consumidor',
                    que: 'A les factures de debò, aquest codi porta al comparador oficial, el de la CNMC: hi pots veure si una altra tarifa et sortiria més barata. El d’aquí és de mostra i no porta enlloc.',
                    soroll: true,
                    cos: [
                        { tipus: 'qr' },
                        'Compara la teva tarifa amb les altres ofertes del mercat al comparador de la CNMC:',
                        'comparador.cnmc.gob.es',
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'peu1',
                    nom: 'Lletra petita',
                    que: 'Aquí hi ha l’avís que la factura és de mostra.',
                    soroll: true,
                    cos: [mostra, text('petita', `Factura ${FACTURA} · Full 1 de 2`)],
                },
            ],
        ],
    ];

    const cara2 = [
        [
            [
                {
                    id: 'cap2',
                    nom: 'La capçalera del segon full',
                    que: 'Cada full repeteix l’empresa i el número de factura, per si es barregen amb els d’una altra.',
                    soroll: true,
                    cos: [marca, text('petita', `Factura ${FACTURA} · Contracte 0000 0000 0000 · Full 2 de 2`)],
                },
            ],
        ],
        [
            [
                {
                    id: 'contracte',
                    titol: 'Dades del contracte',
                    que: 'Quina tarifa tens i quan es renova. Mira si hi ha permanència: si n’hi ha i canvies d’empresa abans d’hora, et poden cobrar una penalització.',
                    soroll: true,
                    cos: [
                        files(
                            ['Titular', 'Nom Cognom Cognom'],
                            ['NIF', '***0000**'],
                            ['Tarifa', 'Clarobscur, 3 períodes'],
                            ['Tipus de contracte', 'Mercat lliure'],
                            ['Referència del contracte', '0000 0000 0000'],
                            ['Final (renovació anual)', '14/03/2027'],
                            ['Permanència', 'No']
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'subministrament',
                    titol: 'Dades del subministrament',
                    que: 'El CUPS és el codi del punt on arriba la llum a casa teva. No canvia encara que canviïs d’empresa, i te’l demanaran per a gairebé totes les gestions.',
                    soroll: true,
                    cos: [
                        files(
                            ['Adreça', 'C. de la Mostra, 12, 3r 2a'],
                            ['CUPS', 'ES00 0000 0000 0000 0000 AA 0F'],
                            ['Potència punta · vall', '{kwPunta} · {kwVall}'],
                            ['Peatge · segment de càrrecs', '2.0TD · 1'],
                            ['Distribuïdora', 'Xarxes de l’Exemple, SA'],
                            ['Contracte d’accés', '000000000000'],
                            ['Núm. de comptador', '00 000 000 000']
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'detall',
                    titol: 'Detall de la factura',
                    que: 'Aquí es veu d’on surt cada import. Cada línia és una multiplicació.',
                    cos: [
                        files(
                            ['Potència contractada', '{potencia}', 'cap'],
                            potencia('Punta', 'Punta'),
                            potencia('Vall', 'Vall'),
                            ['Energia consumida {kwhTotal}', '{energia}', 'cap'],
                            energia('Punta'),
                            energia('Pla'),
                            energia('Vall'),
                            ['Altres conceptes', '{altres}', 'cap'],
                            perDia('Finançament del bo social', 'preuBoSocial', 'boSocial'),
                            perDia('Lloguer del comptador', 'preuComptador', 'comptador'),
                            ['Impostos', '{impostos}', 'cap'],
                            ['Impost elèctric {tipusImpost:6} de {baseImpost}', '{impost}'],
                            ['IVA {tipusIva} de {baseIva}', '{iva}'],
                            ['Import total de la factura', '{total}', 'total']
                        ),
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
                    que: 'El que marcava el comptador al principi i al final. Si restes, surten els kWh de cada període.',
                    soroll: true,
                    cos: [
                        {
                            tipus: 'taula',
                            files: [
                                ['31/10/2026', '30/11/2026', 'Consum'],
                                ['Punta', '8.412', '8.482', '{kwhPunta}'],
                                ['Pla', '7.905', '7.967', '{kwhPla}'],
                                ['Vall', '13.377', '13.475', '{kwhVall}'],
                            ],
                        },
                    ],
                },
                {
                    id: 'desti',
                    titol: 'Destinació de l’import',
                    que: 'A on van els diners. Els peatges i els càrrecs paguen la xarxa i altres costos del sistema elèctric: els fixa l’administració, no l’empresa.',
                    soroll: true,
                    cos: [
                        { tipus: 'tires', parts: [50.1, 16.4, 10.9, 21.3, 1.3] },
                        files(
                            ['Energia', '50,1 %', 'tira-1'],
                            ['Peatges de transport i distribució', '16,4 %', 'tira-2'],
                            ['Càrrecs', '10,9 %', 'tira-3'],
                            ['Impostos', '{pctImpostos}', 'tira-4'],
                            ['Lloguer del comptador', '1,3 %', 'tira-5']
                        ),
                    ],
                },
                {
                    id: 'avisos',
                    titol: 'Informació del teu producte',
                    que: 'Quan et poden canviar els preus. Si reps un avís de canvi, és un bon moment per comparar ofertes.',
                    soroll: true,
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
                    que: 'Els preus que fixa l’administració per fer servir la xarxa. No s’han de sumar: ja són dins dels preus del detall.',
                    soroll: true,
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
                    que: 'La potència més alta que has fet servir alhora. Si sempre queda molt per sota de la contractada, potser en pagues més del compte.',
                    soroll: true,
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
                    que: 'Com contamina l’electricitat que compra la comercialitzadora. La A és la millor nota i la G, la pitjor; la D és la mitjana del país.',
                    soroll: true,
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
                    que: 'Què pots fer si no hi estàs d’acord: primer reclama a l’empresa i, si no et respon bé, a consum.',
                    soroll: true,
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
        [
            [
                {
                    id: 'peu2',
                    nom: 'Lletra petita',
                    que: 'Aquí hi ha l’avís que la factura és de mostra.',
                    soroll: true,
                    cos: [mostra],
                },
            ],
        ],
    ];

    return {
        descripcio:
            'Fotografia d’una factura de la llum damunt d’una taula: dos fulls plens de nombres, taules, codis i lletra petita.',
        cares: [cara1, cara2],
    };
})();
