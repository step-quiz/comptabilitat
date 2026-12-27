/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/targeta-paper.js
 * ROL: L'extracte de la targeta tal com arriba cada mes, i què vol dir cada línia. Al primer
 *      full, la quota ben grossa, el resum del mes i les compres; al segon, el que l'Ordre
 *      EHA/2899/2011 (art. 33 quinquies) obliga a explicar cada tres mesos a qui paga amb
 *      quota fixa: quan acabarà, quant haurà pagat i què passaria si apugés la quota un
 *      20, un 50 i un 100 %. El disseny, l'empresa, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/targeta.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.targeta.paper = model => {
    const { files, taula, text, adreca, peu } = Impres;
    const PUNTS = Math.floor(model.valor('compres')); // un per cada euro
    const valen = punts => Format.text((2 * punts) / 1000, { unitat: '€' });
    const marca = { tipus: 'marca', logo: 'ponent', nom: 'Ponent' };
    const PEU = 'Aquest extracte no és de ningú: l’hem inventat perquè aprenguis a llegir els extractes de veritat.';
    const membret = (full, opcions) => ({
        id: `cap${full}`,
        estil: 'membret',
        cal: 'no',
        cos: [marca, text('petita', `Extracte 2026/11 · Del 1/11 al 30/11/2026 · Full ${full} de 2`)],
        ...opcions,
    });

    /** Una quota més alta: el que es guanya pagant-la. */
    const augment = pct => {
        const abans = model.valor('mesos') - model.valor(`mesos${pct}`);
        const menys = Format.text(model.valor('aPagar') - model.valor(`aPagar${pct}`), { unitat: '€' });
        const mes = Format.text(model.valor(`quota${pct}`) - model.valor('quota'), model.nodes.quota);
        return [
            `Un ${pct} % més`,
            `{quota${pct}}`,
            `{mesos${pct}}`,
            `{aPagar${pct}}`,
            {
                id: `mes${pct}`,
                que: `Si cada mes paguessis ${mes} més, acabaries ${abans} mesos abans, i t’estalviaries ${menys}.`,
            },
        ];
    };

    const extracte = [
        [
            [
                membret(1, {
                    nom: 'L’empresa de la targeta',
                    que: 'És l’empresa que et deixa els diners quan pagues amb la targeta. No té per què ser el teu banc: et cobra la quota del compte que tu li has dit.',
                }),
            ],
        ],
        [
            [{ ...adreca('0000000 26334 0000 1/2', '26334000118'), nom: 'A qui va l’extracte' }],
            [
                {
                    id: 'titular',
                    titol: 'La teva targeta',
                    que: 'Aquí diu de qui és la targeta, i quin número té.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Titular',
                                'Nom Cognom Cognom',
                                {
                                    que: 'És la persona que ha de pagar el deute, encara que la targeta la faci servir una altra persona.',
                                },
                            ],
                            [
                                'Número',
                                '**** **** **** 0000',
                                {
                                    id: 'numTargeta',
                                    que: 'Només es veuen les últimes xifres, perquè ningú no pugui copiar el número. L’empresa no et demanarà mai el número sencer per telèfon.',
                                },
                            ],
                            [
                                'Caduca',
                                '00/00',
                                {
                                    que: 'És el mes i l’any en què la targeta deixarà de funcionar. Llavors t’enviaran una targeta nova. En canvi, el deute no caduca.',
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
                    id: 'quotaGran',
                    estil: 'anunci',
                    nom: 'La quota, ben grossa',
                    que: 'El nombre més gros del paper només és el que pagues aquest mes. Tot el que deus és més avall, amb xifres més petites.',
                    cos: [
                        { tipus: 'dibuix', nom: 'plastic' },
                        text('crit', 'A pagar el 31 de desembre'),
                        text('xifra', '{quota}'),
                        'i ni un euro més, compris el que compris!',
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'resum',
                    titol: 'Resum del mes',
                    que: 'Aquí pots veure com ha canviat el teu deute durant el novembre.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Saldo pendent anterior', '{deuteAbans}'],
                            ['Interessos, {tinMes} de {deuteAbans}', '{interessos}'],
                            ['Compres del mes', '{compres}'],
                            ['Quota pagada', '−{pagada}'],
                            ['Saldo pendent actual', '{deute}', { classe: 'cap' }]
                        ),
                        text('petita', 'Les compres d’aquest mes fan interessos a partir de l’1 de desembre.'),
                    ],
                },
                {
                    id: 'credit',
                    titol: 'El teu crèdit',
                    que: 'Aquí diu el màxim que pots deure, el que ja deus, i el que encara pots gastar.',
                    cos: [
                        files(
                            ['Límit de crèdit', '{limit}'],
                            [
                                'Crèdit utilitzat',
                                '{deute}',
                                {
                                    id: 'utilitzat',
                                    que: 'És el que ja deus. És el mateix nombre que el saldo pendent.',
                                },
                            ],
                            ['Crèdit disponible', '{disponible}', { classe: 'cap' }]
                        ),
                    ],
                },
                {
                    id: 'evolucio',
                    titol: 'El teu saldo pendent, mes a mes',
                    que: 'Cada barra és el que devies a final de mes. Has pagat la quota tots els mesos, però cada vegada deus més diners.',
                    cos: [
                        {
                            tipus: 'barres',
                            eix: 500,
                            barres: [
                                ...['Juny', 'Juliol', 'Agost', 'Setembre'].map(mes => ({
                                    id: `saldo${mes}`,
                                    etiqueta: mes.slice(0, 3),
                                })),
                                { id: 'deuteAbans', etiqueta: 'Oct' },
                                { id: 'deute', etiqueta: 'Nov' },
                            ],
                        },
                    ],
                },
            ],
            [
                {
                    id: 'moviments',
                    titol: 'Moviments',
                    que: 'És tot el que s’ha pagat amb la targeta. Si hi ha alguna compra que tu no has fet, avisa l’empresa de seguida, perquè t’ha de tornar els diners.',
                    cal: 'sempre',
                    cos: [
                        taula(
                            ['Dia', 'Import'],
                            ['Sabatilles Vilaexemple', '4/11', '{sabatilles}', { cal: '' }],
                            ['Sèries i Més, subscripció', '10/11', '{series}', { cal: '' }],
                            ['Concerts Vilaexemple', '14/11', '{concert}', { cal: '' }],
                            ['Pizzeria La Rodona', '21/11', '{pizza}', { cal: '' }],
                            ['Total de les compres', '', '{compres}', { classe: 'cap' }]
                        ),
                    ],
                },
                {
                    id: 'pagament',
                    titol: 'Forma de pagament',
                    que: 'Aquí diu com tornes els diners. Segons la manera que hagis triat, pagues interessos o no en pagues.',
                    cal: 'sempre',
                    cos: [
                        files(
                            [
                                'Modalitat',
                                'Quota fixa (revolving)',
                                {
                                    id: 'modalitat',
                                    que: 'Vol dir que cada mes pagues el mateix, i que continues devent la resta, amb interessos. Hi ha targetes que ja venen així, però ho pots canviar.',
                                },
                            ],
                            ['Quota mensual', '{quota}'],
                            [
                                'Data de càrrec',
                                '31 de desembre de 2026',
                                { que: 'És el dia en què et cobraran la pròxima quota.', cal: 'no' },
                            ],
                            [
                                'IBAN',
                                'ES00 0000 0000 00** **** 0000',
                                {
                                    id: 'iban',
                                    que: 'És el número del compte d’on surten els diners de la quota.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'interes',
                    titol: 'Tipus d’interès',
                    que: 'Aquí diu què et costa deure diners amb aquesta targeta.',
                    cos: [
                        files(
                            ['Interès nominal anual (TIN)', '{tin}'],
                            ['Interès de cada mes', '{tinMes}'],
                            ['Taxa anual equivalent (TAE)', '{tae}', { classe: 'cap', cal: 'sempre' }]
                        ),
                    ],
                },
            ],
        ],
        [[{ ...peu('peu1'), que: PEU }]],
    ];

    const previsio = [
        [
            [
                membret(2, {
                    nom: 'La capçalera del segon full',
                    que: 'El nom de l’empresa i el número de l’extracte es repeteixen a cada full. Així, si es barregen els fulls de dos mesos, pots saber de quin mes és cada full.',
                }),
            ],
        ],
        [
            [
                {
                    id: 'titolPrevisio',
                    estil: 'titol',
                    nom: 'El títol del segon full',
                    que: 'Si pagues amb una quota fixa, cada tres mesos l’empresa t’ha d’explicar quan acabaràs, i quants diners hauràs pagat. Ho diu la llei.',
                    cal: 'sempre',
                    cos: ['Informació trimestral del teu crèdit revolving'],
                },
            ],
        ],
        [
            [
                {
                    id: 'previsio',
                    titol: 'Si continues igual',
                    que: 'Aquí diu quan acabaràs de pagar, si no canvies la quota ni compres res més.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Saldo pendent actual', '{deute}'],
                            ['Quota mensual', '{quota}'],
                            ['Mesos que falten', '{mesos}'],
                            ['Interessos que pagaràs', '{interessosFuturs}'],
                            ['Import total que pagaràs', '{aPagar}', { classe: 'cap' }]
                        ),
                        text(
                            'petita',
                            'Si no fas cap més compra ni canvies la quota, l’última la pagaràs el novembre de 2030.'
                        ),
                    ],
                },
                {
                    id: 'augments',
                    titol: 'Si apugessis la quota',
                    que: 'Aquí diu què passaria si cada mes paguessis més diners. La llei obliga l’empresa a posar aquests exemples.',
                    cal: 'sempre',
                    cos: [
                        taula(['Quota', 'Durant', 'En total'], ...[20, 50, 100].map(augment), [
                            'Per acabar en un any',
                            '{quotaAny}',
                            '{mesosAny}',
                            '{aPagarAny}',
                            {
                                id: 'enUnAny',
                                que: 'És la quota que hauries de pagar cada mes, per no deure res d’aquí a un any.',
                            },
                        ]),
                    ],
                },
                Credits.quadre({
                    clau: 'Targeta',
                    titol: 'Els pròxims mesos, amb la quota d’ara (€)',
                    capital: model.valor('deute'),
                    trams: [{ tin: model.valor('tin'), quota: model.valor('quota') }],
                    mesos: [1, 2, 3, 12, 24, 36, 47],
                    que: 'Aquí pots veure què hi ha dins de cada quota: els interessos del mes, i una part del que deus. Al principi, més de la meitat de la quota són interessos.',
                    petita: 'Si vols el quadre complet, mes a mes, demana’l a l’app: és gratis.',
                }),
            ],
            [
                {
                    id: 'maneres',
                    titol: 'Altres formes de pagament',
                    que: 'Aquí hi ha les maneres de tornar els diners. Pots canviar d’una manera a una altra quan vulguis, des de l’app.',
                    cal: 'sempre',
                    cos: [
                        files(
                            [
                                'Tot a final de mes',
                                'TIN 0 %',
                                {
                                    id: 'deCop',
                                    que: 'Cada mes pagues de cop tot el que has gastat, i no et cobren interessos.',
                                },
                            ],
                            [
                                'Una compra a terminis',
                                'TIN 12,92 %',
                                {
                                    id: 'aTerminis',
                                    que: 'Tries una compra, i la pagues en 3, 6 o 12 mesos. També pagues interessos, però saps quan acabaràs.',
                                },
                            ],
                            [
                                'Quota fixa (revolving)',
                                'TIN {tin:2}',
                                {
                                    id: 'revolving',
                                    que: 'És la manera que tens ara. És la més cara, i cada compra nova fa que el deute duri més temps.',
                                },
                            ],
                            [
                                'Un pagament extra',
                                'Sense comissió',
                                {
                                    id: 'extra',
                                    que: 'A més de la quota, pots tornar una part del deute quan vulguis. Per aquella part, ja no pagaràs més interessos.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'comissions',
                    titol: 'Comissions',
                    que: 'Aquí diu què et cobren per fer algunes coses amb la targeta.',
                    cos: [
                        files(
                            [
                                'Tenir la targeta',
                                'Gratis',
                                { que: 'Tenir la targeta no et costa res. El que et costa és deure diners.' },
                            ],
                            [
                                'Treure diners d’un caixer',
                                '{pctCaixer}, mínim {minimCaixer}',
                                {
                                    id: 'caixer',
                                    que: 'És el que et cobren cada vegada que treus diners d’un caixer. A més, no són diners teus: els has de tornar, i pagues interessos des del primer dia.',
                                },
                            ],
                            [
                                'Pagar en una altra moneda',
                                '3 %',
                                {
                                    id: 'moneda',
                                    que: 'És el que et cobren si pagues en una altra moneda, quan viatges o quan compres en un web de fora. Per una compra de 100 €, pagues 3 € més.',
                                },
                            ],
                            [
                                'Quota no pagada',
                                '35 €',
                                {
                                    id: 'impagada',
                                    que: 'És el que et cobren si aquell dia no hi ha prou diners al compte. És gairebé com pagar dues quotes. A més, mentre no pagues, l’interès puja 2 punts.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'punts',
                    titol: 'Punts Ponent',
                    que: 'Són un premi per gastar diners. Sembla que hi guanyes, però compara el que valen els punts amb el que pagues d’interessos.',
                    cal: 'no',
                    cos: [
                        files(
                            [
                                'Punts d’aquest mes',
                                String(PUNTS),
                                {
                                    id: 'puntsMes',
                                    que: `Et donen un punt per cada euro que gastes. Aquests punts valen ${valen(PUNTS)}. En canvi, aquest mes has pagat {interessos} d’interessos.`,
                                },
                            ],
                            [
                                'Punts que tens',
                                '1.340',
                                {
                                    id: 'puntsTots',
                                    que: 'Són tots els punts que has acumulat. Els punts solen caducar.',
                                },
                            ],
                            ['Valen', valen(1340), { id: 'puntsValen', que: 'Per cada 1.000 punts et donen 2 €.' }]
                        ),
                    ],
                },
                {
                    id: 'telefons',
                    titol: 'Telèfons',
                    que: 'Aquí diu on has de trucar si tens algun problema amb la targeta.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Atenció al client',
                                '000 000 900',
                                {
                                    id: 'atencio',
                                    que: 'Truca a aquest telèfon si vols canviar la forma de pagament, apujar la quota o preguntar per una compra.',
                                },
                            ],
                            [
                                'Targeta perduda o robada, 24 h',
                                '000 000 901',
                                {
                                    id: 'robada',
                                    que: 'Truca a aquest telèfon de seguida. Des del moment que avises, si algú fa servir la targeta, ja no ho has de pagar tu.',
                                },
                            ],
                            [
                                'Reclamacions',
                                'reclama@ponent.example',
                                {
                                    id: 'reclamacions',
                                    que: 'En primer lloc, has de reclamar aquí. Si no et responen, o la resposta no et convenç, pots reclamar al Banc d’Espanya, i és gratis.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'mobilTargeta',
                    estil: 'mobil',
                    nom: 'Un codi per al mòbil',
                    que: 'En un extracte de veritat, aquest codi serviria per entrar a l’app. Aquest codi és de mostra, i no et porta enlloc.',
                    cal: 'no',
                    cos: [
                        { tipus: 'qr' },
                        'Des de l’app pots veure el que deus, canviar la forma de pagament i bloquejar la targeta si l’has perduda.',
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'anunciLimit',
                    estil: 'cupo',
                    nom: 'Un anunci',
                    que: 'No et regalen res, sinó que et deixen deure el doble de diners. Pots dir que no.',
                    cal: 'no',
                    cos: [
                        text('crit', 'T’apugem el límit fins a 4.000 €!'),
                        'Digues que sí a l’app i compra ara tot el que vulguis.',
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'quiHiHa',
                    estil: 'lletraPetita',
                    nom: 'La lletra petita',
                    que: 'Aquí diu qui et deixa els diners de veritat. Moltes targetes porten el nom d’una app o d’un supermercat, però els diners els deus a una altra empresa.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Ponent és una marca de Crèdits Vilaexemple, EFC, SA, NIF A-00000000, C. de la Indústria, 7, Vilaexemple. Entitat de mostra: no és al registre del Banc d’Espanya.'
                        ),
                    ],
                },
            ],
            [{ ...peu('peu2'), que: PEU }],
        ],
    ];

    const full = (nom, franges) => ({ nom, marca: 'ponent', estil: 'extracte', franges });
    return {
        descripcio:
            'Fotografia de l’extracte d’una targeta de crèdit, amb dos fulls damunt d’una taula: en un, el resum del mes i les compres; a l’altre, quan acabaràs de pagar.',
        cares: [full('el full 1', extracte), full('el full 2', previsio)],
    };
};
