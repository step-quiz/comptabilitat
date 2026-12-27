/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/credits.js
 * ROL: El que comparteixen els papers de qui et deixa diners (préstec, hipoteca,
 *      refinançament):
 *        nodes      els nombres d'un préstec que es torna amb quotes iguals
 *        full       el full d'una oferta: l'anunci a dalt, el formulari en dues columnes i
 *                   la lletra petita a baix
 *        consum     les caselles del formulari obligatori dels préstecs, la «Informació
 *                   normalitzada europea sobre el crèdit al consum»
 *        prestador, quadre, signatura   caselles que també té el de les hipoteques
 *        EUROPEU, prestador, drets      les del dels préstecs que no es tornen amb quotes iguals
 *        QUOTA, DEUTE, LLETRES          les fórmules dels préstecs, i què vol dir cada lletra
 *        llei                           la llei dels préstecs, com es cita: n'hi ha una de nova des del
 *                                       25 de gener de 2027, però els papers són del desembre del 2026
 *      Els formularis són iguals a tots els bancs (mateixes caselles, mateix ordre), i per
 *      això cada un es fa una sola vegada. El disseny i els textos són inventats.
 * DEPENDÈNCIES: js/motor/, js/documents/documents.js
 * ============================================================================
 */
'use strict';

const Credits = (() => {
    const { files, text, peu } = Impres;
    const euros = x => Format.numero(x, { unitat: '€' });

    const QUOTA = 'Q = {C · i}/{1 − (1 + i)^{−n}}';
    const DEUTE = 'D_{n} = C · (1 + i)^{n} − Q · {(1 + i)^{n} − 1}/{i}';
    const llei = article =>
        `Llei 16/2011, de contractes de crèdit al consum, ${article}: la que hi havia el desembre del 2026.`;
    const LLETRES =
        'Q és la quota; C són els diners que et deixen; n és el nombre de mesos, i la i és l’interès d’un mes.';

    /** `comissio`: el tant per cent que es paga el primer dia; `compara`: amb què s'ha de comparar el total. */
    const nodes = ({ clau, mesos, tin, comissio, compara }) => ({
        [`mesos${clau}`]: {
            nom: 'Durada del contracte',
            unitat: 'mesos',
            valor: mesos,
            que: 'Són els mesos que trigaràs a tornar els diners. Com més mesos, més interessos pagaràs.',
        },
        [`tin${clau}`]: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            valor: tin,
            que: 'És l’interès que et cobren cada any pels diners que encara deus. El TIN no compta les comissions. Per tant, si vols comparar ofertes, mira la TAE.',
        },
        [`pctComissio${clau}`]: { nom: 'Tant per cent de comissió', unitat: '%', valor: comissio },
        [`comissio${clau}`]: {
            nom: 'Comissió d’obertura',
            unitat: '€',
            op: 'percentatge',
            de: [`pctComissio${clau}`, 'capital'],
            que: 'És el que et cobren per obrir el préstec. Ho pagues tot de cop, el primer dia.',
        },
        [`quota${clau}`]: {
            nom: 'Quota de cada mes',
            unitat: '€',
            op: 'quota',
            de: ['capital', `tin${clau}`, `mesos${clau}`],
            que: 'És el que pagues cada mes: una part dels diners que et van deixar, i els interessos d’aquell mes.',
        },
        [`quotes${clau}`]: {
            nom: 'Suma de totes les quotes',
            unitat: '€',
            op: 'producte',
            de: [`quota${clau}`, `mesos${clau}`],
            que: 'És la suma de totes les quotes que hauràs pagat quan s’acabi el préstec.',
        },
        [`interessos${clau}`]: {
            nom: 'Interessos, en total',
            unitat: '€',
            op: 'resta',
            de: [`quotes${clau}`, 'capital'],
            que: 'És el que pagues de més, a canvi de tenir els diners ara.',
        },
        [`total${clau}`]: {
            nom: 'Import total degut',
            unitat: '€',
            op: 'suma',
            de: [`quotes${clau}`, `comissio${clau}`],
            que: `És tot el que hauràs pagat quan s’acabi el préstec. Compara aquest nombre ${compara}.`,
        },
        [`cost${clau}`]: {
            nom: 'Cost total del crèdit',
            unitat: '€',
            op: 'suma',
            de: [`interessos${clau}`, `comissio${clau}`],
            que: 'És el que et costa que et deixin els diners.',
        },
        [`tae${clau}`]: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'tae',
            de: ['capital', `comissio${clau}`, `quota${clau}`, `mesos${clau}`],
            que: 'És el preu del préstec en un any, comptant els interessos i també les comissions. Et serveix per comparar ofertes.',
        },
    });

    // ── Les caselles ───────────────────────────────────────────────────────
    /**
     * El quadre d'amortització: què hi ha dins de la quota de cada un d'aquests `mesos` i quant queda per
     * tornar després de pagar-la. `trams`: [{ tin, quota, fins }]; `fins`, l'últim mes d'aquella quota.
     */
    function quadre({ clau, titol, capital, trams, mesos, que, petita }) {
        const cents = x => Format.arrodoneix(x, 2);
        const linies = [];
        let queda = capital;
        for (let mes = 1; mes <= mesos.at(-1); mes++) {
            const { tin, quota } = trams.find(({ fins = Infinity }) => mes <= fins);
            const interessos = cents(Operacions.interessosMes.calcula(queda, tin));
            const torna = cents(quota - interessos);
            queda = cents(queda - torna);
            const [a, b, c] = [interessos, torna, queda].map(euros);
            const explica = `De la quota del mes ${mes}, ${a} € són interessos, i ${b} € són diners que tornes. Després de pagar aquesta quota, encara deus ${c} €.`;
            if (mesos.includes(mes)) linies.push([`Mes ${mes}`, a, b, c, { id: `mes${mes}${clau}`, que: explica }]);
        }
        return {
            id: `quadre${clau}`,
            estil: 'quadre',
            titol,
            que,
            cal: 'no',
            cos: [{ tipus: 'taula', files: [['Interessos', 'Capital', 'Queda'], ...linies] }, text('petita', petita)],
        };
    }

    /** `registre`: què s'ha de saber de l'empresa, si no és un banc. */
    const prestador = ({ clau, titol, nom, seu, telefon, web, registre }) => ({
        id: `prestador${clau}`,
        estil: 'prestador',
        titol,
        que: 'Aquí diu qui et deixa els diners, i com pots parlar amb aquesta empresa.',
        cal: 'gestions',
        cos: [
            files(
                [
                    'Prestador',
                    `${nom}, SA`,
                    {
                        que:
                            registre ??
                            'És l’empresa que et deixa els diners. Si no la coneixes, busca-la al registre del Banc d’Espanya, on hi ha tots els bancs que poden treballar aquí.',
                    },
                ],
                [
                    'NIF',
                    'A-00000000',
                    { que: 'És el número que identifica l’empresa, com si fos el DNI d’una persona.', cal: 'no' },
                ],
                ['Adreça', seu, { que: 'És l’adreça de la seu de l’empresa.', cal: 'no' }],
                ['Telèfon', telefon, { que: 'Truca a aquest telèfon si vols fer preguntes abans de signar.' }],
                ['Web', web, COMUNES.web],
                [
                    'Intermediari',
                    'No n’hi ha',
                    {
                        que: 'Un intermediari és algú que et busca un préstec, i que et cobra per fer-ho. En aquest cas no n’hi ha cap: tractes directament amb qui et deixa els diners.',
                        cal: 'no',
                    },
                ]
            ),
        ],
    });

    const signatura = clau => ({
        id: `signatura${clau}`,
        estil: 'signatura',
        nom: 'Lloc per signar',
        que: 'Si signes aquí, només dius que t’han donat aquest paper, i no que acceptes el préstec. El contracte és un altre document.',
        cos: ['He rebut aquesta informació.', text('petita', 'Data i signatura')],
    });

    /** El títol del formulari obligatori. */
    const EUROPEU = {
        nom: 'El formulari europeu',
        que: 'A la Unió Europea, tota empresa que deixa diners t’ha de donar aquest formulari abans de signar, i sempre amb les mateixes caselles. Per això et serveix per comparar ofertes.',
        cos: ['Informació normalitzada europea sobre el crèdit al consum'],
    };

    /** `anticipat`: què et cobren si pagues abans d'hora. */
    const drets = ({ clau, anticipat }) => ({
        id: `drets${clau}`,
        estil: 'drets',
        titol: '4. Altres drets',
        que: 'Aquí diu què pots fer abans de signar, i també després de signar.',
        cal: 'gestions',
        cos: [
            files(
                [
                    'Dret de desistiment',
                    '14 dies',
                    {
                        id: `desistiment${clau}`,
                        que: 'Són els dies que tens per fer-te enrere després de signar, sense donar cap explicació. Si ho fas, has de tornar els diners, i pagar els interessos d’aquells dies.',
                    },
                ],
                [
                    'Devolució anticipada',
                    anticipat,
                    {
                        id: `anticipat${clau}`,
                        que: 'Pots tornar els diners abans d’hora, i estalviar-te els interessos que falten. Aquí diu si et cobren alguna cosa per fer-ho.',
                    },
                ],
                [
                    'Còpia del contracte',
                    'Sí, gratis',
                    { que: 'Pots demanar una còpia del contracte abans de signar, i llegir-la a casa amb calma.' },
                ],
                [
                    'Consulta a fitxers de morosos',
                    'Sí',
                    {
                        id: `consulta${clau}`,
                        que: 'Abans de deixar-te els diners, l’empresa mira si surts en una llista de gent que té deutes pendents.',
                        cal: 'no',
                    },
                ],
                [
                    'Validesa de l’oferta',
                    '30 dies',
                    {
                        que: 'Durant aquests dies, no poden canviar les condicions. Per tant, tens temps de comparar aquesta oferta amb altres ofertes.',
                    },
                ]
            ),
        ],
    });

    /**
     * Les caselles del formulari dels préstecs, amb els nombres de `nodes`. `anticipat` i `demora`: què et
     * cobren si pagues abans d'hora o tard; `mesos`: els que surten al quadre; `aprova`: qui decideix.
     */
    const consum = (model, { clau, anticipat, demora, mesos, aprova = 'del banc', ...empresa }) => ({
        titol: EUROPEU,
        prestador: prestador({ clau, titol: '1. Identitat del prestador', ...empresa }),
        producte: {
            id: `producte${clau}`,
            estil: 'producte',
            titol: '2. Característiques del crèdit',
            que: 'Aquí diu quants diners et deixen, durant quant de temps has de pagar, i quants diners hauràs pagat al final.',
            cal: 'sempre',
            cos: [
                files(
                    [
                        'Tipus de crèdit',
                        'Préstec personal',
                        {
                            que: 'Vol dir que et deixen els diners perquè confien que els tornaràs. Si no paguessis, et podrien embargar una part del sou, o els teus béns.',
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
        despeses: {
            id: `despeses${clau}`,
            estil: 'despeses',
            titol: '3. Costos del crèdit',
            que: 'Aquí diu què et costa que et deixin els diners. La TAE ho resumeix tot en un sol nombre.',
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
                            que: 'Vol dir que et donen el préstec encara que no contractis cap assegurança. Per tant, si t’ofereixen una assegurança, pots dir que no.',
                        },
                    ],
                    [
                        'Si et retardes',
                        demora,
                        {
                            id: `demora${clau}`,
                            que: 'És el que et cobren si no pagues una quota el dia que toca. Mentre dura el retard, l’interès puja 2 punts.',
                        },
                    ]
                ),
            ],
        },
        drets: drets({ clau, anticipat }),
        quadre: quadre({
            clau,
            titol: 'Quadre d’amortització (€)',
            capital: model.valor('capital'),
            trams: [{ tin: model.valor(`tin${clau}`), quota: model.valor(`quota${clau}`) }],
            mesos,
            que: 'Aquí pots veure què hi ha dins de cada quota: els interessos del mes, i una part dels diners que deus. Com que cada mes deus menys diners, també pagues menys interessos.',
            petita: 'El quadre complet, mes a mes, és a l’annex del contracte.',
        }),
        signatura: signatura(clau),
        exemple: `* Exemple per a {capital} a tornar en {mesos${clau}}: TIN {tin${clau}}, TAE {tae${clau}}, comissió d’obertura {comissio${clau}}, import total degut {total${clau}}. Oferta subjecta a l’aprovació ${aprova}.`,
    });

    // ── El full ────────────────────────────────────────────────────────────
    /**
     * `anunci` i `titol`: les dues zones que ocupen tot l'ample ({ que, cos }); `formulari` i `resta`, les
     * zones de cada columna; `asterisc` ({ que, text }), on porta l'asterisc de l'anunci; `membret`, si no és
     * un banc, i `estil`, si el full no és un formulari. Amb `inverteix`, el formulari va a l'esquerra: així,
     * amb els dos fulls de costat, les caselles queden juntes. `full`: com se'n diu, si els dos són de la
     * mateixa empresa; si no, porta el nom de l'empresa («el Banc Garbí», «Xaloc»).
     */
    const full = ({ clau, estil = 'oferta', anunci, titol, formulari, resta, asterisc, inverteix, ...empresa }) => ({
        nom: empresa.full ?? empresa.nom.replace(/^Banc/, 'el Banc'),
        marca: empresa.marca,
        estil,
        franges: [
            [
                [
                    {
                        id: `cap${clau}`,
                        estil: 'membret',
                        nom: 'El banc',
                        que: 'Aquí hi ha el nom de l’empresa, el número de l’oferta i la data. Si algun dia et diuen que les condicions eren unes altres, aquest paper és la prova.',
                        cos: [
                            { tipus: 'marca', logo: empresa.marca, nom: empresa.nom },
                            text('petita', `Oferta ${empresa.codi} · 9 de desembre de 2026`),
                        ],
                        ...empresa.membret,
                    },
                ],
            ],
            [[{ id: `anunci${clau}`, estil: 'anunci', nom: 'L’anunci', ...anunci }]],
            [[{ id: `titol${clau}`, estil: 'titol', cal: 'sempre', ...titol }]],
            inverteix ? [formulari, resta] : [resta, formulari],
            [
                [
                    {
                        id: `asterisc${clau}`,
                        estil: 'asterisc',
                        nom: 'La lletra petita de l’anunci',
                        que: asterisc.que,
                        cos: [asterisc.text],
                    },
                ],
                [
                    {
                        ...peu(`peu${clau}`),
                        que: 'Aquesta oferta no és de cap empresa: l’hem inventada perquè aprenguis a llegir les ofertes de veritat.',
                    },
                ],
            ],
        ],
    });

    return { QUOTA, DEUTE, LLETRES, llei, nodes, consum, EUROPEU, prestador, drets, quadre, signatura, full };
})();
