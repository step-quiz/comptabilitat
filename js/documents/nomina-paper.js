/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/nomina-paper.js
 * ROL: La nòmina tal com arriba cada mes i el primer full del contracte, i què vol dir cada
 *      línia. La nòmina té les caselles del model oficial (Ordre ESS/2098/2014): empresa i
 *      treballador, meritacions, deduccions, líquid i, a sota, les bases i el que hi posa
 *      l'empresa. El contracte té les clàusules dels models del SEPE: una frase de llei i, a
 *      sota, el que s'hi ha escrit. El disseny, l'empresa, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/nomina.js
 * ============================================================================
 */
'use strict';

Documents.nomina.paper = () => {
    const { files, text, peu } = Impres;
    const RES = Format.text(0, { unitat: '€' });
    const GRUP = '3, dependència';
    const marca = { tipus: 'marca', logo: 'forn', nom: 'El Pa de Cada Dia' };
    const firma = { tipus: 'dibuix', nom: 'firma' };

    /** Una cotització: el tant per cent i l'import. `qui`: 'tu' o 'empresa'. */
    const cotitzacio = (qui, nom, clau) => [`${nom}, {${qui}Pct${clau}}`, `{${qui}${clau}}`];
    /** La capçalera i el títol d'un full. */
    const capcalera = (id, codi, queCodi, titol, queTitol) => [
        [
            [
                {
                    id: `cap${id}`,
                    estil: 'membret',
                    nom: 'L’empresa',
                    que: queCodi,
                    cal: 'no',
                    cos: [marca, text('petita', codi)],
                },
            ],
        ],
        [[{ id: `titol${id}`, estil: 'titol', nom: 'El títol', que: queTitol, cos: [titol] }]],
    ];

    const nomina = [
        ...capcalera(
            'Nomina',
            'Nòmina 2026/11 · Novembre de 2026',
            'L’empresa on treballes i el mes de la nòmina. Te n’han de donar una cada vegada que et paguen.',
            'Rebut individual justificatiu del pagament de salaris',
            'El nom oficial de la nòmina. Guarda-les totes: si et falten diners, tens un any per reclamar-los.'
        ),
        [
            [
                {
                    id: 'empresa',
                    titol: 'Empresa',
                    que: 'Les dades de l’empresa que et paga. Només les necessitaràs si fas algun tràmit.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Nom',
                                'El Pa de Cada Dia, SL',
                                {
                                    que: 'El nom legal de l’empresa. De vegades no s’assembla al que hi ha escrit a la porta.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Domicili',
                                'Pl. del Forn, 1, Vilaexemple',
                                { que: 'L’adreça de l’empresa. No sempre és on treballes.', cal: 'no' },
                            ],
                            [
                                'CIF',
                                'B-00000000',
                                { que: 'El número que identifica l’empresa a Hisenda, com el DNI d’una persona.' },
                            ],
                            [
                                'CCC',
                                '08 0000000 00',
                                {
                                    que: 'Codi de compte de cotització: el número que l’empresa té a la Seguretat Social.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'periodeNomina',
                    titol: 'Període de liquidació',
                    que: 'Els dies que et paguen amb aquesta nòmina.',
                    cal: '',
                    cos: [
                        files(
                            [
                                'Mes',
                                'de l’1 al 30/11/2026',
                                {
                                    que: 'Tot el mes. Si haguessis començat a mig mes, només hi hauria els dies des que vas entrar.',
                                },
                            ],
                            [
                                'Total de dies',
                                '30',
                                {
                                    que: 'Si el sou és per mes, s’acostuma a comptar 30 dies cada mes: al febrer cobres el mateix que al març.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'treballador',
                    titol: 'Treballador/a',
                    que: 'Les teves dades. Si n’hi ha cap de malament, digues-ho: podrien estar cotitzant per una altra persona.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Nom', 'Nom Cognom Cognom', { que: 'Qui cobra aquesta nòmina.', cal: 'no' }],
                            ['NIF', '***0000**', { que: 'El teu DNI, amb xifres tapades.', cal: 'no' }],
                            [
                                'Núm. de la Seguretat Social',
                                '08 0000000000',
                                {
                                    id: 'afiliacio',
                                    que: 'Te’l donen amb la primera feina i és per a tota la vida, encara que canviïs d’empresa.',
                                },
                            ],
                            [
                                'Grup professional',
                                GRUP,
                                {
                                    que: 'El tipus de feina que fas. El conveni diu quin és el sou mínim de cada grup.',
                                },
                            ],
                            [
                                'Grup de cotització',
                                '5',
                                {
                                    que: 'Un número de l’1 a l’11, segons la feina. Serveix per saber entre quins límits ha d’estar la base de cotització.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Antiguitat',
                                '1/10/2025',
                                {
                                    que: 'El dia que vas començar. Si et fessin fora, la indemnització dependria dels anys que fa que hi treballes.',
                                },
                            ],
                            ['Descendents (model 145)', '{fills}']
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'meritacions',
                    titol: 'I. Meritacions',
                    que: 'El que has guanyat aquest mes. «Meritar» vol dir guanyar-se el dret de cobrar una cosa.',
                    cal: 'sempre',
                    cos: [
                        files(
                            ['Salari base', '{salariBase}'],
                            ['Plus de conveni', '{plus}', { cal: '' }],
                            [
                                'Hores extraordinàries',
                                RES,
                                {
                                    id: 'horesExtres',
                                    que: 'Aquest mes no n’has fet cap. Si en fas, te les han de pagar o canviar per descans.',
                                },
                            ],
                            [
                                'Percepcions no salarials',
                                RES,
                                {
                                    id: 'noSalarials',
                                    que: 'Diners que no són sou. Per exemple, si et tornen el que has gastat viatjant per feina.',
                                    cal: 'no',
                                },
                            ],
                            ['A. Total meritat', '{meritat}', { classe: 'cap' }]
                        ),
                    ],
                },
                {
                    id: 'resum',
                    titol: 'Líquid total a percebre',
                    que: 'El que t’arriba al banc: el que has guanyat menys les deduccions.',
                    cal: 'sempre',
                    cos: [
                        files(['A. Total meritat', '{meritat}'], ['B. Total a deduir', '{deduir}']),
                        files(['Líquid total (A − B)', '{liquid}', { classe: 'gros' }]),
                    ],
                },
            ],
            [
                {
                    id: 'deduccions',
                    titol: 'II. Deduccions',
                    que: 'El que l’empresa treu del teu sou i paga en nom teu: les cotitzacions, a la Seguretat Social, i l’IRPF, a Hisenda.',
                    cal: 'sempre',
                    cos: [
                        files(
                            cotitzacio('tu', 'Contingències comunes', 'Comunes'),
                            cotitzacio('tu', 'MEI', 'Mei'),
                            cotitzacio('tu', 'Desocupació', 'Atur'),
                            cotitzacio('tu', 'Formació professional', 'Formacio'),
                            ['1. Total de les aportacions', '{cotitzacions}', { classe: 'suma' }],
                            ['2. IRPF, {pctIrpfSou} de {meritat}', '{irpf}'],
                            [
                                '3. Bestretes',
                                RES,
                                {
                                    id: 'bestretes',
                                    nom: 'Bestretes',
                                    que: 'Diners del sou que has demanat abans de final de mes. Tens dret a demanar-los per la feina que ja has fet.',
                                    cal: '',
                                },
                            ],
                            ['B. Total a deduir', '{deduir}', { classe: 'cap' }]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'titolBases',
                    nom: 'El títol de la segona part',
                    que: 'Un títol oficial molt llarg. Vol dir: d’on surten els nombres de dalt i què hi posa l’empresa.',
                    cal: 'no',
                    cos: [
                        'Determinació de les bases de cotització a la Seguretat Social i conceptes de recaptació conjunta, i de la base subjecta a retenció de l’IRPF i aportació de l’empresa',
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'bases',
                    titol: 'Bases de cotització i de l’IRPF',
                    que: 'Els nombres que es fan servir per calcular les deduccions. No són diners que cobris ni que paguis.',
                    cos: [
                        files(
                            ['Remuneració mensual', '{meritat}'],
                            ['Prorrata de les pagues extres', '{prorrata}'],
                            ['1. Base de contingències comunes', '{base}', { classe: 'cap' }],
                            [
                                '2. Base de contingències professionals',
                                '{base}',
                                {
                                    id: 'baseProfessionals',
                                    nom: 'Base de contingències professionals',
                                    que: 'És per a l’atur, els cursos i els accidents. Només és diferent de l’altra si fas hores extres.',
                                    cal: 'no',
                                },
                            ],
                            [
                                '3. Base d’hores extraordinàries',
                                RES,
                                {
                                    id: 'baseHores',
                                    nom: 'Base d’hores extraordinàries',
                                    que: 'Aquest mes no n’has fet cap.',
                                    cal: 'no',
                                },
                            ],
                            [
                                '4. Base subjecta a l’IRPF',
                                '{meritat}',
                                {
                                    id: 'baseIrpf',
                                    nom: 'Base subjecta a l’IRPF',
                                    que: 'L’IRPF es treu del que cobres ara. El de les pagues extres es treu quan arriben.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'pagament',
                    titol: 'Pagament',
                    que: 'Com i quan t’han pagat.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Forma de pagament',
                                'Transferència',
                                { que: 'L’empresa envia els diners al teu compte.', cal: 'no' },
                            ],
                            [
                                'Data',
                                '30 de novembre de 2026',
                                {
                                    que: 'El sou s’ha de pagar cada mes. Si te’l paguen tard, pots reclamar interessos.',
                                },
                            ],
                            [
                                'IBAN',
                                'ES00 0000 0000 00** **** 0000',
                                {
                                    id: 'iban',
                                    que: 'El número del compte on t’arriba el sou. Si canvies de banc, avisa l’empresa amb temps.',
                                },
                            ]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'aportacio',
                    titol: 'Aportació de l’empresa',
                    que: 'El que l’empresa paga a la Seguretat Social per tenir-te contractat. No surt del teu sou.',
                    cos: [
                        files(
                            cotitzacio('empresa', 'Contingències comunes', 'Comunes'),
                            cotitzacio('empresa', 'MEI', 'Mei'),
                            cotitzacio('empresa', 'Accidents (AT i EP)', 'Accidents'),
                            cotitzacio('empresa', 'Desocupació', 'Atur'),
                            cotitzacio('empresa', 'Formació professional', 'Formacio'),
                            cotitzacio('empresa', 'FOGASA', 'Fogasa'),
                            ['Total de l’aportació de l’empresa', '{aportacio}', { classe: 'cap' }],
                            ['Cost total per a l’empresa', '{costEmpresa}']
                        ),
                    ],
                },
                {
                    id: 'signaturaNomina',
                    estil: 'signatura',
                    nom: 'Lloc per signar',
                    que: 'Si et paguen per transferència, no cal que la signis: la prova que has cobrat és el rebut del banc.',
                    cal: 'no',
                    cos: ['Signatura i segell de l’empresa', marca, firma, 'He rebut'],
                },
            ],
        ],
        [
            [
                {
                    id: 'avisPlantilla',
                    nom: 'Un avís de l’empresa',
                    que: 'És per a tota la gent que hi treballa. No té res a veure amb el que cobres.',
                    cal: 'no',
                    cos: [
                        'Torns de Nadal: apunteu-vos al full de la rebotiga abans del 12 de desembre. I qui vulgui fer tortells, que ho digui!',
                    ],
                },
            ],
            [{ ...peu('peuNomina', 'Full 1 de 1'), que: 'Aquesta nòmina no és de ningú: és feta per aprendre.' }],
        ],
    ];

    const contracte = [
        ...capcalera(
            'Contracte',
            'Contracte FO-25-0007 · Full 1 de 3',
            'El nom de l’empresa i el número del contracte. Te n’has de quedar una còpia signada.',
            'Contracte de treball indefinit',
            '«Indefinit» vol dir que no té data de final. Si en tingués, seria «temporal».'
        ),
        [
            [
                {
                    id: 'signants',
                    titol: 'Dades de les parts',
                    que: 'Qui signa el contracte: l’empresa i tu. El que hi ha escrit us obliga tots dos.',
                    cos: [
                        text(
                            'petita',
                            'D’una banda, l’empresa i, de l’altra, la persona treballadora es reconeixen capacitat legal per signar aquest contracte i acorden les clàusules següents:'
                        ),
                        files(
                            [
                                'Empresa',
                                'El Pa de Cada Dia, SL',
                                { que: 'Qui et contracta. Ha de ser la mateixa que surt a la nòmina.' },
                            ],
                            [
                                'Representada per',
                                'Nom Cognom Cognom',
                                { que: 'La persona que signa en nom de l’empresa.', cal: 'no' },
                            ],
                            [
                                'Treballador/a',
                                'Nom Cognom Cognom',
                                {
                                    que: 'Ets tu. Amb 16 o 17 anys també cal el permís dels pares o tutors, si vius amb ells.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'feina',
                    titol: 'Primera. Lloc de treball',
                    que: 'Què has de fer i on.',
                    cos: [
                        text(
                            'petita',
                            'La persona treballadora farà les tasques pròpies del seu grup professional, al centre de treball que s’indica i sota la direcció de l’empresa.'
                        ),
                        files(
                            [
                                'Ocupació',
                                'Dependent/a de botiga',
                                {
                                    que: 'La feina que has de fer. Si te’n demanen una de molt diferent, mira què diu aquí.',
                                },
                            ],
                            [
                                'Grup professional',
                                GRUP,
                                {
                                    id: 'grupContracte',
                                    que: 'Ha de ser el mateix que a la nòmina: el sou mínim en depèn.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Centre de treball',
                                'Pl. del Forn, 1, Vilaexemple',
                                { que: 'L’adreça on aniràs a treballar.', cal: 'no' },
                            ]
                        ),
                    ],
                },
                {
                    id: 'jornada',
                    titol: 'Segona. Jornada',
                    que: 'Quantes hores fas i quan.',
                    cal: 'sempre',
                    cos: [
                        text(
                            'petita',
                            'La jornada es repartirà en els dies i les hores que s’indiquen. Qualsevol canvi s’haurà de comunicar amb el temps que marca la llei.'
                        ),
                        files(
                            [
                                'Tipus de jornada',
                                'Completa',
                                { que: 'Si fos parcial, faries menys hores i cobraries menys, en proporció.' },
                            ],
                            [
                                'Hores',
                                '40 per setmana',
                                {
                                    que: 'És el màxim que deixa la llei, de mitjana en un any. Les que facis de més són hores extraordinàries.',
                                },
                            ],
                            [
                                'Horari',
                                'de dimarts a dissabte, de 6 a 14 h',
                                {
                                    que: 'Si treballes més de sis hores seguides, tens dret a descansar 15 minuts, com a mínim.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'durada',
                    titol: 'Tercera. Durada',
                    que: 'Quan comences i si el contracte s’acaba algun dia.',
                    cos: [
                        text(
                            'petita',
                            'El contracte és per temps indefinit. S’estableix un període de prova, d’acord amb l’article 14 de l’Estatut dels Treballadors.'
                        ),
                        files(
                            [
                                'Data d’inici',
                                '1 d’octubre de 2025',
                                {
                                    que: 'El primer dia de feina. Abans, l’empresa t’ha d’haver donat d’alta a la Seguretat Social.',
                                },
                            ],
                            [
                                'Data de finalització',
                                'Cap (indefinit)',
                                { que: 'El contracte dura fins que tu o l’empresa l’acabeu.' },
                            ],
                            [
                                'Període de prova',
                                '2 mesos',
                                {
                                    id: 'prova',
                                    que: 'Mentre dura, tu o l’empresa podeu acabar el contracte qualsevol dia, sense dir per què.',
                                    cal: 'sempre',
                                },
                            ]
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'retribucio',
                    titol: 'Quarta. Retribució',
                    que: 'El sou: quant guanyes en un any i en quantes vegades t’ho paguen. Compara-ho amb la nòmina.',
                    cal: 'sempre',
                    cos: [
                        text(
                            'petita',
                            'La persona treballadora percebrà la retribució que s’indica, repartida en salari base i complements. Se’n descomptaran, a cada paga, els impostos i les cotitzacions a càrrec seu.'
                        ),
                        files(
                            ['Retribució anual bruta', '{brutAny}', { classe: 'cap' }],
                            ['Repartida en', '{pagues}'],
                            ['Import de cada paga', '{paga}'],
                            [
                                'Pagues extraordinàries',
                                'juny i desembre',
                                {
                                    id: 'quanExtres',
                                    que: 'Aquests dos mesos cobres dues vegades: la paga normal i l’extra.',
                                    cal: '',
                                },
                            ],
                            [
                                'Dia de pagament',
                                'l’últim de cada mes',
                                {
                                    id: 'diaPagament',
                                    que: 'El dia que l’empresa t’ha d’enviar els diners.',
                                    cal: '',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'descans',
                    titol: 'Cinquena. Vacances i permisos',
                    que: 'Els dies que no treballes i cobres igualment.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'Les vacances es faran en les dates que acordin les dues parts. Els permisos s’hauran de demanar amb temps i justificar.'
                        ),
                        files(
                            [
                                'Vacances anuals',
                                '30 dies naturals',
                                {
                                    id: 'vacances',
                                    que: '«Naturals» vol dir que també hi compten els dissabtes i els diumenges. És el mínim que marca la llei.',
                                    cal: 'sempre',
                                },
                            ],
                            [
                                'Dates de les vacances',
                                'fixades 2 mesos abans',
                                {
                                    que: 'Les decidiu entre tu i l’empresa, i les has de saber dos mesos abans.',
                                },
                            ],
                            [
                                'Permís per matrimoni',
                                '15 dies naturals',
                                { que: 'Si et cases. També val si us registreu com a parella de fet.' },
                            ],
                            [
                                'Permís per trasllat de domicili',
                                '1 dia',
                                { que: 'El dia que et canvies de casa no treballes i el cobres igualment.' },
                            ],
                            [
                                'Permís per malaltia d’un familiar',
                                '5 dies',
                                {
                                    que: 'Si és greu o l’han d’operar. També val per a qui viu amb tu, encara que no sigui família.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'extincio',
                    titol: 'Sisena. Extinció del contracte',
                    que: '«Extinció» vol dir final. Aquí diu què ha de fer qui el vulgui acabar.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'El contracte es pot acabar per qualsevol de les causes que preveu l’article 49 de l’Estatut dels Treballadors.'
                        ),
                        files(
                            [
                                'Baixa voluntària',
                                'preavís de 15 dies',
                                {
                                    id: 'preavis',
                                    que: 'Si vols deixar la feina, avisa 15 dies abans. Si no, l’empresa et pot descomptar els dies que falten.',
                                },
                            ],
                            [
                                'Acomiadament',
                                'per escrit i amb els motius',
                                {
                                    que: 'Si t’acomiaden i no hi estàs d’acord, tens 20 dies feiners per reclamar. Després, ja no hi ets a temps.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'normes',
                    titol: 'Setena. Conveni aplicable',
                    que: 'El que no diu el contracte ho diu el conveni.',
                    cal: 'gestions',
                    cos: [
                        text(
                            'petita',
                            'En tot el que no preveu aquest contracte, s’aplicaran la llei i el conveni col·lectiu que s’indica.'
                        ),
                        files(
                            [
                                'Conveni col·lectiu',
                                'Forns i pastisseries',
                                {
                                    id: 'conveni',
                                    que: 'Un acord entre sindicats i empreses: sous mínims, horaris i permisos. El contracte els pot millorar, però no empitjorar.',
                                },
                            ],
                            [
                                'Text del conveni',
                                'web de la Generalitat',
                                { que: 'Els convenis són públics, i es poden llegir sense pagar res.' },
                            ]
                        ),
                    ],
                },
            ],
        ],
        [
            [
                {
                    id: 'proteccioDades',
                    titol: 'Vuitena. Protecció de dades',
                    que: 'Hi és perquè ho mana la llei: l’empresa no pot fer servir les teves dades per a res més.',
                    cal: 'no',
                    cos: [
                        text(
                            'petita',
                            'L’empresa farà servir les dades personals només per gestionar el contracte, la nòmina i els tràmits amb la Seguretat Social i Hisenda. Es poden consultar, corregir o esborrar a dades@elpadecadadia.example.'
                        ),
                    ],
                },
            ],
            [
                {
                    id: 'signaturaContracte',
                    estil: 'signatura',
                    nom: 'Lloc per signar',
                    que: 'Abans de signar pots demanar una còpia i llegir-te-la a casa amb calma.',
                    cos: ['L’empresa', marca, firma, 'El treballador o la treballadora', firma],
                },
            ],
        ],
        [
            [
                {
                    ...peu('peuContracte', 'Contracte, full 1 de 3'),
                    que: 'Aquest contracte no és de ningú: és fet per aprendre.',
                },
            ],
        ],
    ];

    return {
        descripcio:
            'Fotografia d’una nòmina i d’un contracte de treball damunt d’una taula: dos fulls plens de caselles, nombres i lletra petita.',
        cares: [
            { nom: 'la nòmina', marca: 'forn', estil: 'nomina', franges: nomina },
            { nom: 'el contracte', marca: 'forn', estil: 'contracte', franges: contracte },
        ],
    };
};
