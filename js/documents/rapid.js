/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/rapid.js
 * ROL: Un mòbil de 300 € i dues maneres de tenir-lo avui sense tenir els diners: un préstec
 *      ràpid, que es torna de cop al cap de 30 dies, i pagar-lo en tres terminis «sense
 *      interessos», però amb despeses de gestió. Les empreses són inventades; els preus són
 *      com els de finals de 2026: els préstecs ràpids cobren un 1,1 % cada dia (uns 100 €
 *      per 300 € en un mes) i els terminis, entre un 1 i un 3 % del que es compra.
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.rapid = (() => {
    const COLUMNES = ['Préstec ràpid', 'A terminis'];
    const ALTRES_TERMINIS = { sabatilles: 30, auriculars: 25 }; // €/mes, d'unes altres compres

    const nodes = {
        // El préstec ràpid: els diners arriben de cop i, al cap d'un mes, se'n van de cop
        capital: {
            nom: 'Import total del crèdit',
            unitat: '€',
            decimals: 0,
            valor: 300,
            que: 'Els diners que et deixen. Els hauràs de tornar tots.',
        },
        dies: {
            nom: 'Durada del contracte',
            unitat: 'dies',
            valor: 30,
            que: 'Els dies que pots tenir els diners. Es paga per cada un: com més dies, més interessos.',
        },
        interesDia: {
            nom: 'Interès de cada dia',
            unitat: '%',
            decimals: 1,
            valor: 1.1,
            que: 'El que et cobren cada dia pels diners que et deixen. Sembla poc, però en 30 dies ja és un 33 %.',
        },
        preuDia: {
            nom: 'Interessos de cada dia',
            unitat: '€',
            op: 'percentatge',
            de: ['interesDia', 'capital'],
            que: 'El que et costa tenir els diners un dia més.',
        },
        diesAny: { nom: 'Dies d’un any', unitat: 'dies', valor: 365 },
        tinRapid: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            op: 'producte',
            de: ['interesDia', 'diesAny'],
            que: 'L’interès de cada dia, multiplicat pels dies d’un any. La TAE és molt més alta perquè compta que els interessos, si no els pagues, també fan interessos.',
        },
        interessos: {
            nom: 'Interessos, en total',
            unitat: '€',
            op: 'producte',
            de: ['preuDia', 'dies'],
            que: 'El que pagues de més per tenir els diners ara.',
        },
        tornar: {
            nom: 'Import total degut',
            unitat: '€',
            op: 'suma',
            de: ['capital', 'interessos'],
            que: 'Tot el que has de tornar: els diners que et deixen i els interessos. És el nombre que has de comparar amb el de l’altre paper.',
        },
        taeRapid: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'taeDeCop',
            de: ['capital', 'tornar', 'dies'],
            que: 'El que pagaries si el deute anés creixent així durant tot un any. No és cap errada: quan es va fer aquest paper, encara no hi havia cap límit legal. Comença el 25 de febrer de 2027.',
        },
        interessosAny: {
            nom: 'Interessos de tot un any, a aquesta TAE',
            unitat: '€',
            op: 'percentatge',
            de: ['taeRapid', 'capital'],
        },
        unAny: { nom: 'El deute al cap d’un any', unitat: '€', op: 'suma', de: ['capital', 'interessosAny'] },
        diesProrroga: { nom: 'Dies de la pròrroga', unitat: 'dies', valor: 30 },
        prorroga: {
            nom: 'Pròrroga de 30 dies',
            unitat: '€',
            op: 'producte',
            de: ['preuDia', 'diesProrroga'],
            que: 'El que pagues per tornar els diners 30 dies més tard. Són només interessos: els {capital} els continues devent tots.',
        },
        ambProrroga: { nom: 'Pagat en dos mesos', unitat: '€', op: 'suma', de: ['tornar', 'prorroga'] },

        // A terminis: el primer es paga avui i els altres dos, un cada 30 dies
        preu: {
            nom: 'Preu al comptat',
            unitat: '€',
            decimals: 0,
            valor: 300,
            que: 'El que val el mòbil si el pagues ara mateix.',
        },
        terminis: { nom: 'Nombre de terminis', unitat: 'terminis', valor: 3 },
        termini: {
            nom: 'Import de cada termini',
            unitat: '€',
            decimals: 0,
            op: 'quocient',
            de: ['preu', 'terminis'],
            que: 'Una tercera part del preu del mòbil.',
        },
        gestio: {
            nom: 'Despeses de gestió',
            unitat: '€',
            valor: 4.5,
            que: 'El que et cobren per deixar-te pagar a terminis. No en diuen interessos, però també són diners que pagues de més.',
        },
        avui: {
            nom: 'El que pagues avui',
            unitat: '€',
            op: 'suma',
            de: ['termini', 'gestio'],
            que: 'El primer termini i les despeses de gestió, junts.',
        },
        totalTerminis: {
            nom: 'Import total degut',
            unitat: '€',
            op: 'suma',
            de: ['avui', 'termini', 'termini'],
            que: 'Tot el que hauràs pagat pel mòbil quan s’acabin els terminis. És el nombre que has de comparar amb el de l’altre paper.',
        },
        diesTerminis: {
            nom: 'Durada del contracte',
            unitat: 'dies',
            valor: 60,
            que: 'Els dies que passen des d’avui, quan pagues el primer termini, fins a l’últim.',
        },
        mesosTerminis: { nom: 'Mesos que falten per acabar', unitat: 'mesos', valor: 2 },
        tinTerminis: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            decimals: 0,
            valor: 0,
            que: 'És zero: no et cobren interessos. Però mira les despeses de gestió, dues línies més avall.',
        },
        interessosTerminis: {
            nom: 'Interessos, en total',
            unitat: '€',
            valor: 0,
            que: 'Cap. El que cobra l’empresa són les despeses de gestió.',
        },
        taeTerminis: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'tae',
            de: ['preu', 'avui', 'termini', 'mesosTerminis'],
            que: 'El preu de pagar a terminis, com si durés tot un any. No és zero perquè també hi compten les despeses de gestió.',
        },

        // El mateix mòbil, de tres maneres més. El banc i la targeta són els d'uns altres papers
        esperant: { nom: 'Esperar i estalviar', unitat: '€', valor: 0 },
        tinBanc: { nom: 'TIN d’un banc', unitat: '%', valor: 7.25 },
        quotaBanc: { nom: 'Quota d’un banc', unitat: '€', op: 'quota', de: ['preu', 'tinBanc', 'terminis'] },
        totalBanc: { nom: 'Total amb un banc', unitat: '€', op: 'producte', de: ['quotaBanc', 'terminis'] },
        ambBanc: { nom: 'El que costa amb un banc', unitat: '€', op: 'resta', de: ['totalBanc', 'preu'] },
        tinTargeta: { nom: 'TIN d’una targeta', unitat: '%', valor: 19.92 },
        quotaTargeta: { nom: 'Quota d’una targeta', unitat: '€', decimals: 0, valor: 40 },
        totalTargeta: {
            nom: 'Total amb una targeta',
            unitat: '€',
            op: 'totalFinsAcabar',
            de: ['preu', 'tinTargeta', 'quotaTargeta'],
        },
        ambTargeta: { nom: 'El que costa amb una targeta', unitat: '€', op: 'resta', de: ['totalTargeta', 'preu'] },
    };

    /** Els dos papers, a la pissarra i de costat. */
    const apunts = {
        columnes: COLUMNES,
        files: [
            ['Pagues de més', 'interessos', 'gestio'],
            ['TAE', 'taeRapid', 'taeTerminis'],
        ],
    };

    const investiga = {
        obre: {
            titol: 'Vols un mòbil i no tens els diners',
            text: 'Val {preu}. Una empresa te’ls deixa en 10 minuts; una altra te’l deixa pagar en tres terminis. En {passos} preguntes sabràs quant et costa cada manera.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'A primera vista, què faries?',
                vota: ['Demanar el préstec ràpid', 'Pagar-lo a terminis', 'Esperar-me i estalviar'],
                mira: 'tot',
                perque: 'D’acord. Ara mirarem els dos papers de prop i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'Préstec Llampec et deixa {capital}. Quant li has de tornar?',
                toca: ['tornar'],
                mira: 'producteRapid',
                pista: 'Són els diners que et deixa i els interessos, tot junt.',
                perque: 'Has de tornar {tornar}: {interessos} més del que et deixa. És gairebé una tercera part, i només per un mes.',
                blau: ['capital'],
            },
            {
                text: 'Quants dies tens per tornar-los?',
                toca: ['dies'],
                mira: 'producteRapid',
                pista: 'Busca quant dura el contracte.',
                perque: 'Tens {dies}, i els has de tornar tots de cop. Si avui no tens {capital}, d’aquí a un mes n’hauràs de tenir {tornar}.',
                blau: ['tornar'],
            },
            {
                text: 'Passen els {dies} i no els tens. Quant et cobren per esperar-se un mes més?',
                toca: ['prorroga'],
                mira: 'retard',
                pista: 'De donar-te més temps se’n diu «pròrroga».',
                perque: 'Són {prorroga}, i encara deus els {tornar}. En dos mesos hauries pagat {ambProrroga} per un mòbil de {preu}.',
            },
            {
                text: 'Ara, l’altre paper. Quant hauràs pagat pel mòbil quan s’acabin els terminis?',
                toca: ['totalTerminis'],
                mira: 'producteTerminis',
                pista: 'És una mica més del que val el mòbil.',
                perque: 'Hauràs pagat {totalTerminis}, i el mòbil en val {preu}. Però l’anunci diu «0 % d’interessos»…',
                blau: ['preu'],
            },
            {
                text: 'Si no hi ha interessos, què et cobren de més?',
                toca: ['gestio'],
                mira: 'costosTerminis',
                pista: 'En diuen d’una altra manera.',
                perque: 'Les despeses de gestió: {gestio}. No en diuen interessos, però també és el que et costa no pagar-ho tot avui.',
            },
            {
                text: 'La TAE serveix per comparar préstecs. Quina és la del préstec ràpid?',
                toca: ['taeRapid'],
                mira: 'costosRapid',
                pista: 'TAE vol dir «taxa anual equivalent».',
                perque: 'No és cap errada. Si el deute anés creixent així tot un any, {capital} es convertirien en {unAny}. La TAE dels terminis és del {taeTerminis}.',
            },
        ],
        final: {
            titol: 'El mateix mòbil: {tornar} o {totalTerminis}',
            text: {
                'Demanar el préstec ràpid':
                    'És la manera més cara. Si pots esperar, guarda {termini} cada mes i d’aquí a tres te’l compres sense pagar res de més.',
                'Pagar-lo a terminis':
                    'Dels dos papers, és el més barat. Si pots esperar, guarda {termini} cada mes i d’aquí a tres te’l compres sense pagar res de més.',
                'Esperar-me i estalviar':
                    'És l’única que no costa res: {termini} cada mes, durant tres mesos. Si no pots esperar, a terminis surt molt més barat.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'interessos',
                mira: 'calcul',
                pista: 'Multiplica el que pagues cada dia pels dies que tens els diners.',
            },
            {
                text: 'El primer préstec és sense interessos. Per què deu ser?',
                tria: [
                    'Perquè en demanis un altre, que ja es paga',
                    'Perquè la llei no deixa cobrar el primer',
                    'Perquè és tan petit que no val la pena',
                ],
                mira: 'cartaRapid',
                pista: 'Si només en demanessis un, què hi guanyaria?',
                perque: 'És com una mostra gratuïta. Aquest ja és el segon, i et costa {interessos}.',
            },
            {
                falta: 'totalTerminis',
                mira: 'calendari',
                pista: 'Suma els tres pagaments.',
            },
            {
                text: 'L’anunci diu «0 %», però la TAE és del {taeTerminis}. Com pot ser?',
                tria: [
                    'La TAE també compta les despeses de gestió',
                    'El 0 % només val per al primer termini',
                    'Un dels dos nombres està malament',
                ],
                mira: 'costosTerminis',
                pista: 'Què et cobren, a més del preu del mòbil?',
                perque: 'I {gestio} per dos mesos no semblen res, però en tot un any serien com un {taeTerminis}.',
                groc: ['taeTerminis'],
                blau: ['gestio'],
            },
            {
                text: `Ja pagues a terminis unes sabatilles (${ALTRES_TERMINIS.sabatilles} € cada mes) i uns auriculars (${ALTRES_TERMINIS.auriculars} €). Si hi afegeixes el mòbil, quant pagaràs el mes que ve?`,
                escriu: m => m.valor('termini') + ALTRES_TERMINIS.sabatilles + ALTRES_TERMINIS.auriculars,
                unitat: '€',
                mira: 'calendari',
                pista: 'Del mòbil, el mes que ve et toca el segon termini.',
                perque: 'Són {resposta}. Cada compra, sola, sembla petita: per això costa adonar-se de tot el que deus.',
                blau: ['termini'],
            },
            {
                text: 'Un dels terminis no es pot cobrar perquè no hi ha prou diners al compte. Què et costa?',
                toca: ['retardTerminis'],
                mira: 'full2',
                pista: 'Busca què passa «si et retardes».',
                perque: 'Et costa 15 €, i encara deus el termini. És més del triple que les despeses de gestió.',
            },
            {
                text: 'Un altre anunci: «Et deixem 50 € i, al cap de 15 dies, en tornes 65». És més car?',
                tria: ['Sí: és un 30 % en la meitat de dies', 'No: només són 15 €', 'No: un 30 % és menys que un 33 %'],
                mira: 'calcul',
                pista: '15 € són un 30 % de 50 €. I els dies?',
                perque: 'Préstec Llampec cobra un 33 % per {dies}. Aquí, en {dies}, serien dues vegades el 30 %: gairebé el doble.',
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si et deixen diners de pressa, mira quant n’has de tornar i quin dia. Si pagues a terminis, suma’ls tots, també els de les altres compres.',
        },
    };

    // ── «I si…?»: es mou un nombre i es torna a comparar ───────────────────
    const enTotal = [{ id: 'tornar', nom: 'Pagues, en total' }];
    const delsInteressos = [{ id: 'interessos', nom: 'Interessos' }];
    const mouDies = (nom, opcions) => ({
        nom,
        unitat: 'dies',
        inici: m => m.valor('dies'),
        canvia: dies => ({ dies }),
        ...opcions,
    });
    const prova = {
        nom: 'I si trigues més?',
        capcalera: {
            logo: 'llampec',
            emissor: 'Préstec Llampec i Tres i No Res',
            titol: 'Els dos papers, passats a net',
            detall: 'El mateix mòbil, pagat de dues maneres',
        },
        full: [
            {
                tipus: 'parts',
                id: 'dibuixParts',
                titol: 'Quant acabes pagant',
                columnes: COLUMNES,
                barres: [
                    { nom: COLUMNES[0], parts: ['capital', 'interessos'] },
                    { nom: COLUMNES[1], parts: ['preu', 'interessosTerminis', 'gestio'] },
                ],
                files: [
                    { nom: 'El mòbil', nombres: ['capital', 'preu'] },
                    { nom: 'Interessos', nombres: ['interessos', 'interessosTerminis'] },
                    { nom: 'Despeses', nombres: [null, 'gestio'] },
                    { nom: 'Total', nombres: ['tornar', 'totalTerminis'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'El préstec ràpid',
                files: [
                    { nom: 'Dies que tens els diners', nombres: ['dies'] },
                    { nom: 'Interès de cada dia', nombres: ['interesDia'] },
                    { nom: 'Cada dia pagues', nombres: ['preuDia'] },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Els terminis',
                files: [
                    { nom: 'Avui', nombres: ['avui'] },
                    { nom: 'D’aquí a 30 dies', nombres: ['termini'] },
                    { nom: 'D’aquí a 60 dies', nombres: ['termini'] },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Cada 30 dies pagues una pròrroga. Fes que tot plegat et costi més del doble que el mòbil.',
                mou: mouDies('Dies que tens els diners', { min: 30, max: 360, pas: 30 }),
                fet: m => m.valor('tornar') > 2 * m.valor('preu'),
                fins: 120,
                resultats: enTotal,
                mira: 'dibuixParts',
                perque: 'En {dies} pagues {tornar}. Les pròrrogues no serveixen per tornar res: l’últim dia encara has de tenir els {capital}.',
            },
            {
                text: 'I al revés: quants dies podries tenir els diners perquè et sortís més barat que pagar a terminis?',
                mou: mouDies('Dies que tens els diners', { min: 1, max: 30, pas: 1 }),
                fet: m => m.valor('tornar') < m.valor('totalTerminis'),
                fins: 1,
                resultats: [{ id: 'interessos', nom: 'Pagues de més' }],
                mira: 'dibuixParts',
                perque: 'Només un. Cada dia et costa {preuDia}, i pagar a terminis, {gestio} en total.',
            },
            {
                text: 'El límit legal, a partir del 25 de febrer de 2027: un 6 % al mes, és a dir, un 0,2 % cada dia. Baixa-hi l’interès.',
                mou: {
                    nom: 'Interès de cada dia',
                    unitat: '%',
                    decimals: 1,
                    min: 0.1,
                    max: 1.5,
                    pas: 0.1,
                    inici: m => m.valor('interesDia'),
                    canvia: interesDia => ({ interesDia }),
                },
                fet: m => m.valor('interesDia') <= 0.2,
                fins: 0.2,
                resultats: delsInteressos,
                mira: 'dibuixParts',
                perque: 'Baixarien de {abans} a {interessos}. A part, podrien cobrar una comissió de 15 € com a molt.',
            },
        ],
        final: {
            titol: 'El mateix mòbil, de cinc maneres',
            text: 'És el que pagues de més per tenir-lo avui.',
            apunts: {
                columnes: ['De més'],
                files: [
                    ['Esperar i estalviar', 'esperant'],
                    ['Un banc, al 7,25 %', 'ambBanc'],
                    ['A terminis', 'gestio'],
                    ['La targeta, 40 € al mes', 'ambTargeta'],
                    ['El préstec ràpid', 'interessos'],
                ],
            },
        },
    };

    return { nom: 'Préstec ràpid o a terminis', grup: 'deutes', nodes, investiga, practica, prova };
})();
