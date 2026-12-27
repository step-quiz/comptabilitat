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

    // La taula de preus de Xaloc
    const DINERS = [100, 200, 300];
    const DIES = [7, 15, 30];
    const aTornar = (diners, dies) => euros(diners * (1 + (model.valor('interesDia') / 100) * dies));

    /** Les caselles obligatòries que omple cada empresa: [valor, opcions?], en l'ordre de les etiquetes. */
    const CASELLES = {
        producte: {
            titol: '2. Característiques del crèdit',
            que: 'Aquí diu quants diners et deixen, quin dia els has de tornar, i quants diners hauràs pagat al final.',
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
            que: 'Aquí diu què et costa que et deixin els diners. La TAE ho resumeix tot en un sol nombre.',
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

    const xaloc = full({
        clau: 'Rapid',
        nom: 'Xaloc',
        marca: 'xaloc',
        codi: 'XA-26-118204',
        seu: 'C. del Comerç, 10, Vilaexemple',
        telefon: '000 000 700',
        web: 'xaloc.example',
        membret: {
            nom: 'L’empresa',
            que: 'Aquí hi ha el nom de l’empresa, el número de l’oferta i la data. No és un banc, sinó una empresa que només deixa diners durant uns quants dies.',
        },
        registre:
            'No és un banc. Quan es va fer aquest paper, encara no calia cap permís del Banc d’Espanya per deixar diners així. En canvi, a partir del 2027 sí que cal.',
        anunci: {
            que: 'És el que l’empresa vol que miris primer: que és ràpid i fàcil. El que et costa és més avall, amb lletres més petites.',
            cos: [
                { tipus: 'dibuix', nom: 'llampec' },
                text('crit', 'Diners en 10 minuts!'),
                text('xifra', '{capital}'),
                'al teu compte, sense papers*',
            ],
        },
        producte: [
            [
                'D’un sol pagament',
                { que: 'Vol dir que no hi ha quotes. El dia que toca, has de tornar tots els diners de cop.', cal: '' },
            ],
            ['{capital}'],
            ['{dies}'],
            [
                '1, el 8/1/2027',
                {
                    id: 'pagamentsRapid',
                    que: 'Aquell dia et cobraran {tornar} de la targeta. Si no tens aquests diners, hauràs de pagar recàrrecs.',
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
                    que: 'Aquesta empresa no et cobra despeses de gestió. El que fa car aquest préstec són els interessos.',
                    cal: '',
                },
            ],
            ['{taeRapid}', TAE],
            [
                '30 € i un 1 % cada dia',
                {
                    id: 'retardRapid',
                    que: 'El primer dia de retard, et cobren 30 €. A més, cada dia que passa et cobren un 1 % dels diners que et van deixar, que són 3 €.',
                },
            ],
        ],
        annexos: [
            {
                id: 'retard',
                titol: 'Si no el pots tornar a temps',
                que: 'Aquí diu què passa si aquell dia no tens els diners. És quan aquests préstecs et surten més cars.',
                cal: 'sempre',
                cos: [
                    files(
                        ['Pròrroga de 30 dies', '{prorroga}'],
                        [
                            'Si no pagues',
                            'Fitxer de morosos',
                            {
                                id: 'morosos',
                                que: 'T’apunten en una llista de gent que deu diners. Mentre surtis en aquesta llista, et pot costar que et donin una targeta, un altre préstec o un contracte de telèfon.',
                            },
                        ]
                    ),
                ],
            },
            {
                id: 'codiSms',
                estil: 'opcio',
                nom: 'El codi per signar',
                que: 'Si escrius aquest codi al web, ja has signat el contracte. A partir d’aquell moment, ja deus els diners.',
                cal: 'sempre',
                cos: [text('casella', 'El teu codi: 0000'), 'Escriu-lo al web i els diners ja venen de camí.'],
            },
        ],
        extres: [
            {
                id: 'cartaRapid',
                estil: 'carta',
                nom: 'La carta de l’empresa',
                que: 'El primer préstec no tenia interessos, perquè en demanessis un altre. Aquest ja és el segon, i l’has de pagar. A més, cada vegada et deixen més diners.',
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
                que: 'Els interessos es compten dia a dia. Per tant, com més dies trigues a tornar els diners, més interessos pagues.',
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
                que: 'Busca els diners a l’esquerra, i els dies a dalt. Si demanes el doble de diners, o els tens el doble de dies, pagues el doble d’interessos.',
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
                que: 'En un paper de veritat, aquest codi serviria per baixar-te l’app. Aquest codi és de mostra, i no et porta enlloc.',
                cal: 'no',
                cos: [{ tipus: 'qr' }, 'Baixa’t l’app: el pròxim préstec, amb un sol toc!'],
            },
        ],
        asterisc: {
            que: 'L’asterisc de l’anunci et porta fins aquí. Aquí hi ha el que l’anunci no diu amb lletres grosses: els dies, quants diners has de tornar i la TAE.',
            text: '* Exemple: {capital} a tornar en {dies}, en un sol pagament de {tornar}. Interès, {interesDia} cada dia; TIN, {tinRapid}; TAE, {taeRapid}. El primer préstec no té interessos si es torna a temps.',
        },
    });

    const gregal = full({
        clau: 'Terminis',
        nom: 'Gregal Pay',
        marca: 'gregal',
        codi: 'GP-0052716',
        seu: 'Av. de l’Estació, 3, Vilaexemple',
        telefon: '000 000 800',
        web: 'gregalpay.example',
        inverteix: true,
        membret: {
            nom: 'L’empresa',
            que: 'Aquí hi ha el nom de l’empresa, el número de l’oferta i la data. No és la botiga on compres el mòbil, sinó l’empresa que paga el mòbil a la botiga.',
        },
        registre:
            'És l’empresa que paga el mòbil a la botiga. Per tant, deus els terminis a aquesta empresa, i no a la botiga.',
        anunci: {
            que: 'És el que l’empresa vol que miris primer: que no hi ha interessos. És veritat, però l’asterisc t’avisa que hi ha despeses.',
            cos: [
                { tipus: 'dibuix', nom: 'monedes' },
                text('crit', 'Emporta-te’l avui i paga’l a terminis'),
                text('xifra', '3 × {termini}'),
                '0 % d’interessos*',
            ],
        },
        producte: [
            [
                'Compra a terminis',
                {
                    que: 'Avui t’emportes el mòbil, i el vas pagant a poc a poc. Encara que no ho sembli, això també és un crèdit.',
                    cal: '',
                },
            ],
            [
                '{preu}',
                {
                    id: 'creditTerminis',
                    que: 'És el que val el mòbil. L’empresa paga aquests diners a la botiga, i tu els tornes a l’empresa.',
                },
            ],
            ['{diesTerminis}'],
            [
                '3, un cada 30 dies',
                {
                    id: 'pagamentsTerminis',
                    que: 'L’empresa et cobra els terminis automàticament, de la targeta amb què has pagat avui.',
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
                    que: 'És el que et cobren cada vegada que no poden cobrar un termini, i s’afegeix al termini següent. Si no pagues, també et poden apuntar en una llista de morosos.',
                },
            ],
        ],
        annexos: [
            {
                id: 'compra',
                titol: 'La teva compra',
                que: 'Aquí diu què has comprat, i quant val si ho pagues ara mateix.',
                cos: [
                    files(
                        [
                            'Botiga',
                            'Telefonia Vilaexemple',
                            {
                                que: 'És la botiga que et ven el mòbil. Si el mòbil no funciona bé, reclama a la botiga, i avisa també l’empresa que et cobra els terminis.',
                                cal: 'gestions',
                            },
                        ],
                        [
                            'Article',
                            'Telèfon mòbil',
                            { que: 'És el que t’emportes avui, encara que no ho hagis acabat de pagar.', cal: 'no' },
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
                que: 'Aquí diu quins dies et cobraran, i quants euros et cobraran cada dia.',
                cal: 'sempre',
                cos: [
                    taula(
                        ['Dia', 'Import'],
                        ['Avui', '9/12/2026', '{avui}'],
                        [
                            'Segon termini',
                            '8/1/2027',
                            '{termini:2}',
                            {
                                id: 'termini2',
                                que: 'És el que pagaràs d’aquí a 30 dies: una tercera part del preu del mòbil.',
                            },
                        ],
                        [
                            'Tercer termini',
                            '7/2/2027',
                            '{termini:2}',
                            {
                                id: 'termini3',
                                que: 'És el que pagaràs d’aquí a 60 dies. Quan paguis aquest termini, ja no deuràs res.',
                            },
                        ],
                        ['Total', '3 pagaments', '{totalTerminis}', TOTAL]
                    ),
                ],
            },
            {
                id: 'saldo',
                estil: 'opcio',
                nom: 'Un anunci dins del paper',
                que: 'Aquests 700 € no són teus, sinó els diners que l’empresa encara et deixaria. Si fas unes quantes compres a terminis al mateix temps, és fàcil perdre el compte.',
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
                que: 'En un paper de veritat, aquest codi serviria per veure els terminis a l’app. Aquest codi és de mostra, i no et porta enlloc.',
                cal: 'no',
                cos: [{ tipus: 'qr' }, 'T’avisarem tres dies abans de cada termini. A l’app els veuràs tots.'],
            },
        ],
        asterisc: {
            que: 'L’asterisc de l’anunci et porta fins aquí. Aquí hi ha el que l’anunci no diu amb lletres grosses: les despeses, la TAE i el total.',
            text: '* Exemple: compra de {preu} en 3 terminis de {termini}, el primer avui i els altres cada 30 dies. TIN, {tinTerminis}; despeses de gestió, {gestio}; TAE, {taeTerminis}; import total degut, {totalTerminis}.',
        },
    });

    return {
        descripcio:
            'Fotografia de dos papers damunt d’una taula, per comprar el mateix mòbil: un préstec ràpid i una compra a terminis. Tots dos tenen un anunci a dalt i, a sota, un formulari ple de nombres.',
        cares: [xaloc, gregal],
    };
};
