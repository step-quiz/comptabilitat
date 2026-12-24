/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/rapid-paper.js
 * ROL: Els dos papers del mòbil, tal com arriben per correu electrònic, i què vol dir cada
 *      línia: el del préstec ràpid i el de pagar a terminis. Les dues empreses fan el
 *      formulari obligatori (js/documents/credits.js) amb les mateixes caselles i, al
 *      costat, el que volen dir elles. El disseny, les empreses, els codis i els textos són
 *      inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/rapid.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.rapid.paper = model => {
    const { files, taula, text } = Impres;
    const euros = x => Format.text(x, { unitat: '€' });
    const RES = euros(0);

    // La taula de preus de Préstec Llampec
    const DINERS = [100, 200, 300];
    const DIES = [7, 15, 30];
    const aTornar = (diners, dies) => euros(diners * (1 + (model.valor('interesDia') / 100) * dies));

    /** Les caselles obligatòries que omple cada empresa: [valor, opcions?], en l'ordre de les etiquetes. */
    const CASELLES = {
        producte: {
            titol: '2. Característiques del crèdit',
            que: 'Quants diners et deixen, quan els has de tornar i quant hauràs pagat al final.',
            cal: 'sempre',
            etiquetes: [
                'Tipus de crèdit',
                'Import total del crèdit',
                'Durada del contracte',
                'Pagaments',
                'Import total degut',
            ],
        },
        costos: {
            titol: '3. Costos del crèdit',
            que: 'Què et costa que et deixin els diners. La TAE ho resumeix tot en un sol nombre.',
            etiquetes: [
                'Tipus deutor (TIN)',
                'Interessos, en total',
                'Despeses de gestió',
                'Taxa anual equivalent (TAE)',
                'Si et retardes',
            ],
        },
    };
    const casella = (quina, clau, valors) => {
        const { etiquetes, ...zona } = CASELLES[quina];
        return {
            ...zona,
            id: quina + clau,
            estil: quina,
            cos: [files(...etiquetes.map((etiqueta, i) => [etiqueta, ...valors[i]]))],
        };
    };
    const TOTAL = { classe: 'cap' };
    const TAE = { classe: 'cap', cal: 'sempre' };

    /** El full d'una empresa. `annexos`: el que hi posa a sota del formulari; `extres`, a l'altra columna. */
    function full({ clau, producte, costos, registre, annexos, extres: [primera, ...altres], ...empresa }) {
        return Credits.full({
            clau,
            ...empresa,
            titol: Credits.EUROPEU,
            formulari: [
                casella('producte', clau, producte),
                casella('costos', clau, costos),
                Credits.drets({ clau, anticipat: 'Sí, sense cap comissió' }),
                ...annexos,
            ],
            resta: [
                primera,
                Credits.prestador({ clau, titol: '1. Identitat del prestador', registre, ...empresa }),
                ...altres,
            ],
        });
    }

    const llampec = full({
        clau: 'Rapid',
        nom: 'Préstec Llampec',
        marca: 'llampec',
        codi: 'PL-26-118204',
        seu: 'C. del Tro, 10, Vilaexemple',
        telefon: '000 000 700',
        web: 'prestecllampec.example',
        membret: {
            nom: 'L’empresa',
            que: 'El nom de l’empresa, el número de l’oferta i la data. No és un banc: només es dedica a deixar diners per uns quants dies.',
        },
        registre:
            'No és un banc. Quan es va fer aquest paper, encara no calia cap permís del Banc d’Espanya per deixar diners així. A partir del 2027, sí.',
        anunci: {
            que: 'El que l’empresa vol que vegis primer: que és ràpid i fàcil. El que costa és més avall, en lletra normal.',
            cos: [
                { tipus: 'dibuix', nom: 'llampec' },
                text('crit', 'Diners en 10 minuts!'),
                text('xifra', '{capital}'),
                'al teu compte, sense papers*',
            ],
        },
        producte: [
            ['D’un sol pagament', { que: 'No hi ha quotes: el dia que toca, ho has de tornar tot de cop.', cal: '' }],
            ['{capital}'],
            ['{dies}'],
            [
                '1, el 8/1/2027',
                {
                    id: 'pagamentsRapid',
                    que: 'Aquell dia et cobraran {tornar} de la targeta. Si no hi són, comencen els recàrrecs.',
                },
            ],
            ['{tornar}', TOTAL],
        ],
        costos: [
            ['{tinRapid}'],
            ['{interessos}'],
            [
                RES,
                {
                    id: 'gestioRapid',
                    que: 'Aquí no en cobren: el que fa car aquest préstec són els interessos.',
                    cal: '',
                },
            ],
            ['{taeRapid}', TAE],
            [
                '30 € i un 1 % cada dia',
                {
                    id: 'retardRapid',
                    que: 'El primer dia de retard, 30 €. I cada dia que passa, un 1 % dels diners que et van deixar: 3 € més.',
                },
            ],
        ],
        annexos: [
            {
                id: 'retard',
                titol: 'Si no el pots tornar a temps',
                que: 'El que passa si aquell dia no tens els diners. És quan aquests préstecs surten més cars.',
                cal: 'sempre',
                cos: [
                    files(
                        ['Pròrroga de 30 dies', '{prorroga}'],
                        [
                            'Si no pagues',
                            'Fitxer de morosos',
                            {
                                id: 'morosos',
                                que: 'T’apunten en una llista de gent que deu diners. Mentre hi surtis, et pot costar que et donin una targeta, un altre préstec o un contracte de telèfon.',
                            },
                        ]
                    ),
                ],
            },
            {
                id: 'codiSms',
                estil: 'opcio',
                nom: 'El codi per signar',
                que: 'Escriure aquest codi al web és signar el contracte. A partir d’aquell moment, ja deus els diners.',
                cal: 'sempre',
                cos: [text('casella', 'El teu codi: 0000'), 'Escriu-lo al web i els diners ja venen de camí.'],
            },
        ],
        extres: [
            {
                id: 'cartaRapid',
                estil: 'carta',
                nom: 'La carta de l’empresa',
                que: 'El primer préstec el fan sense interessos perquè en demanis un altre. Aquest ja és el segon, i es paga. I cada vegada te’n deixen més.',
                cos: [
                    'Hola una altra vegada!',
                    'El teu primer préstec, sense interessos, el vas tornar el dia que tocava. Moltes gràcies! Per això, ara te’n podem deixar fins a 600 €.',
                    text('regal', 'I aquest ja el tens aprovat!'),
                    text('petita', 'A partir del segon préstec s’apliquen els interessos d’aquesta oferta.'),
                ],
            },
            {
                id: 'calcul',
                titol: 'Com es calculen els interessos',
                que: 'Es compten dia a dia: com més trigues a tornar els diners, més en pagues.',
                cos: [
                    files(
                        ['{interesDia} de {capital}, cada dia', '{preuDia}'],
                        ['{preuDia} × {dies}', '{interessos}', TOTAL]
                    ),
                ],
            },
            {
                id: 'preus',
                titol: 'Quant has de tornar, amb els interessos',
                que: 'Trobes els diners a l’esquerra i els dies a dalt. El doble de diners o el doble de dies són el doble d’interessos.',
                cal: '',
                cos: [
                    taula(
                        DIES.map(dies => `${dies} dies`),
                        ...DINERS.map(diners => [
                            Format.text(diners, { unitat: '€', decimals: 0 }),
                            ...DIES.map(dies => aTornar(diners, dies)),
                        ])
                    ),
                ],
            },
            {
                id: 'mobilRapid',
                estil: 'mobil',
                nom: 'Un codi per al mòbil',
                que: 'Serviria per baixar-te l’app. És de mostra i no porta enlloc.',
                cal: 'no',
                cos: [{ tipus: 'qr' }, 'Baixa’t l’app: el pròxim préstec, amb un sol toc!'],
            },
        ],
        asterisc: {
            que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: els dies, quant has de tornar i la TAE.',
            text: '* Exemple: {capital} a tornar en {dies}, en un sol pagament de {tornar}. Interès, {interesDia} cada dia; TIN, {tinRapid}; TAE, {taeRapid}. El primer préstec no té interessos si es torna a temps.',
        },
    });

    const tres = full({
        clau: 'Terminis',
        nom: 'Tres i No Res',
        marca: 'tres',
        codi: '3NR-0052716',
        seu: 'Pl. de la Truita, 3, Vilaexemple',
        telefon: '000 000 800',
        web: 'tresinores.example',
        inverteix: true,
        membret: {
            nom: 'L’empresa',
            que: 'El nom de l’empresa, el número de l’oferta i la data. No és la botiga on compres el mòbil: és qui l’hi paga.',
        },
        registre: 'L’empresa que paga el mòbil a la botiga. És a ella, i no a la botiga, a qui deus els terminis.',
        anunci: {
            que: 'El que l’empresa vol que vegis primer: que no hi ha interessos. És veritat, però l’asterisc avisa que hi ha despeses.',
            cos: [
                { tipus: 'dibuix', nom: 'monedes' },
                text('crit', 'Emporta-te’l avui, en un tres i no res!'),
                text('xifra', '3 × {termini}'),
                '0 % d’interessos*',
            ],
        },
        producte: [
            [
                'Compra a terminis',
                {
                    que: 'T’emportes el mòbil avui i el vas pagant. Als papers, això també és un crèdit.',
                    cal: '',
                },
            ],
            [
                '{preu}',
                { id: 'creditTerminis', que: 'El que val el mòbil. L’empresa ho paga a la botiga, i tu li ho tornes.' },
            ],
            ['{diesTerminis}'],
            [
                '3, un cada 30 dies',
                {
                    id: 'pagamentsTerminis',
                    que: 'Es cobren sols, de la targeta amb què has pagat avui.',
                },
            ],
            ['{totalTerminis}', TOTAL],
        ],
        costos: [
            ['{tinTerminis}'],
            ['{interessosTerminis}'],
            ['{gestio}'],
            ['{taeTerminis}', TAE],
            [
                '15 € per termini',
                {
                    id: 'retardTerminis',
                    que: 'El que et cobren cada vegada que un termini no es pot cobrar. S’afegeix al termini següent. I si no pagues, també et poden apuntar en una llista de morosos.',
                },
            ],
        ],
        annexos: [
            {
                id: 'compra',
                titol: 'La teva compra',
                que: 'El que t’emportes i el que val si ho pagues ara mateix.',
                cos: [
                    files(
                        [
                            'Botiga',
                            'Telefonia Ring-ring',
                            {
                                que: 'Qui et ven el mòbil. Si surt defectuós, reclama a la botiga i avisa també l’empresa que cobra els terminis.',
                                cal: 'gestions',
                            },
                        ],
                        [
                            'Article',
                            'Telèfon mòbil',
                            { que: 'El que t’emportes avui, encara que no l’hagis acabat de pagar.', cal: 'no' },
                        ],
                        ['Preu al comptat', '{preu}']
                    ),
                ],
            },
        ],
        extres: [
            {
                id: 'calendari',
                titol: 'El teu calendari de pagaments',
                que: 'Quan et cobraran, i quant cada vegada.',
                cal: 'sempre',
                cos: [
                    taula(
                        ['Dia', 'Import'],
                        ['Avui', '9/12/2026', '{avui}'],
                        [
                            'Segon termini',
                            '8/1/2027',
                            '{termini:2}',
                            { id: 'termini2', que: 'El que pagaràs d’aquí a 30 dies. És la tercera part del preu.' },
                        ],
                        [
                            'Tercer termini',
                            '7/2/2027',
                            '{termini:2}',
                            { id: 'termini3', que: 'El que pagaràs d’aquí a 60 dies. Amb aquest, ja no deus res.' },
                        ],
                        ['Total', '3 pagaments', '{totalTerminis}', TOTAL]
                    ),
                ],
            },
            {
                id: 'saldo',
                estil: 'opcio',
                nom: 'Un anunci dins del paper',
                que: 'Aquests 700 € no són teus: és el que encara et deixarien deure. Amb unes quantes compres a terminis alhora, és fàcil perdre el compte.',
                cos: [
                    text('casella', 'Encara tens 700 € per gastar!'),
                    'Fes-los servir a més de 2.000 botigues. Pagues un terç avui i la resta, més endavant.',
                ],
            },
            Credits.signatura('Terminis'),
            {
                id: 'mobilTerminis',
                estil: 'mobil',
                nom: 'Un codi per al mòbil',
                que: 'Serviria per veure els terminis a l’app. És de mostra i no porta enlloc.',
                cal: 'no',
                cos: [{ tipus: 'qr' }, 'T’avisarem tres dies abans de cada termini. A l’app els veuràs tots.'],
            },
        ],
        asterisc: {
            que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: les despeses, la TAE i el total.',
            text: '* Exemple: compra de {preu} en 3 terminis de {termini}, el primer avui i els altres cada 30 dies. TIN, {tinTerminis}; despeses de gestió, {gestio}; TAE, {taeTerminis}; import total degut, {totalTerminis}.',
        },
    });

    return {
        descripcio:
            'Fotografia de dos papers damunt d’una taula, per comprar el mateix mòbil: un préstec ràpid i una compra a terminis. Tots dos tenen un anunci a dalt i, a sota, un formulari ple de nombres.',
        cares: [llampec, tres],
    };
};
