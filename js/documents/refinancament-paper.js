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
        nom: 'Crèdit Migjorn',
        marca: 'migjorn',
        codi: 'RM-26-00774',
        seu: 'Rda. de Sant Antoni, 9, Vilaexemple',
        telefon: '000 000 600',
        web: 'creditmigjorn.example',
        membret: {
            nom: 'L’empresa',
            que: 'Aquí hi ha el nom de l’empresa, el número de l’oferta i la data. No és un banc, sinó una financera, que és una empresa que només es dedica a deixar diners.',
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
            que: 'Aquí hi ha els tres deutes que has explicat a l’empresa: quant deus de cada deute, quin interès pagues, quina quota pagues i quants mesos et queden.',
            cal: 'sempre',
            cos: [
                taula(
                    ['Deus', 'TIN', 'Quota', 'Queden'],
                    deute(
                        'Cotxe',
                        'Préstec del cotxe',
                        'Aquest deute té l’interès més baix dels tres. Per tant, és el que menys et convé canviar per un altre préstec.'
                    ),
                    deute(
                        'Mobles',
                        'Mobles a terminis',
                        'Aquest deute és el que s’acaba abans. D’aquí a un any i mig, ja no hauràs de pagar aquesta quota.'
                    ),
                    deute(
                        'Targeta',
                        'Targeta de crèdit',
                        'Les targetes que es paguen a poc a poc solen tenir l’interès més alt de tots. Per això, aquest és el primer deute que et convé acabar.'
                    )
                ),
                files(['Deus, en total', '{capital}'], ['Pagues, cada mes', '{quotaAra}', { classe: 'cap' }]),
            ],
        },
        {
            id: 'proposta',
            titol: 'Amb Crèdit Migjorn',
            que: 'Aquí només comparen el que pagues cada mes. No diuen durant quants mesos hauries de pagar, ni quants diners pagaries en total.',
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
            que: 'Aquí diu què passaria amb els deutes que tens ara, i què et cobren per ajuntar-los.',
            cos: [
                files(
                    [
                        'Preu d’aquest estudi',
                        'Gratis',
                        {
                            id: 'preuEstudi',
                            que: 'L’estudi ha de ser gratis. Si algú et demana diners només per mirar si et pot ajudar, no els hi donis, perquè és una estafa habitual.',
                        },
                    ],
                    [
                        'Qui paga els tres deutes',
                        'Nosaltres',
                        {
                            id: 'quiPaga',
                            que: 'El deute no desapareix. Deixes de deure diners a tres empreses, però ara deus tots aquests diners a Crèdit Migjorn.',
                        },
                    ],
                    [
                        'Comissions per cancel·lar-los',
                        'A càrrec teu',
                        {
                            id: 'cancelar',
                            que: 'Per tornar un préstec abans d’hora, et poden cobrar fins a un 1 % de comissió. Cap dels dos fulls no compta aquests diners. Per tant, pregunta quants euros són.',
                        },
                    ],
                    [
                        'L’oferta val fins al',
                        '31 de desembre de 2026',
                        {
                            id: 'validesa',
                            que: 'Tens temps de comparar aquesta oferta amb l’oferta d’un banc. Si una empresa et fa córrer per signar, és un mal senyal.',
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
            que: 'La carta només parla del que pagues cada mes. Quan et diguin què t’estalvies al mes, busca durant quants mesos hauràs de pagar, i quants diners pagaràs en total.',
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
            que: 'Les dues barres estan ben dibuixades, però només comparen el que pagues en un mes, i no el que pagues en total.',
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
            titol: 'Només són tres passos',
            que: 'Aquí diu com funciona. És molt fàcil signar l’oferta, però això no vol dir que et convingui.',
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
            que: 'Són els papers que l’empresa necessita per saber si podràs pagar. No els enviïs fins que t’hagis decidit, perquè hi ha moltes dades teves.',
            cal: 'gestions',
            cos: ['El DNI, les tres últimes nòmines, els contractes dels tres deutes i l’últim rebut de cada un.'],
        },
        {
            id: 'truca',
            estil: 'mobil',
            nom: 'Un codi per al mòbil',
            que: 'En una oferta de veritat, aquest codi serviria per demanar que et truquin. Aquest codi és de mostra, i no et porta enlloc.',
            cal: 'no',
            cos: [{ tipus: 'qr' }, 'Vols que et truquem? Fes una foto al codi i digues-nos a quina hora et va bé.'],
        },
    ];

    return {
        descripcio:
            'Fotografia de l’oferta d’una financera damunt d’una taula: en un full, l’anunci i un estudi dels teus deutes; a l’altre, un formulari ple de nombres.',
        cares: [
            Credits.full({
                clau: 'Migjorn',
                estil: 'estudi',
                full: 'el full 1',
                ...EMPRESA,
                anunci: {
                    que: 'És el que l’empresa vol que miris primer: que la quota baixa molt. No és mentida, però l’asterisc t’avisa que falta una part de la informació.',
                    cos: [
                        { tipus: 'dibuix', nom: 'ajunta' },
                        text('crit', 'Respira! Tots els deutes, en un de sol.'),
                        text('tatxat', '{quotaAra}'),
                        text('xifra', '{quotaNou}'),
                        'al mes*',
                    ],
                },
                titol: {
                    nom: 'El títol de l’estudi',
                    que: 'Aquest full el fa l’empresa com vol. El full obligatori és l’altre, i és el que has de llegir per decidir.',
                    cos: ['El teu estudi personalitzat, gratis i sense compromís'],
                },
                formulari: estudi,
                resta: publicitat,
                asterisc: {
                    que: `L’asterisc de l’anunci et porta fins aquí. Aquí diu que hauries de pagar durant ${model.text('mesosNou')}. És el nombre més important del full, i està escrit amb la lletra més petita.`,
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
                    que: 'És un anunci de l’empresa. No té res a veure amb el teu préstec.',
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
                        que: 'Aquí diu on pots reclamar, i en quina llengua és el contracte.',
                        cal: 'gestions',
                        cos: [
                            files(
                                [
                                    'Reclamacions',
                                    'atencio@creditmigjorn.example',
                                    {
                                        id: 'reclamacions',
                                        que: 'Si tens algun problema, en primer lloc has de reclamar aquí. L’empresa t’ha de respondre en un mes, com a màxim.',
                                    },
                                ],
                                [
                                    'Autoritat supervisora',
                                    'Banc d’Espanya',
                                    {
                                        id: 'supervisor',
                                        que: 'Si l’empresa no et respon, o la resposta no et convenç, pots portar la reclamació al Banc d’Espanya. És gratis.',
                                    },
                                ],
                                [
                                    'Llengua del contracte',
                                    'Català',
                                    {
                                        id: 'llengua',
                                        que: 'A Catalunya, tens dret que l’empresa et doni el contracte en català.',
                                    },
                                ]
                            ),
                        ],
                    },
                    {
                        id: 'proteccio',
                        estil: 'opcio',
                        nom: 'Una assegurança opcional',
                        que: `Si et quedes sense feina, l’assegurança paga unes quantes quotes. No és obligatòria, i per això la TAE no la compta. En ${model.text('mesosNou')}, pagaries ${Format.numero(ASSEGURANCA * model.valor('mesosNou'), { unitat: '€' })} € més.`,
                        cos: [
                            text('casella', '☐ Vull l’assegurança de pagaments!'),
                            `Per si et quedes sense feina. Només ${Format.numero(ASSEGURANCA, { unitat: '€' })} € al mes.`,
                        ],
                    },
                    caselles.signatura,
                ],
                asterisc: {
                    que: 'És un resum del formulari, amb lletra petita. És el mateix text que hi ha al primer full.',
                    text: caselles.exemple.replace(/^\* /, ''),
                },
            }),
        ],
    };
};
