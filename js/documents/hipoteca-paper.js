/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/hipoteca-paper.js
 * ROL: Les dues ofertes d'hipoteca tal com arriben del banc, i què vol dir cada línia: un
 *      full per banc, amb l'anunci i el formulari obligatori, la «Fitxa europea
 *      d'informació normalitzada» (FEIN). La de debò té quinze apartats i unes quantes
 *      pàgines; aquí hi ha els que més compten, amb el número i el nom que els dona la llei
 *      (Llei 5/2019, annex I). El disseny, els bancs, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/hipoteca.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.hipoteca.paper = model => {
    const { files, text } = Impres;
    const euros = x => Format.numero(x, { unitat: '€' });
    const ASSEGURANCA_VIDA = 31; // €/mes

    /**
     * El full d'un banc. `tipus`: fix o variable; `despres`: d'on surt l'interès a partir del segon any;
     * `primer`, `segon` i `maxim`: la quota de cada època; `reemborsament`: què et cobren per tornar els
     * diners abans d'hora, al principi i després.
     */
    function oferta(dades) {
        const { clau, tipus, tins, despres, quotes, trams, reemborsament, nomina, extra, ...banc } = dades;
        const formulari = [
            {
                id: `prestec${clau}`,
                estil: 'producte',
                titol: '3. Característiques principals del préstec',
                que: 'Quants diners et deixen, durant quants anys i quant hauràs pagat al final.',
                cal: 'sempre',
                cos: [
                    files(
                        ['Valor del pis', '{valorPis}', { cal: '' }],
                        ['Tant per cent que et deixen', '{pctFinancat}', { cal: '' }],
                        ['Import del préstec', '{capital}'],
                        ['Durada del préstec', '{mesos}'],
                        ['Tipus d’interès', ...tipus],
                        ['Import total a reemborsar', `{total${clau}}`, { classe: 'cap' }],
                        ['Per cada euro que et deixen', `{perEuro${clau}}`]
                    ),
                ],
            },
            {
                id: `interes${clau}`,
                estil: 'despeses',
                titol: '4. Tipus d’interès i altres despeses',
                que: 'Quin interès pagaràs i què més hauràs de pagar. La TAE ho resumeix tot en un sol nombre.',
                cal: 'sempre',
                cos: [
                    files(
                        ['TIN del primer any', `{${tins[0]}}`],
                        ['Euríbor + diferencial', ...despres],
                        ['TIN dels altres anys', `{${tins[1]}}`],
                        ['Interessos, en total', `{interessos${clau}}`, { cal: '' }],
                        ['Taxació del pis', '{taxacio}', { cal: '' }],
                        ['Assegurança de la llar', '{assegurancaMes}', { cal: '' }],
                        [
                            'Notaria, registre i impost de la hipoteca',
                            'El banc',
                            {
                                que: 'Vol dir que els paga el banc: ho diu la llei des del 2019. Els impostos de comprar el pis són a part, i els pagues tu.',
                                cal: '',
                            },
                        ],
                        ['Taxa anual equivalent (TAE)', `{tae${clau}}`, { classe: 'cap' }]
                    ),
                ],
            },
            {
                id: `pagaments${clau}`,
                estil: 'pagaments',
                titol: '6. Import de cada quota',
                que: 'El que pagaràs cada mes: ara, d’aquí a un any i si les coses van malament.',
                cal: 'sempre',
                cos: [
                    files(
                        ['Els primers 12 mesos', `{${quotes[0]}}`, { que: trams.primer, id: `primer${clau}` }],
                        ['Després, amb l’euríbor d’ara', `{${quotes[1]}}`, { que: trams.segon, id: `segon${clau}` }],
                        [
                            'Amb l’euríbor més alt, {euriborMax}',
                            `{${quotes[2]}}`,
                            { nom: 'Amb l’euríbor més alt', que: trams.maxim, id: `maxim${clau}`, classe: 'cap' },
                        ]
                    ),
                    text('petita', 'El més alt dels últims 20 anys: juliol de 2008.'),
                ],
            },
            Credits.quadre({
                clau,
                titol: '7. Taula de reemborsament (€)',
                capital: model.valor('capital'),
                trams: [
                    { tin: model.valor(tins[0]), quota: model.valor(quotes[0]), fins: model.valor('mesosPrimer') },
                    { tin: model.valor(tins[1]), quota: model.valor(quotes[1]) },
                ],
                mesos: [1, 13, 60, 120, 180, 240],
                que: 'Què hi ha dins de cada quota. Al principi, una bona part són interessos, perquè deus molts diners. Cada any n’hi ha menys, i tornes més diners.',
                petita: 'Entremig, les altres 294 quotes.',
            }),
        ];
        const obligacions = {
            id: `obligacions${clau}`,
            estil: 'obligacions',
            titol: '8. Altres obligacions',
            que: 'El que has de fer, a més de pagar, perquè no et canviïn les condicions.',
            cos: [
                files(
                    [
                        'Cobrar la nòmina en aquest banc',
                        nomina,
                        {
                            id: `nomina${clau}`,
                            que: 'L’interès del formulari només val si hi portes el sou. Si algun dia te l’endús a un altre banc, puja.',
                        },
                    ],
                    [
                        'Assegurança de la llar',
                        'Sí, amb qui vulguis',
                        {
                            id: `llar${clau}`,
                            que: 'N’has de tenir una, però no cal que sigui la del banc. Ha d’acceptar la d’una altra empresa, si cobreix el mateix.',
                        },
                    ],
                    [
                        'Assegurança de vida',
                        'No',
                        {
                            id: `vida${clau}`,
                            que: 'No és obligatòria. Si te la presenten com si ho fos, demana que t’ho ensenyin escrit.',
                        },
                    ]
                ),
            ],
        };
        const resta = [
            ...extra,
            Credits.prestador({ clau, titol: '1. Prestador i 2. Intermediari', ...banc }),
            obligacions,
            {
                id: `reemborsament${clau}`,
                estil: 'reemborsament',
                titol: '9. Reemborsament anticipat',
                que: 'Què et cobren si tornes una part dels diners, o tots, abans d’hora.',
                cos: [
                    files(
                        [
                            'Comissió, al principi',
                            reemborsament[0],
                            {
                                id: `anticipat${clau}`,
                                que: `Tornar diners abans d’hora t’estalvia interessos, però el banc te’n cobra una part. ${reemborsament[2]}`,
                            },
                        ],
                        [
                            'Comissió, després',
                            reemborsament[1],
                            {
                                id: `anticipatDespres${clau}`,
                                que: 'Passats aquests primers anys, et cobren menys per tornar diners abans d’hora.',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `drets${clau}`,
                estil: 'drets',
                titol: '11. Altres drets del prestatari',
                que: 'El que pots fer abans de signar i mentre duri la hipoteca. El «prestatari» ets tu.',
                cos: [
                    files(
                        [
                            'Període de reflexió',
                            '14 dies',
                            {
                                id: `reflexio${clau}`,
                                que: 'Fins que no han passat, no pots signar. Serveixen per llegir-t’ho i comparar. A Catalunya en són 14; en altres llocs, 10.',
                            },
                        ],
                        [
                            'Visita al notari',
                            'Gratis',
                            {
                                id: `notari${clau}`,
                                que: 'Abans de signar, el notari t’ha d’explicar la hipoteca i respondre els teus dubtes. No treballa per al banc, i el tries tu.',
                            },
                        ],
                        [
                            'Canviar-la de banc',
                            'Sí',
                            {
                                id: `subrogacio${clau}`,
                                que: 'Si d’aquí a uns anys un altre banc te la deixa més barata, te la pots endur. El nom oficial és «subrogació».',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `impagament${clau}`,
                estil: 'impagament',
                titol: '13. Incompliment',
                que: 'Què passa si no pagues. És la part més dura del paper.',
                cos: [
                    files(
                        [
                            'Si pagues tard',
                            'TIN + 3 punts',
                            {
                                id: `demora${clau}`,
                                que: 'L’interès que et cobren per les quotes que no has pagat a temps. És el que diu la llei.',
                            },
                        ],
                        [
                            'Si deixes de pagar',
                            'Pots perdre el pis',
                            {
                                id: `perdre${clau}`,
                                que: 'El pis és la garantia. Si deus moltes quotes, el banc el pot fer vendre per cobrar. Si veus que no hi arribes, parla-hi abans.',
                            },
                        ]
                    ),
                ],
            },
        ];
        return Credits.full({
            clau,
            ...banc,
            titol: {
                nom: 'El formulari europeu',
                que: 'Tots els bancs l’han de donar abans de signar, amb els mateixos apartats i en el mateix ordre. Per això serveix per comparar. El de debò té més pàgines.',
                cos: ['Fitxa europea d’informació normalitzada (FEIN)'],
            },
            formulari,
            resta,
        });
    }

    return {
        descripcio:
            'Fotografia de dues ofertes d’hipoteca de costat, damunt d’una taula: cada banc hi ha posat un anunci i un formulari ple de nombres.',
        cares: [
            oferta({
                clau: 'Llevant',
                nom: 'Banc Llevant',
                marca: 'llevant',
                codi: 'BL-26-0118',
                seu: 'Pg. de la Ribera, 5, Vilaexemple',
                telefon: '000 000 400',
                web: 'bancllevant.example',
                anunci: {
                    que: 'El que el banc vol que vegis primer: que la quota no canviarà mai. L’interès no és el més baix, però també el diu en gros.',
                    cos: [
                        { tipus: 'dibuix', nom: 'pis' },
                        text('crit', 'Dorm tranquil'),
                        text('xifra', '{tinLlevant}'),
                        'TIN fix*. {quotaLlevant} al mes, ara i sempre.',
                    ],
                },
                tipus: [
                    'Fix',
                    {
                        id: 'tipusLlevant',
                        que: 'Vol dir que l’interès no canviarà en 25 anys, i la quota tampoc. Per comparar, mira què hi diu l’altra oferta.',
                    },
                ],
                tins: ['tinLlevant', 'tinLlevant'],
                despres: [
                    'No en depèn',
                    {
                        id: 'despresLlevant',
                        que: 'L’euríbor és un interès que puja i baixa. Aquesta hipoteca és fixa, i no l’afecta.',
                        cal: '',
                    },
                ],
                quotes: ['quotaLlevant', 'quotaLlevant', 'quotaLlevant'],
                trams: {
                    primer: 'El que pagues cada mes: una part dels diners que deus i els interessos d’aquell mes.',
                    segon: 'La mateixa. En una hipoteca fixa, la quota no depèn de l’euríbor.',
                    maxim: 'També la mateixa. L’euríbor pot pujar tant com vulgui: tu pagaràs igual.',
                },
                reemborsament: [
                    '2 %, els 10 primers anys',
                    '1,5 %',
                    'En una hipoteca fixa, la llei deixa cobrar un 2 % com a màxim.',
                ],
                nomina: 'Sí, o el TIN puja 0,5',
                extra: [
                    {
                        id: 'cartaLlevant',
                        estil: 'carta',
                        nom: 'La carta del banc',
                        que: 'Diu el que té de bo: que no canvia. No diu que, si els interessos baixessin molt, tu continuaries pagant el mateix.',
                        cal: 'no',
                        cos: [
                            'Hola,',
                            'Hem estudiat la teva feina i els teus estalvis, i et podem deixar els diners per al pis. Amb una hipoteca fixa sabràs, des del primer dia, què pagaràs cada mes.',
                        ],
                    },
                    {
                        id: 'vidaOpcionalLlevant',
                        estil: 'opcio',
                        nom: 'Una assegurança opcional',
                        que: `Si et morissis, pagaria els diners que encara deguessis. No és obligatòria. En 25 anys serien ${euros(ASSEGURANCA_VIDA * model.valor('mesos'))} €: demana’n preu també a una altra empresa.`,
                        cos: [
                            text('casella', '☐ Afegeix-hi l’assegurança de vida!'),
                            `Per només ${euros(ASSEGURANCA_VIDA)} € al mes, la teva família no haurà de patir.`,
                        ],
                    },
                ],
                asterisc: {
                    que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: la TAE, els mesos i el total.',
                    text: '* Exemple per a {capital} a tornar en {mesos}: TIN fix {tinLlevant}, TAE {taeLlevant}, quota {quotaLlevant}, import total a reemborsar {totalLlevant}. Cal portar-hi la nòmina. El pis és la garantia del préstec.',
                },
            }),
            oferta({
                clau: 'Tramuntana',
                nom: 'Banc Tramuntana',
                full: 'el del Banc Tramuntana',
                marca: 'tramuntana',
                codi: 'HV/2026/3307',
                seu: 'C. de Sant Pere, 11, Vilaexemple',
                telefon: '000 000 500',
                web: 'banctramuntana.example',
                inverteix: true,
                anunci: {
                    que: 'El que el banc vol que vegis primer: un interès molt baix. No és mentida, però «per començar» i l’asterisc avisen que després canvia.',
                    cos: [
                        { tipus: 'dibuix', nom: 'claus' },
                        text('crit', 'Comença pagant menys'),
                        text('xifra', '{tinPrimer}'),
                        'TIN* per començar. Només {quotaPrimer} al mes!',
                    ],
                },
                tipus: [
                    'Variable',
                    {
                        id: 'tipusTramuntana',
                        que: 'Vol dir que l’interès canvia amb l’euríbor. Cada any el banc torna a calcular la quota, i pot pujar o baixar.',
                    },
                ],
                tins: ['tinPrimer', 'tinDespres'],
                despres: [
                    '{euribor} + {diferencial}',
                    {
                        id: 'despresTramuntana',
                        que: 'L’euríbor és l’interès amb què els bancs es deixen diners entre ells: canvia sempre. El diferencial és el que hi afegeix el teu banc: no canvia mai.',
                    },
                ],
                quotes: ['quotaPrimer', 'quotaDespres', 'quotaMax'],
                trams: {
                    primer: 'El que pagues cada mes durant el primer any, amb l’interès de l’anunci.',
                    segon: 'El que pagaries si l’euríbor es quedés com ara. És un exemple: d’aquí a un any serà un altre.',
                    maxim: 'El que pagaries si l’euríbor pugés tant com el 2008. Podries pagar-ho? És la pregunta més important d’una hipoteca variable.',
                },
                reemborsament: [
                    '0,15 %, els 5 primers anys',
                    'Res',
                    'En una hipoteca variable, la llei només en deixa cobrar molt poc.',
                ],
                nomina: 'Sí, o el TIN puja 0,5',
                extra: [
                    {
                        id: 'euriborTramuntana',
                        estil: 'euribor',
                        titol: 'L’euríbor, el novembre de cada any (%)',
                        que: 'Quant ha canviat l’euríbor en vuit anys. La quota d’una hipoteca variable puja i baixa com aquestes barres.',
                        cos: [
                            {
                                tipus: 'barres',
                                eix: 1,
                                barres: [
                                    ...[2019, 2020, 2021, 2022, 2023, 2024, 2025].map(any => ({
                                        id: `euribor${any}`,
                                        etiqueta: String(any),
                                    })),
                                    { id: 'euribor', etiqueta: '2026' },
                                ],
                            },
                        ],
                    },
                ],
                asterisc: {
                    que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: que el primer interès només dura un any.',
                    text: '* TIN {tinPrimer} els primers {mesosPrimer} i, després, euríbor + {diferencial}, amb revisió anual. TAE variable {taeTramuntana}, calculada amb l’euríbor de novembre de 2026 ({euribor}), per a {capital} a tornar en {mesos}. Cal portar-hi la nòmina.',
                },
            }),
        ],
    };
};
