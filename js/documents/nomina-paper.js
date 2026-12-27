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
            'És l’empresa on treballes, i el mes de la nòmina. L’empresa t’ha de donar una nòmina cada vegada que et paga.',
            'Rebut individual justificatiu del pagament de salaris',
            'És el nom oficial de la nòmina. Guarda totes les nòmines, perquè si et falten diners, tens un any per reclamar-los.'
        ),
        [
            [
                {
                    id: 'empresa',
                    titol: 'Empresa',
                    que: 'Són les dades de l’empresa que et paga. Només les necessitaràs si has de fer algun tràmit.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Nom',
                                'El Pa de Cada Dia, SL',
                                {
                                    que: 'És el nom legal de l’empresa. De vegades no s’assembla al nom que hi ha escrit a la porta.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Domicili',
                                'Pl. del Forn, 1, Vilaexemple',
                                {
                                    que: 'És l’adreça de l’empresa. De vegades, el lloc on treballes té una altra adreça.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'CIF',
                                'B-00000000',
                                {
                                    que: 'És el número que identifica l’empresa a Hisenda, com si fos el DNI d’una persona.',
                                },
                            ],
                            [
                                'CCC',
                                '08 0000000 00',
                                {
                                    que: 'Vol dir «codi de compte de cotització». És el número que té l’empresa a la Seguretat Social.',
                                    cal: 'no',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'periodeNomina',
                    titol: 'Període de liquidació',
                    que: 'Són els dies que et paguen amb aquesta nòmina.',
                    cal: '',
                    cos: [
                        files(
                            [
                                'Mes',
                                'de l’1 al 30/11/2026',
                                {
                                    que: 'Et paguen tot el mes. Si haguessis començat a treballar a mig mes, només et pagarien a partir del dia que vas entrar.',
                                },
                            ],
                            [
                                'Total de dies',
                                '30',
                                {
                                    que: 'Quan el sou és mensual, s’acostumen a comptar 30 dies cada mes. Per això, al febrer cobres el mateix que al març.',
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
                    que: 'Són les teves dades. Si alguna dada està malament, digues-ho a l’empresa, perquè potser estan pagant les cotitzacions d’una altra persona.',
                    cal: 'gestions',
                    cos: [
                        files(
                            ['Nom', 'Nom Cognom Cognom', { que: 'És la persona que cobra aquesta nòmina.', cal: 'no' }],
                            [
                                'NIF',
                                '***0000**',
                                {
                                    que: 'És el teu DNI. Hi ha xifres tapades, perquè ningú no el pugui copiar.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Núm. de la Seguretat Social',
                                '08 0000000000',
                                {
                                    id: 'afiliacio',
                                    que: 'Et donen aquest número quan tens la primera feina, i és el mateix tota la vida, encara que canviïs d’empresa.',
                                },
                            ],
                            [
                                'Grup professional',
                                GRUP,
                                {
                                    que: 'És el tipus de feina que fas. El conveni diu quin és el sou mínim de cada grup.',
                                },
                            ],
                            [
                                'Grup de cotització',
                                '5',
                                {
                                    que: 'És un número de l’1 a l’11, que depèn de la feina que fas. Serveix per saber entre quins límits ha d’estar la base de cotització.',
                                    cal: 'no',
                                },
                            ],
                            [
                                'Antiguitat',
                                '1/10/2025',
                                {
                                    que: 'És el dia que vas començar a treballar. Si l’empresa et fes fora, la indemnització dependria dels anys que hi has treballat.',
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
                    que: 'És el que has guanyat aquest mes. «Meritar» vol dir guanyar-se el dret de cobrar una cosa.',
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
                                    que: 'Aquest mes no has fet cap hora extraordinària. Si algun mes en fas, l’empresa te les ha de pagar, o bé les ha de canviar per hores de descans.',
                                },
                            ],
                            [
                                'Percepcions no salarials',
                                RES,
                                {
                                    id: 'noSalarials',
                                    que: 'Són diners que no formen part del sou. Per exemple, si l’empresa et torna el que has gastat en un viatge de feina.',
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
                    que: 'Són els diners que t’arriben al banc: el que has guanyat, menys les deduccions.',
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
                    que: 'És el que l’empresa et treu del sou, i paga en nom teu. Les cotitzacions van a parar a la Seguretat Social, i l’IRPF va a parar a Hisenda.',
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
                                    que: 'Són diners del sou que cobres abans de final de mes, perquè els has demanat. Tens dret a demanar una bestreta per la feina que ja has fet.',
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
                    que: 'És un títol oficial, i és molt llarg. Vol dir que en aquesta part diu d’on surten els nombres de dalt, i què paga l’empresa per tu.',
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
                    que: 'Són els nombres que serveixen per calcular les deduccions. No són diners que cobres, ni tampoc diners que pagues.',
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
                                    que: 'Aquesta base serveix per a l’atur, els cursos i els accidents. Només és diferent de l’altra base si fas hores extraordinàries.',
                                    cal: 'no',
                                },
                            ],
                            [
                                '3. Base d’hores extraordinàries',
                                RES,
                                {
                                    id: 'baseHores',
                                    nom: 'Base d’hores extraordinàries',
                                    que: 'Aquest mes no has fet cap hora extraordinària.',
                                    cal: 'no',
                                },
                            ],
                            [
                                '4. Base subjecta a l’IRPF',
                                '{meritat}',
                                {
                                    id: 'baseIrpf',
                                    nom: 'Base subjecta a l’IRPF',
                                    que: 'L’IRPF es calcula sobre els diners que cobres aquest mes. L’IRPF de les pagues extres te’l trauran quan les cobris.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'pagament',
                    titol: 'Pagament',
                    que: 'Aquí diu com t’han pagat, i quin dia.',
                    cal: 'gestions',
                    cos: [
                        files(
                            [
                                'Forma de pagament',
                                'Transferència',
                                { que: 'Vol dir que l’empresa envia els diners al teu compte del banc.', cal: 'no' },
                            ],
                            [
                                'Data',
                                '30 de novembre de 2026',
                                {
                                    que: 'És el dia que t’han pagat. El sou s’ha de pagar cada mes. Si l’empresa et paga tard, pots reclamar interessos.',
                                },
                            ],
                            [
                                'IBAN',
                                'ES00 0000 0000 00** **** 0000',
                                {
                                    id: 'iban',
                                    que: 'És el número del compte on t’arriba el sou. Si canvies de banc, avisa l’empresa uns quants dies abans.',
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
                    que: 'És el que l’empresa paga per tu a la Seguretat Social. Aquests diners no surten del teu sou.',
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
                    que: 'Si et paguen per transferència, no cal que signis la nòmina, perquè el rebut del banc ja és la prova que has cobrat.',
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
                    que: 'És un avís per a tota la gent que treballa al forn. No té res a veure amb el que cobres.',
                    cal: 'no',
                    cos: [
                        'Torns de Nadal: apunteu-vos al full de la rebotiga abans del 12 de desembre. I qui vulgui fer tortells, que ho digui!',
                    ],
                },
            ],
            [
                {
                    ...peu('peuNomina', 'Full 1 de 1'),
                    que: 'Aquesta nòmina no és de ningú: l’hem inventada perquè aprenguis a llegir les nòmines de veritat.',
                },
            ],
        ],
    ];

    const contracte = [
        ...capcalera(
            'Contracte',
            'Contracte FO-25-0007 · Full 1 de 3',
            'És el nom de l’empresa, i el número del contracte. T’has de quedar una còpia signada del contracte.',
            'Contracte de treball indefinit',
            '«Indefinit» vol dir que el contracte no té data de final. En canvi, si tingués data de final, seria un contracte «temporal».'
        ),
        [
            [
                {
                    id: 'signants',
                    titol: 'Dades de les parts',
                    que: 'Aquí diu qui signa el contracte: l’empresa i tu. Tant l’empresa com tu heu de complir el que hi ha escrit.',
                    cos: [
                        text(
                            'petita',
                            'D’una banda, l’empresa i, de l’altra, la persona treballadora es reconeixen capacitat legal per signar aquest contracte i acorden les clàusules següents:'
                        ),
                        files(
                            [
                                'Empresa',
                                'El Pa de Cada Dia, SL',
                                {
                                    que: 'És l’empresa que et contracta. Ha de ser la mateixa empresa que surt a la nòmina.',
                                },
                            ],
                            [
                                'Representada per',
                                'Nom Cognom Cognom',
                                { que: 'És la persona que signa el contracte en nom de l’empresa.', cal: 'no' },
                            ],
                            [
                                'Treballador/a',
                                'Nom Cognom Cognom',
                                {
                                    que: 'Aquesta persona ets tu. Si tens 16 o 17 anys, i vius amb els teus pares o tutors, també necessites el seu permís.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'feina',
                    titol: 'Primera. Lloc de treball',
                    que: 'Aquí diu quina feina has de fer, i en quin lloc.',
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
                                    que: 'És la feina que has de fer. Si l’empresa et demana una feina molt diferent, mira què diu aquí.',
                                },
                            ],
                            [
                                'Grup professional',
                                GRUP,
                                {
                                    id: 'grupContracte',
                                    que: 'Ha de ser el mateix grup que hi ha a la nòmina, perquè el sou mínim depèn d’aquest grup.',
                                    cal: 'gestions',
                                },
                            ],
                            [
                                'Centre de treball',
                                'Pl. del Forn, 1, Vilaexemple',
                                { que: 'És l’adreça del lloc on aniràs a treballar.', cal: 'no' },
                            ]
                        ),
                    ],
                },
                {
                    id: 'jornada',
                    titol: 'Segona. Jornada',
                    que: 'Aquí diu quantes hores has de treballar, i quins dies.',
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
                                {
                                    que: 'Vol dir que treballes totes les hores. En canvi, si la jornada fos parcial, treballaries menys hores i cobraries menys, en proporció.',
                                },
                            ],
                            [
                                'Hores',
                                '40 per setmana',
                                {
                                    que: 'És el màxim d’hores que permet la llei, de mitjana en un any. Si treballes més hores, són hores extraordinàries.',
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
                    que: 'Aquí diu quin dia comences a treballar, i si el contracte té data de final.',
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
                                    que: 'És el primer dia de feina. Abans d’aquest dia, l’empresa t’ha d’haver donat d’alta a la Seguretat Social.',
                                },
                            ],
                            [
                                'Data de finalització',
                                'Cap (indefinit)',
                                { que: 'Vol dir que el contracte dura fins que tu o l’empresa decidiu acabar-lo.' },
                            ],
                            [
                                'Període de prova',
                                '2 mesos',
                                {
                                    id: 'prova',
                                    que: 'Durant aquests dos mesos, tu o l’empresa podeu acabar el contracte qualsevol dia, sense dir per quin motiu.',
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
                    que: 'Aquí diu quin sou guanyes en un any, i en quantes pagues el cobres. Compara aquestes dades amb la nòmina.',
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
                                    que: 'Al juny i al desembre cobres dues pagues: la paga de cada mes, i una paga extra.',
                                    cal: '',
                                },
                            ],
                            [
                                'Dia de pagament',
                                'l’últim de cada mes',
                                {
                                    id: 'diaPagament',
                                    que: 'És el dia en què l’empresa t’ha d’enviar els diners.',
                                    cal: '',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'descans',
                    titol: 'Cinquena. Vacances i permisos',
                    que: 'Aquí diu quins dies no has d’anar a treballar, però els cobres igualment.',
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
                                    que: '«Naturals» vol dir que també compten els dissabtes i els diumenges. Per llei, has de tenir 30 dies naturals de vacances, com a mínim.',
                                    cal: 'sempre',
                                },
                            ],
                            [
                                'Dates de les vacances',
                                'fixades 2 mesos abans',
                                {
                                    que: 'Les dates de les vacances les heu de decidir entre tu i l’empresa, i les has de saber dos mesos abans.',
                                },
                            ],
                            [
                                'Permís per matrimoni',
                                '15 dies naturals',
                                {
                                    que: 'Són els dies de permís que tens si et cases, o si us registreu com a parella de fet.',
                                },
                            ],
                            [
                                'Permís per trasllat de domicili',
                                '1 dia',
                                {
                                    que: 'El dia que et canvies de casa no has d’anar a treballar, però el cobres igualment.',
                                },
                            ],
                            [
                                'Permís per malaltia d’un familiar',
                                '5 dies',
                                {
                                    que: 'Tens aquests dies si un familiar té una malaltia greu, o si l’han d’operar. També els tens si la persona malalta viu amb tu, encara que no sigui de la teva família.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'extincio',
                    titol: 'Sisena. Extinció del contracte',
                    que: '«Extinció» vol dir «final». Aquí diu què heu de fer, tu o l’empresa, si voleu acabar el contracte.',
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
                                    que: 'Si vols deixar la feina, has d’avisar 15 dies abans. Si no ho fas, l’empresa et pot descomptar del sou els dies que falten.',
                                },
                            ],
                            [
                                'Acomiadament',
                                'per escrit i amb els motius',
                                {
                                    que: 'Si l’empresa et fa fora, i no hi estàs d’acord, tens 20 dies feiners per reclamar. Després d’aquests dies, ja no pots reclamar.',
                                },
                            ]
                        ),
                    ],
                },
                {
                    id: 'normes',
                    titol: 'Setena. Conveni aplicable',
                    que: 'Aquí diu quin és el conveni. Tot el que no diu el contracte, ho diu el conveni.',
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
                                    que: 'És un acord entre els sindicats i les empreses, que fixa els sous mínims, els horaris i els permisos. El teu contracte pot millorar el conveni, però no el pot empitjorar.',
                                },
                            ],
                            [
                                'Text del conveni',
                                'web de la Generalitat',
                                { que: 'Els convenis són públics. Per tant, els pots llegir sense pagar res.' },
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
                    que: 'La llei obliga a posar aquesta part al contracte. L’empresa no pot fer servir les teves dades per a cap altra cosa.',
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
                    que: 'Abans de signar el contracte, pots demanar una còpia, i llegir-la a casa amb calma.',
                    cos: ['L’empresa', marca, firma, 'El treballador o la treballadora', firma],
                },
            ],
        ],
        [
            [
                {
                    ...peu('peuContracte', 'Contracte, full 1 de 3'),
                    que: 'Aquest contracte no és de ningú: l’hem inventat perquè aprenguis a llegir els contractes de veritat.',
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
