/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/refinancament-paper.js
 * ROL: L'oferta de la financera que vol ajuntar els tres deutes, i què vol dir cada línia.
 *      Al primer full, l'anunci i l'«estudi», que només compara el que es paga cada mes; al
 *      segon, el formulari obligatori (js/documents/credits.js), on hi ha els mesos i el
 *      total. El disseny, l'empresa, els codis i els textos són inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/refinancament.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.refinancament.paper = model => {
    const { files, taula, text } = Impres;
    const ASSEGURANCA = 18.5; // €/mes
    const EMPRESA = {
        nom: 'Crèdit Xiclet',
        marca: 'xiclet',
        codi: 'RX-26-00774',
        seu: 'C. de l’Estira-i-arronsa, 9, Vilaexemple',
        telefon: '000 000 600',
        web: 'creditxiclet.example',
        membret: {
            nom: 'L’empresa',
            que: 'El nom de l’empresa, el número de l’oferta i la data. No és un banc: és una financera, una empresa que només es dedica a deixar diners.',
        },
    };
    const caselles = Credits.consum(model, {
        clau: 'Nou',
        ...EMPRESA,
        anticipat: 'Sí, amb un 1 % de comissió',
        demora: 'TIN + 2 punts, i 35 € per avís',
        mesos: [1, 12, 24, 36, 48, 60, 72, 84],
        aprova: 'de l’empresa',
    });

    const deute = (clau, nom, que) => [
        nom,
        `{deute${clau}}`,
        `{tin${clau}}`,
        `{quota${clau}}`,
        `{mesos${clau}}`,
        { id: `linia${clau}`, que },
    ];
    const estudi = [
        {
            id: 'deutes',
            titol: 'Els teus deutes d’ara',
            que: 'Els tres deutes que has dit a l’empresa: quant deus de cada un, l’interès, la quota i els mesos que queden.',
            cal: 'sempre',
            cos: [
                taula(
                    ['Deus', 'TIN', 'Quota', 'Queden'],
                    deute(
                        'Cotxe',
                        'Préstec del cotxe',
                        'L’interès és el més baix dels tres. És el que menys convé canviar per un altre préstec.'
                    ),
                    deute(
                        'Mobles',
                        'Mobles a terminis',
                        'És el que s’acaba abans. D’aquí a un any i mig, cada mes tindràs aquests diners lliures.'
                    ),
                    deute(
                        'Targeta',
                        'Targeta de crèdit',
                        'Les targetes que es paguen a poc a poc solen tenir l’interès més alt de tots. Aquest deute sí que convé treure-se’l de sobre.'
                    )
                ),
                files(['Deus, en total', '{capital}'], ['Pagues, cada mes', '{quotaAra}', { classe: 'cap' }]),
            ],
        },
        {
            id: 'proposta',
            titol: 'Amb Crèdit Xiclet',
            que: 'Compara només el que pagues cada mes. No hi surt ni durant quants mesos ni quant pagaries en total.',
            cal: 'sempre',
            cos: [
                files(
                    ['Una sola quota, cada mes', '{quotaNou}'],
                    ['T’estalvies, cada mes', '{estalviMes}', { classe: 'cap' }]
                ),
                text('petita', 'El cost total pot ser més alt que el d’ara, perquè el termini és més llarg.'),
            ],
        },
        {
            id: 'condicions',
            titol: 'Condicions',
            que: 'El que passaria amb els deutes d’ara, i què et cobren per fer-ho.',
            cos: [
                files(
                    [
                        'Preu d’aquest estudi',
                        'Gratis',
                        {
                            id: 'preuEstudi',
                            que: 'Ha de ser gratis. Si algú et demana diners només per mirar si et pot ajudar, no els hi donis: és una estafa habitual.',
                        },
                    ],
                    [
                        'Qui paga els tres deutes',
                        'Nosaltres',
                        {
                            id: 'quiPaga',
                            que: 'El deute no desapareix: canvia de mans. Deixes de deure diners a tres empreses i els deus tots a aquesta.',
                        },
                    ],
                    [
                        'Comissions per cancel·lar-los',
                        'A càrrec teu',
                        {
                            id: 'cancelar',
                            que: 'Per tornar un préstec abans d’hora et poden cobrar fins a un 1 %. Aquests diners no estan comptats en cap dels dos fulls: pregunta quants són.',
                        },
                    ],
                    [
                        'L’oferta val fins al',
                        '31 de desembre de 2026',
                        {
                            id: 'validesa',
                            que: 'Tens temps de comparar-la amb la d’un banc. Que et facin córrer per signar és un mal senyal.',
                        },
                    ]
                ),
            ],
        },
    ];
    const publicitat = [
        {
            id: 'carta',
            nom: 'La carta de l’empresa',
            que: 'Només parla de cada mes. Quan et diguin què t’estalvies al mes, busca durant quants mesos i quant pagaràs en total.',
            cal: 'no',
            cos: [
                'Hola!',
                'Hem mirat els teus tres deutes i tenim molt bones notícies: els podem ajuntar en un de sol i estirar els pagaments tant com calgui.',
                'Imagina què podries fer cada mes amb {estalviMes} més a la butxaca!',
            ],
        },
        {
            id: 'grafic',
            titol: 'Mira quina diferència!',
            que: 'Les barres estan ben fetes, però només comparen el que pagues en un mes.',
            cos: [
                {
                    tipus: 'barres',
                    eix: 100,
                    barres: [
                        { id: 'quotaAra', etiqueta: 'Ara, cada mes' },
                        { id: 'quotaNou', etiqueta: 'Amb nosaltres, cada mes' },
                    ],
                },
            ],
        },
        {
            id: 'passos',
            titol: 'Tan fàcil com fer una bombolla',
            que: 'Com funciona. Que sigui fàcil de signar no vol dir que et convingui.',
            cal: 'no',
            cos: [
                '1. Ens dius quins deutes tens.',
                '2. Nosaltres els paguem tots de cop.',
                '3. Tu ens vas tornant els diners a poc a poc, sense patir.',
            ],
        },
        {
            id: 'documents',
            titol: 'Què has de portar',
            que: 'Els papers que necessiten per saber si podràs pagar. No els enviïs fins que t’hagis decidit: hi ha moltes dades teves.',
            cal: 'gestions',
            cos: ['El DNI, les tres últimes nòmines, els contractes dels tres deutes i l’últim rebut de cada un.'],
        },
        {
            id: 'truca',
            estil: 'mobil',
            nom: 'Un codi per al mòbil',
            que: 'Serviria per demanar que et truquin. És de mostra i no porta enlloc.',
            cal: 'no',
            cos: [{ tipus: 'qr' }, 'Vols que et truquem? Fes una foto al codi i digues-nos a quina hora et va bé.'],
        },
    ];

    return {
        descripcio:
            'Fotografia de l’oferta d’una financera damunt d’una taula: en un full, l’anunci i un estudi dels teus deutes; a l’altre, un formulari ple de nombres.',
        cares: [
            Credits.full({
                clau: 'Xiclet',
                estil: 'estudi',
                full: 'el full 1',
                ...EMPRESA,
                anunci: {
                    que: 'El que l’empresa vol que vegis primer: que la quota baixa molt. No és mentida, però l’asterisc avisa que falta una part.',
                    cos: [
                        { tipus: 'dibuix', nom: 'bombolla' },
                        text('crit', 'Respira! Tots els deutes, en un de sol.'),
                        text('tatxat', '{quotaAra}'),
                        text('xifra', '{quotaNou}'),
                        'al mes*',
                    ],
                },
                titol: {
                    nom: 'El títol de l’estudi',
                    que: 'Aquest full el fa l’empresa com vol. El que és obligatori, i el que has de llegir, és l’altre.',
                    cos: ['El teu estudi personalitzat, gratis i sense compromís'],
                },
                formulari: estudi,
                resta: publicitat,
                asterisc: {
                    que: `L’asterisc de l’anunci porta aquí: hauries de pagar durant ${model.text('mesosNou')}. És el nombre més important del full, i el més petit.`,
                    text: caselles.exemple,
                },
            }),
            Credits.full({
                clau: 'Nou',
                full: 'el full 2',
                ...EMPRESA,
                inverteix: true,
                anunci: {
                    estil: 'cupo',
                    nom: 'Un altre anunci',
                    que: 'És publicitat, i no té res a veure amb el teu préstec.',
                    cal: 'no',
                    cos: [
                        text('crit', 'Tens amics amb deutes?'),
                        'Porta’ns-els i et regalem uns auriculars. A ells, també!',
                    ],
                },
                titol: caselles.titol,
                formulari: [caselles.producte, caselles.despeses, caselles.quadre],
                resta: [
                    caselles.prestador,
                    caselles.drets,
                    {
                        id: 'legal',
                        titol: '5. Informació addicional',
                        que: 'A qui et pots queixar i en quina llengua.',
                        cal: 'gestions',
                        cos: [
                            files(
                                [
                                    'Reclamacions',
                                    'atencio@creditxiclet.example',
                                    {
                                        id: 'reclamacions',
                                        que: 'Si tens cap problema, reclama primer aquí. T’han de respondre en un mes, com a màxim.',
                                    },
                                ],
                                [
                                    'Autoritat supervisora',
                                    'Banc d’Espanya',
                                    {
                                        id: 'supervisor',
                                        que: 'Si l’empresa no et respon, o no t’agrada el que et diu, pots portar la reclamació al Banc d’Espanya. És gratis.',
                                    },
                                ],
                                [
                                    'Llengua del contracte',
                                    'Català',
                                    {
                                        id: 'llengua',
                                        que: 'A Catalunya tens dret que et donin el contracte en català.',
                                    },
                                ]
                            ),
                        ],
                    },
                    {
                        id: 'proteccio',
                        estil: 'opcio',
                        nom: 'Una assegurança opcional',
                        que: `Si et quedes sense feina, paga unes quantes quotes. No és obligatòria, i per això no surt a la TAE. En ${model.text('mesosNou')} serien ${Format.numero(ASSEGURANCA * model.valor('mesosNou'), { unitat: '€' })} € més.`,
                        cos: [
                            text('casella', '☐ Vull l’assegurança de pagaments!'),
                            `Per si et quedes sense feina. Només ${Format.numero(ASSEGURANCA, { unitat: '€' })} € al mes.`,
                        ],
                    },
                    caselles.signatura,
                ],
                asterisc: {
                    que: 'Un resum del formulari, en lletra petita. És igual que el del primer full.',
                    text: caselles.exemple.replace(/^\* /, ''),
                },
            }),
        ],
    };
};
