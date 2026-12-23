/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/prestec-paper.js
 * ROL: Les dues ofertes de préstec tal com arriben del banc, i què vol dir cada
 *      línia: un full per banc, amb l'anunci, la carta i el formulari obligatori, la
 *      «Informació normalitzada europea sobre el crèdit al consum». El formulari és
 *      igual als dos papers (mateixes caselles, mateix ordre), i per això es fa una
 *      sola vegada, a full(). El disseny, els bancs, els codis i els textos són
 *      inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/prestec.js
 * ============================================================================
 */
'use strict';

Documents.prestec.paper = model => {
    const { files, text, peu } = Impres;
    const euros = x => Format.numero(x, { unitat: '€' });
    const ASSEGURANCA = 6.9; // €/mes
    const MESOS_DEL_QUADRE = [1, 2, 3, 12, 24];

    /** El quadre d'amortització: què hi ha dins d'una quota i quant queda per tornar després de pagar-la. */
    function quadre(clau) {
        const cents = x => Format.arrodoneix(x, 2);
        const linies = [];
        let queda = model.valor('capital');
        for (let mes = 1; mes <= MESOS_DEL_QUADRE.at(-1); mes++) {
            const interessos = cents((queda * model.valor(`tin${clau}`)) / 1200);
            const capital = cents(model.valor(`quota${clau}`) - interessos);
            queda = cents(queda - capital);
            const [a, b, c] = [interessos, capital, queda].map(euros);
            const que = `De la quota del mes ${mes}, ${a} € són interessos i ${b} € són diners que tornes. Encara en deus ${c} €.`;
            if (MESOS_DEL_QUADRE.includes(mes)) linies.push([`Mes ${mes}`, a, b, c, { que }]);
        }
        return linies;
    }

    /**
     * El full d'un banc. `anunci`, `carta` i `extra` són les zones on cada banc diu el que vol ({ que, cos }).
     * Amb `inverteix`, el formulari va a l'esquerra: així, amb els dos fulls de costat, les caselles queden juntes.
     */
    function full({ clau, nom, marca, codi, anunci, carta, extra, seu, telefon, web, anticipat, demora, inverteix }) {
        const formulari = [
            {
                id: `producte${clau}`,
                estil: 'producte',
                titol: '2. Característiques del crèdit',
                que: 'Quants diners et deixen, durant quant de temps i quant hauràs pagat al final.',
                cal: 'sempre',
                cos: [
                    files(
                        [
                            'Tipus de crèdit',
                            'Préstec personal',
                            {
                                que: 'Et deixen els diners perquè confien que els tornaràs. Si no paguessis, podrien anar contra el teu sou o els teus béns.',
                                cal: '',
                            },
                        ],
                        ['Import total del crèdit', '{capital}'],
                        ['Durada del contracte', `{mesos${clau}}`],
                        ['Quota de cada mes', `{quota${clau}}`],
                        ['Suma de totes les quotes', `{quotes${clau}}`, { cal: '' }],
                        ['Import total degut', `{total${clau}}`, { classe: 'cap' }]
                    ),
                    text('petita', 'L’import total degut és la suma de les quotes i de la comissió d’obertura.'),
                ],
            },
            {
                id: `despeses${clau}`,
                estil: 'despeses',
                titol: '3. Costos del crèdit',
                que: 'Què et costa que et deixin els diners. La TAE ho resumeix tot en un sol nombre.',
                cos: [
                    files(
                        ['Tipus deutor fix (TIN)', `{tin${clau}}`],
                        ['Interessos, en total', `{interessos${clau}}`],
                        [`Comissió d’obertura, {pctComissio${clau}}`, `{comissio${clau}}`],
                        ['Cost total del crèdit', `{cost${clau}}`],
                        ['Taxa anual equivalent (TAE)', `{tae${clau}}`, { classe: 'cap', cal: 'sempre' }],
                        [
                            'Assegurança obligatòria',
                            'No',
                            {
                                que: 'Vol dir que et donen el préstec encara que no contractis cap assegurança. Si te n’ofereixen una, pots dir que no.',
                            },
                        ],
                        [
                            'Si et retardes',
                            demora,
                            {
                                id: `demora${clau}`,
                                que: 'El que et cobren si no pagues una quota quan toca. Mentre dura el retard, l’interès puja 2 punts.',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `quadre${clau}`,
                estil: 'quadre',
                titol: 'Quadre d’amortització (€)',
                que: 'Què hi ha dins de cada quota: els interessos del mes i un tros dels diners que deus. Com que cada mes deus menys, també pagues menys interessos.',
                cal: 'no',
                cos: [
                    { tipus: 'taula', files: [['Interessos', 'Capital', 'Queda'], ...quadre(clau)] },
                    text('petita', 'El quadre complet, mes a mes, és a l’annex del contracte.'),
                ],
            },
        ];
        const resta = [
            { id: `carta${clau}`, estil: 'carta', nom: 'La carta del banc', cal: 'no', ...carta },
            {
                id: `prestador${clau}`,
                estil: 'prestador',
                titol: '1. Identitat del prestador',
                que: 'Qui et deixa els diners i com pots parlar-hi.',
                cal: 'gestions',
                cos: [
                    files(
                        [
                            'Prestador',
                            `${nom}, SA`,
                            {
                                que: 'L’empresa que et deixa els diners. Si no la coneixes, mira si és al registre del Banc d’Espanya: hi ha tots els bancs que poden treballar aquí.',
                            },
                        ],
                        [
                            'NIF',
                            'A-00000000',
                            { que: 'El número que identifica l’empresa, com el DNI d’una persona.', cal: 'no' },
                        ],
                        ['Adreça', seu, { que: 'La seu del banc.', cal: 'no' }],
                        ['Telèfon', telefon, { que: 'Per fer preguntes abans de signar.' }],
                        ['Web', web, { que: 'El web del banc. Aquest és inventat.', cal: 'no' }],
                        [
                            'Intermediari',
                            'No n’hi ha',
                            {
                                que: 'Seria algú que et busca un préstec i cobra per fer-ho. Aquí no n’hi ha: parles directament amb el banc.',
                                cal: 'no',
                            },
                        ]
                    ),
                ],
            },
            {
                id: `drets${clau}`,
                estil: 'drets',
                titol: '4. Altres drets',
                que: 'El que pots fer abans i després de signar.',
                cal: 'gestions',
                cos: [
                    files(
                        [
                            'Dret de desistiment',
                            '14 dies',
                            {
                                id: `desistiment${clau}`,
                                que: 'Els dies que tens per fer-te enrere després de signar, sense donar cap explicació. Hauràs de tornar els diners i els interessos d’aquells dies.',
                            },
                        ],
                        [
                            'Devolució anticipada',
                            anticipat,
                            {
                                id: `anticipat${clau}`,
                                que: 'Pots tornar els diners abans d’hora i estalviar-te els interessos que falten. Aquí diu si et cobren per fer-ho.',
                            },
                        ],
                        [
                            'Còpia del contracte',
                            'Sí, gratis',
                            { que: 'Pots demanar-la abans de signar i llegir-te-la a casa amb calma.' },
                        ],
                        [
                            'Consulta a fitxers de morosos',
                            'Sí',
                            {
                                que: 'Abans de deixar-te els diners, el banc mira si surts en una llista de gent que té deutes pendents.',
                                cal: 'no',
                            },
                        ],
                        [
                            'Validesa de l’oferta',
                            '30 dies',
                            { que: 'Fins llavors, el banc no pot canviar les condicions. Tens temps de comparar.' },
                        ]
                    ),
                ],
            },
            {
                id: `signatura${clau}`,
                estil: 'signatura',
                nom: 'Lloc per signar',
                que: 'Signar aquí només vol dir que t’han donat aquest paper, no que acceptis el préstec. El contracte és un altre document.',
                cos: ['He rebut aquesta informació.', text('petita', 'Data i signatura')],
            },
            { id: `extra${clau}`, ...extra },
        ];

        return {
            nom,
            marca,
            franges: [
                [
                    [
                        {
                            id: `cap${clau}`,
                            estil: 'membret',
                            nom: 'El banc',
                            que: 'El nom del banc, el número de l’oferta i la data. Si el banc et digués que les condicions eren unes altres, aquest paper és la prova.',
                            cos: [
                                { tipus: 'marca', logo: marca, nom },
                                text('petita', `Oferta ${codi} · 9 de desembre de 2026`),
                            ],
                        },
                    ],
                ],
                [[{ id: `anunci${clau}`, estil: 'anunci', nom: 'L’anunci', ...anunci }]],
                [
                    [
                        {
                            id: `titol${clau}`,
                            estil: 'titol',
                            nom: 'El formulari europeu',
                            que: 'Tots els bancs de la Unió Europea te l’han de donar abans de signar, i tots amb les mateixes caselles. Per això serveix per comparar.',
                            cal: 'sempre',
                            cos: ['Informació normalitzada europea sobre el crèdit al consum'],
                        },
                    ],
                ],
                inverteix ? [formulari, resta] : [resta, formulari],
                [
                    [
                        {
                            id: `asterisc${clau}`,
                            estil: 'asterisc',
                            nom: 'La lletra petita de l’anunci',
                            que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: els mesos, la comissió, la TAE i el total.',
                            cos: [
                                `* Exemple per a {capital} a tornar en {mesos${clau}}: TIN {tin${clau}}, TAE {tae${clau}}, comissió d’obertura {comissio${clau}}, import total degut {total${clau}}. Oferta subjecta a l’aprovació del banc.`,
                            ],
                        },
                    ],
                    [{ ...peu(`peu${clau}`), que: 'Aquesta oferta no és de cap banc: és feta per aprendre.' }],
                ],
            ],
        };
    }

    return {
        descripcio:
            'Fotografia de dues ofertes de préstec de costat, damunt d’una taula: cada banc hi ha posat un anunci, una carta i un formulari ple de nombres.',
        cares: [
            full({
                clau: 'Boira',
                nom: 'Banc de Boira',
                marca: 'boira',
                codi: 'BB-2026-004821',
                seu: 'Pl. de la Broma, 3, Vilaexemple',
                telefon: '000 000 200',
                web: 'bancdeboira.example',
                anticipat: 'Sí, amb un 1 % de comissió',
                demora: 'TIN + 2 punts, i 35 € per avís',
                anunci: {
                    que: 'El que el banc vol que vegis primer: una quota petita. No és mentida, però l’asterisc avisa que falta una part.',
                    cos: [
                        { tipus: 'dibuix', nom: 'moto' },
                        text('crit', 'La moto que vols, ara mateix!'),
                        text('xifra', '{quotaBoira}'),
                        'al mes* i ja és teva',
                    ],
                },
                carta: {
                    que: '«Preaprovat» vol dir que el banc te’l vol vendre, no que et convingui. I el casc de regal no fa més barat el préstec.',
                    cos: [
                        'Benvolgut client,',
                        'Bones notícies! El teu préstec per a la moto ja està preaprovat. No cal que t’ho pensis gaire: signa aquesta setmana i estrena-la.',
                        text('regal', 'I de regal, un casc!'),
                        text('petita', 'Fins a exhaurir existències. Model i talla segons disponibilitat.'),
                    ],
                },
                extra: {
                    nom: 'Una assegurança opcional',
                    que: `No és obligatòria, i per això no surt a la TAE. Sembla poca cosa, però en ${model.text('mesosBoira')} serien ${euros(ASSEGURANCA * model.valor('mesosBoira'))} € més.`,
                    cos: [
                        text('casella', '☐ Sí, vull l’assegurança de pagaments!'),
                        `Tranquil·litat total per només ${euros(ASSEGURANCA)} € al mes.`,
                    ],
                },
            }),
            full({
                clau: 'Parc',
                nom: 'Banc del Parc',
                marca: 'parc',
                codi: '26/12/000937',
                seu: 'Pg. dels Plàtans, 8, Vilaexemple',
                telefon: '000 000 300',
                web: 'bancdelparc.example',
                anticipat: 'Sí, sense cap comissió',
                demora: 'TIN + 2 punts',
                inverteix: true,
                anunci: {
                    que: 'El que el banc vol que vegis primer: que no cobra comissió. La quota és més alta, però també hi diu quants anys són.',
                    cos: [
                        { tipus: 'dibuix', nom: 'arbres' },
                        text('crit', 'Zero comissions'),
                        text('xifra', '{quotaParc} al mes*'),
                        text('xifra', 'i en 3 anys has acabat.'),
                    ],
                },
                carta: {
                    que: 'Una carta més tranquil·la que la de l’altre banc. Però el que compta no és el to: són els nombres del formulari.',
                    cos: [
                        'Hola,',
                        'Aquí tens l’oferta que ens vas demanar per a la moto. Llegeix-la amb calma i compara-la amb d’altres.',
                        'Si tens cap dubte, passa per l’oficina i en parlem.',
                        text(
                            'petita',
                            'Pots demanar cita a l’app o per telèfon, de dilluns a divendres, de 8.30 a 14 h.'
                        ),
                    ],
                },
                extra: {
                    nom: 'Un codi per al mòbil',
                    que: 'Serviria per veure l’oferta al mòbil. És de mostra i no porta enlloc.',
                    cal: 'no',
                    cos: [
                        { tipus: 'qr' },
                        'Mira la teva oferta al mòbil, compara-la i, si vols, demana’n una altra amb uns altres mesos.',
                    ],
                },
            }),
        ],
    };
};
