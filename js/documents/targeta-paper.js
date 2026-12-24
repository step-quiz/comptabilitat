/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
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
    const EXTRACTE = 'Extracte 2026/11';
    const PUNTS = Math.floor(model.valor('compres')); // un per cada euro
    const valen = punts => Format.text((2 * punts) / 1000, { unitat: '€' });
    const marca = { tipus: 'marca', logo: 'baldufa', nom: 'Baldufa' };
    const membret = (full, opcions) => ({
        id: `cap${full}`,
        estil: 'membret',
        cal: 'no',
        cos: [marca, text('petita', `${EXTRACTE} · Del 1/11 al 30/11/2026 · Full ${full} de 2`)],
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
                que: `Amb ${mes} més cada mes, acabaries ${abans} mesos abans i t’estalviaries ${menys}.`,
            },
        ];
    };

    const extracte = [
        [
            [
                membret(1, {
                    nom: 'L’empresa de la targeta',
                    que: 'L’empresa que et deixa els diners quan pagues amb la targeta. No cal que sigui el teu banc: cobra la quota del compte que tu li dius.',
                }),
            ],
        ],
        [
            [{ ...adreca('0000000 26334 0000 1/2', '26334000118'), nom: 'A qui va l’extracte' }],
            [
                {
                    id: 'titular',
                    titol: 'La teva targeta',
                    que: 'De qui és la targeta i quin número té.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Titular',
                                'Nom Cognom Cognom',
                                {
                                    que: 'Qui ha de pagar el deute, encara que la targeta la faci servir una altra persona.',
                                },
                            ],
                            [
                                'Número',
                                '**** **** **** 0000',
                                {
                                    id: 'numTargeta',
                                    que: 'Només se’n veuen les últimes xifres, perquè no la pugui copiar ningú. L’empresa no et demanarà mai el número sencer per telèfon.',
                                },
                            ],
                            [
                                'Caduca',
                                '00/00',
                                {
                                    que: 'El mes i l’any que deixarà de funcionar. Te n’enviaran una de nova; el deute, en canvi, no caduca.',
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
                    que: 'El nombre més gros del paper només és el que pagues aquest mes. El que deus de debò és més avall, en lletra normal.',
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
                    que: 'Com ha canviat el que deus durant el novembre.',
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
                    que: 'El que et deixen deure com a màxim, el que ja deus i el que queda.',
                    cos: [
                        files(
                            ['Límit de crèdit', '{limit}'],
                            [
                                'Crèdit utilitzat',
                                '{deute}',
                                { id: 'utilitzat', que: 'El que ja deus. És el mateix nombre que el saldo pendent.' },
                            ],
                            ['Crèdit disponible', '{disponible}', { classe: 'cap' }]
                        ),
                    ],
                },
                {
                    id: 'evolucio',
                    titol: 'El teu saldo pendent, mes a mes',
                    que: 'El que devies a final de cada mes. Tots els mesos has pagat la quota i, tot i així, cada vegada deus més.',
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
                    que: 'Tot el que s’ha pagat amb la targeta. Si hi ha cap compra que no has fet, avisa l’empresa de seguida: te n’han de tornar els diners.',
                    cal: 'sempre',
                    cos: [
                        taula(
                            ['Dia', 'Import'],
                            ['Sabatilles Peu Pla', '4/11', '{sabatilles}', { cal: '' }],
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
                    que: 'Com tornes els diners. D’això depèn que paguis interessos o no.',
                    cal: 'sempre',
                    cos: [
                        files(
                            [
                                'Modalitat',
                                'Quota fixa (revolving)',
                                {
                                    id: 'modalitat',
                                    que: 'Cada mes pagues el mateix, i la resta la continues devent, amb interessos. Hi ha targetes que ja venen així: es pot canviar.',
                                },
                            ],
                            ['Quota mensual', '{quota}'],
                            [
                                'Data de càrrec',
                                '31 de desembre de 2026',
                                { que: 'El dia que et cobraran la pròxima quota.', cal: 'no' },
                            ],
                            [
                                'IBAN',
                                'ES00 0000 0000 00** **** 0000',
                                { id: 'iban', que: 'El número del compte d’on surt la quota.', cal: 'no' },
                            ]
                        ),
                    ],
                },
                {
                    id: 'interes',
                    titol: 'Tipus d’interès',
                    que: 'El que costa deure diners amb aquesta targeta.',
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
        [[peu('peu1')]],
    ];

    const previsio = [
        [
            [
                membret(2, {
                    nom: 'La capçalera del segon full',
                    que: 'L’empresa i el número de l’extracte es repeteixen a cada full, per si es barregen amb els d’un altre mes.',
                }),
            ],
        ],
        [
            [
                {
                    id: 'titolPrevisio',
                    estil: 'titol',
                    nom: 'El títol del segon full',
                    que: 'Cada tres mesos, l’empresa ha d’explicar a qui paga amb quota fixa quan acabarà i quant haurà pagat. Ho mana la llei.',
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
                    que: 'Quan acabaràs de pagar si no canvies la quota ni compres res més.',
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
                    que: 'Què passaria si paguessis més cada mes. La llei obliga l’empresa a posar aquests exemples.',
                    cal: 'sempre',
                    cos: [
                        taula(['Quota', 'Durant', 'En total'], ...[20, 50, 100].map(augment), [
                            'Per acabar en un any',
                            '{quotaAny}',
                            '{mesosAny}',
                            '{aPagarAny}',
                            {
                                id: 'enUnAny',
                                que: 'La quota que hauries de pagar per no deure res d’aquí a un any.',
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
                    que: 'Què hi ha dins de cada quota: els interessos del mes i un tros del que deus. Al principi, més de la meitat són interessos.',
                    petita: 'Si vols el quadre complet, mes a mes, demana’l a l’app: és gratis.',
                }),
            ],
            [
                {
                    id: 'maneres',
                    titol: 'Altres formes de pagament',
                    que: 'Les maneres de tornar els diners. Pots passar de l’una a l’altra quan vulguis, des de l’app.',
                    cal: 'sempre',
                    cos: [
                        files(
                            [
                                'Tot a final de mes',
                                'TIN 0 %',
                                {
                                    id: 'deCop',
                                    que: 'Cada mes pagues de cop tot el que has gastat, i no et cobren cap interès.',
                                },
                            ],
                            [
                                'Una compra a terminis',
                                'TIN 12,92 %',
                                {
                                    id: 'aTerminis',
                                    que: 'Tries una compra i la pagues en 3, 6 o 12 mesos. També té interessos, però saps quan s’acaba.',
                                },
                            ],
                            [
                                'Quota fixa (revolving)',
                                'TIN {tin:2}',
                                {
                                    id: 'revolving',
                                    que: 'La que tens ara. És la més cara, i cada compra nova allarga el deute.',
                                },
                            ],
                            [
                                'Un pagament extra',
                                'Sense comissió',
                                {
                                    id: 'extra',
                                    que: 'A més de la quota, pots tornar un tros del deute quan vulguis. Aquell tros ja no fa més interessos.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'comissions',
                    titol: 'Comissions',
                    que: 'El que et cobren per fer certes coses amb la targeta.',
                    cos: [
                        files(
                            [
                                'Tenir la targeta',
                                'Gratis',
                                { que: 'Tenir-la no costa res. El que costa és deure-hi diners.' },
                            ],
                            [
                                'Treure diners d’un caixer',
                                '{pctCaixer}, mínim {minimCaixer}',
                                {
                                    id: 'caixer',
                                    que: 'El que et cobren cada vegada. A més, no són diners teus: són deute, i fan interessos des del primer dia.',
                                },
                            ],
                            [
                                'Pagar en una altra moneda',
                                '3 %',
                                {
                                    id: 'moneda',
                                    que: 'Si viatges o compres en un web de fora. Per una compra de 100 €, 3 € més.',
                                },
                            ],
                            [
                                'Quota no pagada',
                                '35 €',
                                {
                                    id: 'impagada',
                                    que: 'Si aquell dia no hi ha prou diners al compte. És gairebé com pagar dues quotes i, mentre no pagues, l’interès puja 2 punts.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'punts',
                    titol: 'Punts Baldufa',
                    que: 'Un premi per gastar. Sembla que hi guanyis, però compara el que valen els punts amb els interessos.',
                    cal: 'no',
                    cos: [
                        files(
                            [
                                'Punts d’aquest mes',
                                String(PUNTS),
                                {
                                    id: 'puntsMes',
                                    que: `Un punt per cada euro que gastes. Aquests valen ${valen(PUNTS)}; aquest mes, els interessos són {interessos}.`,
                                },
                            ],
                            [
                                'Punts que tens',
                                '1.340',
                                { id: 'puntsTots', que: 'Els que has anat acumulant. Solen caducar.' },
                            ],
                            ['Valen', valen(1340), { id: 'puntsValen', que: 'Per cada 1.000 punts et donen 2 €.' }]
                        ),
                    ],
                },
                {
                    id: 'telefons',
                    titol: 'Telèfons',
                    que: 'Per si tens algun problema amb la targeta.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Atenció al client',
                                '000 000 900',
                                {
                                    id: 'atencio',
                                    que: 'Per canviar la forma de pagament, apujar la quota o preguntar per una compra.',
                                },
                            ],
                            [
                                'Targeta perduda o robada, 24 h',
                                '000 000 901',
                                {
                                    id: 'robada',
                                    que: 'Truca-hi de seguida. Des del moment que avises, si algú la fa servir, ja no ho pagues tu.',
                                },
                            ],
                            [
                                'Reclamacions',
                                'reclama@baldufa.example',
                                {
                                    id: 'reclamacions',
                                    que: 'Primer es reclama aquí. Si no responen, o no et convenç, pots anar al Banc d’Espanya: és gratis.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'mobilTargeta',
                    estil: 'mobil',
                    nom: 'Un codi per al mòbil',
                    que: 'Serviria per entrar a l’app. És de mostra i no porta enlloc.',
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
                    que: 'No et regalen res: et deixarien deure el doble. No has de dir que sí.',
                    cal: 'no',
                    cos: [
                        text('crit', 'T’apugem el límit fins a 4.000 €!'),
                        'Digues que sí a l’app i fes girar la targeta tant com vulguis.',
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
                    que: 'Qui et deixa els diners de debò. Moltes targetes porten el nom d’una app o d’un supermercat, però el deute el tens amb una altra empresa.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Baldufa és una marca de Voltes i Voltes, EFC, SA, NIF A-00000000, C. del Cordill, 7, Vilaexemple. Entitat de mostra: no és al registre del Banc d’Espanya.'
                        ),
                    ],
                },
            ],
            [peu('peu2')],
        ],
    ];

    const full = (nom, franges) => ({ nom, marca: 'baldufa', estil: 'extracte', franges });
    return {
        descripcio:
            'Fotografia de l’extracte d’una targeta de crèdit, amb dos fulls damunt d’una taula: en un, el resum del mes i les compres; a l’altre, quan acabaràs de pagar.',
        cares: [full('L’extracte', extracte), full('La informació trimestral', previsio)],
    };
};
