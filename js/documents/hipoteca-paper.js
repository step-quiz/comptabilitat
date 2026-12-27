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
                que: 'Aquí diu quants diners et deixen, durant quants anys has de pagar, i quants diners hauràs pagat al final.',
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
                que: 'Aquí diu quin interès pagaràs, i què més hauràs de pagar. La TAE ho resumeix tot en un sol nombre.',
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
                                que: 'Vol dir que aquestes despeses les paga el banc, perquè ho diu la llei des del 2019. En canvi, els impostos de comprar el pis els pagues tu, a part.',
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
                que: 'Aquí diu què pagaràs cada mes: ara, d’aquí a un any, i si les coses van malament.',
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
                mesos: [1, 12, 13, 60, 120, 240],
                que: 'Aquí pots veure què hi ha dins de cada quota. Al principi, una bona part són interessos, perquè deus molts diners. Cada any pagues menys interessos, i tornes més diners.',
                petita: 'Entremig, les altres 294 quotes.',
            }),
        ];
        const obligacions = {
            id: `obligacions${clau}`,
            estil: 'obligacions',
            titol: '8. Altres obligacions',
            que: 'Aquí diu què has de fer, a més de pagar les quotes, perquè el banc no et canviï les condicions.',
            cos: [
                files(
                    [
                        'Cobrar la nòmina en aquest banc',
                        nomina,
                        {
                            id: `nomina${clau}`,
                            que: 'L’interès del formulari només val si cobres el sou en aquest banc. Si algun dia portes el sou a un altre banc, l’interès puja.',
                        },
                    ],
                    [
                        'Assegurança de la llar',
                        'Sí, amb qui vulguis',
                        {
                            id: `llar${clau}`,
                            que: 'Has de tenir una assegurança de la llar, però no cal que sigui la del banc. El banc ha d’acceptar l’assegurança d’una altra empresa, si cobreix el mateix.',
                        },
                    ],
                    [
                        'Assegurança de vida',
                        'No',
                        {
                            id: `vida${clau}`,
                            que: 'L’assegurança de vida no és obligatòria. Si et diuen que ho és, demana que t’ho ensenyin per escrit.',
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
                que: 'Aquí diu què et cobren si tornes una part dels diners abans d’hora, o si els tornes tots.',
                cos: [
                    files(
                        [
                            'Comissió, al principi',
                            reemborsament[0],
                            {
                                id: `anticipat${clau}`,
                                que: `Si tornes diners abans d’hora, t’estalvies interessos, però el banc et cobra una comissió. ${reemborsament[2]}`,
                            },
                        ],
                        [
                            'Comissió, després',
                            reemborsament[1],
                            {
                                id: `anticipatDespres${clau}`,
                                que: 'És el que et cobren per tornar diners abans d’hora, quan ja han passat els primers anys. Sempre és menys que al principi.',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `drets${clau}`,
                estil: 'drets',
                titol: '11. Altres drets del prestatari',
                que: 'Aquí diu què pots fer abans de signar, i mentre duri la hipoteca. El «prestatari» ets tu, perquè ets qui demana els diners.',
                cos: [
                    files(
                        [
                            'Període de reflexió',
                            '14 dies',
                            {
                                id: `reflexio${clau}`,
                                que: 'Fins que no han passat aquests dies, no pots signar. Et serveixen per llegir l’oferta, i per comparar-la. A Catalunya són 14 dies, i en altres llocs són 10.',
                            },
                        ],
                        [
                            'Visita al notari',
                            'Gratis',
                            {
                                id: `notari${clau}`,
                                que: 'Abans de signar, el notari t’ha d’explicar la hipoteca, i ha de respondre els teus dubtes. El notari no treballa per al banc, i el pots triar tu.',
                            },
                        ],
                        [
                            'Canviar-la de banc',
                            'Sí',
                            {
                                id: `subrogacio${clau}`,
                                que: 'Si d’aquí a uns anys un altre banc t’ofereix una hipoteca més barata, pots canviar la teva hipoteca de banc. El nom oficial és «subrogació».',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `impagament${clau}`,
                estil: 'impagament',
                titol: '13. Incompliment',
                que: 'Aquí diu què passa si no pagues. És la part més dura de tot el paper.',
                cos: [
                    files(
                        [
                            'Si pagues tard',
                            'TIN + 3 punts',
                            {
                                id: `demora${clau}`,
                                que: 'És l’interès que et cobren per les quotes que no has pagat a temps. Aquest interès el fixa la llei.',
                            },
                        ],
                        [
                            'Si deixes de pagar',
                            'Pots perdre el pis',
                            {
                                id: `perdre${clau}`,
                                que: 'El pis és la garantia del préstec. Si deus moltes quotes, el banc pot fer vendre el pis per cobrar. Si veus que no pots pagar, parla amb el banc tan aviat com puguis.',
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
                que: 'Tots els bancs t’han de donar aquest formulari abans de signar, amb els mateixos apartats. Per això et serveix per comparar ofertes. El formulari de veritat té més pàgines.',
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
                    que: 'És el que el banc vol que miris primer: que la quota no canviarà mai. L’interès no és el més baix, però el banc també l’ensenya amb xifres grosses.',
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
                        que: 'Vol dir que l’interès no canviarà en 25 anys, i la quota tampoc no canviarà. Compara-ho amb el que diu l’altra oferta.',
                    },
                ],
                tins: ['tinLlevant', 'tinLlevant'],
                despres: [
                    'No en depèn',
                    {
                        id: 'despresLlevant',
                        que: 'L’euríbor és un interès que puja i baixa. Però aquesta hipoteca és fixa, i no depèn de l’euríbor.',
                        cal: '',
                    },
                ],
                quotes: ['quotaLlevant', 'quotaLlevant', 'quotaLlevant'],
                trams: {
                    primer: 'És el que pagues cada mes: una part dels diners que deus, i els interessos d’aquell mes.',
                    segon: 'És la mateixa quota. En una hipoteca fixa, la quota no depèn de l’euríbor.',
                    maxim: 'També és la mateixa quota. Encara que l’euríbor pugi molt, tu pagaràs el mateix.',
                },
                reemborsament: [
                    '2 %, els 10 primers anys',
                    '1,5 %',
                    'En una hipoteca fixa, la llei permet cobrar un 2 %, com a màxim.',
                ],
                nomina: 'Sí, o el TIN puja 0,5',
                extra: [
                    {
                        id: 'cartaLlevant',
                        estil: 'carta',
                        nom: 'La carta del banc',
                        que: 'La carta explica el que té de bo aquesta hipoteca: que no canvia. Però no diu que, si els interessos baixessin molt, tu continuaries pagant el mateix.',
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
                        que: `Si et morissis, l’assegurança pagaria els diners que encara deguessis al banc. No és obligatòria, i en 25 anys et costaria ${euros(ASSEGURANCA_VIDA * model.valor('mesos'))} €. Demana també el preu a una altra empresa.`,
                        cos: [
                            text('casella', '☐ Afegeix-hi l’assegurança de vida!'),
                            `Per només ${euros(ASSEGURANCA_VIDA)} € al mes, la teva família no haurà de patir.`,
                        ],
                    },
                ],
                asterisc: {
                    que: 'L’asterisc de l’anunci et porta fins aquí. Aquí hi ha tot el que l’anunci no diu amb lletres grosses: la TAE, els mesos i el total.',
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
                    que: 'És el que el banc vol que miris primer: un interès molt baix. No és mentida, però les paraules «per començar» i l’asterisc t’avisen que després l’interès canvia.',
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
                        que: 'Vol dir que l’interès canvia quan canvia l’euríbor. Cada any, el banc torna a calcular la quota, que pot pujar o pot baixar.',
                    },
                ],
                tins: ['tinPrimer', 'tinDespres'],
                despres: [
                    '{euribor} + {diferencial}',
                    {
                        id: 'despresTramuntana',
                        que: 'L’euríbor és l’interès que paguen els bancs quan es deixen diners entre ells, i canvia sempre. En canvi, el diferencial és el que hi afegeix el teu banc, i no canvia mai.',
                    },
                ],
                quotes: ['quotaPrimer', 'quotaDespres', 'quotaMax'],
                trams: {
                    primer: 'És el que pagues cada mes durant el primer any, amb l’interès de l’anunci.',
                    segon: 'És el que pagaries si l’euríbor es quedés com ara. Només és un exemple, perquè d’aquí a un any l’euríbor serà diferent.',
                    maxim: 'És el que pagaries si l’euríbor pugés tant com el 2008. Abans de signar una hipoteca variable, pensa si podries pagar aquesta quota.',
                },
                reemborsament: [
                    '0,15 %, els 5 primers anys',
                    'Res',
                    'En una hipoteca variable, la llei només permet cobrar una comissió molt petita.',
                ],
                nomina: 'Sí, o el TIN puja 0,5',
                extra: [
                    {
                        id: 'euriborTramuntana',
                        estil: 'euribor',
                        titol: 'L’euríbor, el novembre de cada any (%)',
                        que: 'Aquí pots veure com ha canviat l’euríbor en vuit anys. La quota d’una hipoteca variable puja i baixa com aquestes barres.',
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
                    que: 'L’asterisc de l’anunci et porta fins aquí. Aquí hi ha el que l’anunci no diu amb lletres grosses: que el primer interès només dura un any.',
                    text: '* TIN {tinPrimer} els primers {mesosPrimer} i, després, euríbor + {diferencial}, amb revisió anual. TAE variable {taeTramuntana}, calculada amb l’euríbor de novembre de 2026 ({euribor}), per a {capital} a tornar en {mesos}. Cal portar-hi la nòmina.',
                },
            }),
        ],
    };
};
