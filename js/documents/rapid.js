/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/rapid.js
 * ROL: Un mòbil de 300 € i dues maneres de tenir-lo avui sense tenir els diners: un préstec
 *      ràpid, que es torna de cop al cap de 30 dies, i pagar-lo en tres terminis «sense
 *      interessos», però amb despeses de gestió. Les empreses són inventades; els preus són
 *      com els de finals de 2026: els préstecs ràpids cobren un 1,1 % cada dia (uns 100 €
 *      per 300 € en un mes) i els terminis, entre un 1 i un 3 % del que es compra.
 *      A Batxillerat, un deute que creix com una exponencial i què vol dir una TAE de quatre
 *      xifres; a la universitat, el risc, la llei d'ara i la que comença el febrer del 2027.
 * DEPENDÈNCIES: js/documents/documents.js, js/documents/credits.js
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
            que: 'Són els diners que et deixen. Els hauràs de tornar tots.',
        },
        dies: {
            nom: 'Durada del contracte',
            unitat: 'dies',
            valor: 30,
            que: 'Són els dies que pots tenir els diners. Cada dia pagues interessos. Per tant, com més dies tens els diners, més interessos pagues.',
        },
        interesDia: {
            nom: 'Interès de cada dia',
            unitat: '%',
            decimals: 1,
            valor: 1.1,
            que: 'És l’interès que et cobren cada dia pels diners que et deixen. Sembla poc, però en 30 dies ja és un 33 %.',
        },
        preuDia: {
            nom: 'Interessos de cada dia',
            unitat: '€',
            op: 'percentatge',
            de: ['interesDia', 'capital'],
            que: 'És el que et costa tenir els diners un dia més.',
        },
        diesAny: { nom: 'Dies d’un any', unitat: 'dies', valor: 365 },
        tinRapid: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            op: 'producte',
            de: ['interesDia', 'diesAny'],
            que: 'És l’interès de cada dia, multiplicat pels dies d’un any. En canvi, la TAE és molt més alta, perquè compta que els interessos que no pagues també fan interessos.',
        },
        interessos: {
            nom: 'Interessos, en total',
            unitat: '€',
            op: 'producte',
            de: ['preuDia', 'dies'],
            que: 'És el que pagues de més, a canvi de tenir els diners ara.',
        },
        tornar: {
            nom: 'Import total degut',
            unitat: '€',
            op: 'suma',
            de: ['capital', 'interessos'],
            que: 'És tot el que has de tornar: els diners que et deixen, i els interessos. Compara aquest total amb el total de l’altre paper.',
        },
        taeRapid: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'taeDeCop',
            de: ['capital', 'tornar', 'dies'],
            que: 'És l’interès que pagaries si el deute creixés així durant tot un any. No és cap errada: quan es va fer aquest paper, encara no hi havia cap límit legal. El límit comença el 25 de febrer de 2027.',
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
            que: 'És el que pagues per tornar els diners 30 dies més tard. Només pagues interessos: encara continues devent els {capital} que et van deixar.',
        },
        ambProrroga: { nom: 'Pagat en dos mesos', unitat: '€', op: 'suma', de: ['tornar', 'prorroga'] },

        // A terminis: el primer es paga avui i els altres dos, un cada 30 dies
        preu: {
            nom: 'Preu al comptat',
            unitat: '€',
            decimals: 0,
            valor: 300,
            que: 'És el que val el mòbil si el pagues ara mateix.',
        },
        terminis: { nom: 'Nombre de terminis', unitat: 'terminis', valor: 3 },
        termini: {
            nom: 'Import de cada termini',
            unitat: '€',
            decimals: 0,
            op: 'quocient',
            de: ['preu', 'terminis'],
            que: 'És una tercera part del preu del mòbil.',
        },
        gestio: {
            nom: 'Despeses de gestió',
            unitat: '€',
            valor: 4.5,
            que: 'És el que et cobren per deixar-te pagar a terminis. L’empresa no en diu «interessos», però també són diners que pagues de més.',
        },
        avui: {
            nom: 'El que pagues avui',
            unitat: '€',
            op: 'suma',
            de: ['termini', 'gestio'],
            que: 'És el que has de pagar avui: el primer termini, i les despeses de gestió.',
        },
        totalTerminis: {
            nom: 'Import total degut',
            unitat: '€',
            op: 'suma',
            de: ['avui', 'termini', 'termini'],
            que: 'És tot el que hauràs pagat pel mòbil quan s’acabin els terminis. Compara aquest total amb el total de l’altre paper.',
        },
        diesTerminis: {
            nom: 'Durada del contracte',
            unitat: 'dies',
            valor: 60,
            que: 'Són els dies que passen des d’avui, quan pagues el primer termini, fins al dia que pagues l’últim.',
        },
        mesosTerminis: { nom: 'Mesos que falten per acabar', unitat: 'mesos', valor: 2 },
        tinTerminis: {
            nom: 'TIN, tipus d’interès nominal',
            unitat: '%',
            decimals: 0,
            valor: 0,
            que: 'És un 0 %, perquè no et cobren interessos. Però mira les despeses de gestió, que són dues línies més avall.',
        },
        interessosTerminis: {
            nom: 'Interessos, en total',
            unitat: '€',
            valor: 0,
            que: 'No et cobren interessos. En canvi, l’empresa et cobra unes despeses de gestió.',
        },
        taeTerminis: {
            nom: 'TAE, taxa anual equivalent',
            unitat: '%',
            op: 'tae',
            de: ['preu', 'avui', 'termini', 'mesosTerminis'],
            que: 'És el preu de pagar a terminis, com si durés tot un any. No és un 0 %, perquè la TAE també compta les despeses de gestió.',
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

        // ── Un deute que no es paga: cada mes, un altre préstec per tornar el d'abans
        pctMes: opera('Interès d’un mes', '%', 'producte', ['interesDia', 'diesProrroga'], { decimals: 0 }),
        mesosDeute: { nom: 'Mesos sense pagar res', unitat: 'mesos', valor: 0 },
        acumulat: opera('Amb interessos sobre els interessos', '€', 'apuja', ['capital', 'pctMes', 'mesosDeute'], {
            decimals: 0,
        }),
        senseAcumular: opera(
            'Només sobre els diners del principi',
            '€',
            'recta',
            ['mesosDeute', 'prorroga', 'capital'],
            {
                decimals: 0,
            }
        ),
        pctProva: { nom: 'Un altre interès de cada mes', unitat: '%', decimals: 0, valor: 15 },
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        ambProva: opera('El que deuries al cap d’un any', '€', 'apuja', ['capital', 'pctProva', 'mesosAny'], {
            decimals: 0,
        }),
        dos: { nom: 'El doble', unitat: 'vegades', valor: 2 },
        doble: opera('El doble del que et deixen', '€', 'producte', ['dos', 'capital'], { decimals: 0 }),

        // ── Els clients que no tornen res ──────────────────────────────────
        cent: { nom: 'Tots els clients', unitat: '%', decimals: 0, valor: 100 },
        noTornen: { nom: 'Clients que no tornen res', unitat: '%', decimals: 0, valor: 0 },
        paguen: opera('Clients que ho tornen tot', '%', 'resta', ['cent', 'noTornen'], { decimals: 0 }),
        cobra: opera('El que cobra de mitjana', '€', 'percentatge', ['paguen', 'tornar']),
        guany: opera('El que hi guanya, de mitjana', '€', 'resta', ['cobra', 'capital']),
    };

    // ── Els mateixos càlculs, amb uns altres nombres ───────────────────────
    const { llei } = Credits;
    const { taeDeCop, quota } = Operacions;
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const sencer = x => Format.numero(x, {});
    const ANUNCI = { deixa: 100, torna: 110, dies: 10 }; // el d'una altra empresa
    const taeAnunci = taeDeCop.calcula(ANUNCI.deixa, ANUNCI.torna, ANUNCI.dies);
    const TAE_TARGETA = 21.84; // %
    const comUnaTargeta = m => m.valor('capital') * ((1 + TAE_TARGETA / 100) ** (30 / 365) - 1);
    const ABANS = 10; // dies, si els tornes aviat
    const siTornesAviat = m => {
        const interessos = m.valor('preuDia') * ABANS;
        return { interessos, tae: taeDeCop.calcula(m.valor('capital'), m.valor('capital') + interessos, ABANS) };
    };
    /** El que et deixen de debò quan compres a terminis, i l'interès mensual que surt de l'equació. */
    const deixen = m => m.valor('preu') - m.valor('avui');
    const interesMensual = m => {
        const [a, b] = [deixen(m), m.valor('termini')];
        return (b + Math.sqrt(b ** 2 + 4 * a * b)) / (2 * a) - 1;
    };
    const LLEI_NOVA = { des: '25 de febrer de 2027', mes: 6, comissio: 15, quotes: 3, terminis: 7 }; // %, €, quotes i %
    const ambLaLleiNova = m => {
        const cadaMes = Format.arrodoneix(quota.calcula(m.valor('capital'), 12 * LLEI_NOVA.mes, LLEI_NOVA.quotes), 2);
        return { cadaMes, cost: cadaMes * LLEI_NOVA.quotes - m.valor('capital') + LLEI_NOVA.comissio };
    };
    const [DE_CADA, NO_TORNEN] = [10, 1]; // un de cada deu clients
    const ET_REPENSES = 5; // dies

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
            titol: 'Vols un mòbil i vols finançar la seva compra',
            text: 'Val {preu}. Una empresa et deixa els diners i els tens disponibles en només 10 minuts; una altra empresa t’ofereix pagar el mòbil en TRES terminis. Et mostrarem quant et costa el mòbil, seguint una oferta o l’altra oferta.',
            accio: 'Investiguem-ho',
        },
        preguntes: [
            {
                text: 'A primera vista, què faries?',
                vota: ['Demanar el préstec ràpid', 'Pagar-lo a terminis', 'Esperar-me i estalviar'],
                mira: 'tot',
                perque: 'Al final sabràs quant et costa aquesta decisió. Abans, però, et mostrarem què has de mirar a cada paper.',
            },
            {
                text: 'L’empresa Xaloc et deixa {capital}. Quants diners has de tornar?',
                toca: ['tornar'],
                mira: 'producteRapid',
                pista: 'Has de tornar els diners que et deixen, i també els interessos. Busca un import on hi hagi totes dues coses.',
                perque: 'Has de tornar {tornar}, que són {interessos} més dels que et deixen. És gairebé una tercera part més, i només per un mes.',
                blau: ['capital'],
            },
            {
                text: 'Quants dies tens per tornar aquests diners?',
                toca: ['dies'],
                mira: 'producteRapid',
                pista: 'Busca la línia que diu quant de temps dura el contracte.',
                perque: 'Tens {dies}, i has de tornar tots els diners de cop. Avui no tens {capital} per comprar el mòbil. En canvi, d’aquí a un mes hauràs de tenir {tornar}.',
                blau: ['tornar'],
            },
            {
                text: 'Han passat els {dies}, i encara no tens els diners. Quant et cobra Xaloc per esperar-se un mes més?',
                toca: ['prorroga'],
                mira: 'retard',
                pista: 'Quan l’empresa et dona més temps per pagar, es diu «pròrroga». Busca aquesta paraula.',
                perque: 'Et cobra {prorroga}, i encara has de tornar els {tornar}. Per tant, en dos mesos hauràs pagat {ambProrroga} per un mòbil que val {preu}.',
            },
            {
                text: 'Ara mira l’altre paper, el de pagar a terminis. Quant hauràs pagat pel mòbil quan s’acabin els terminis?',
                toca: ['totalTerminis'],
                mira: 'producteTerminis',
                pista: 'Busca un import on hi hagi tots els terminis junts. És una mica més del que val el mòbil.',
                perque: 'Hauràs pagat {totalTerminis}, però el mòbil només val {preu}. Per tant, pagues diners de més, encara que l’anunci digui «0 % d’interessos».',
                blau: ['preu'],
            },
            {
                text: 'L’anunci diu que no pagues interessos. Llavors, què són aquests diners que pagues de més?',
                toca: ['gestio'],
                mira: 'costosTerminis',
                pista: 'L’empresa no en diu «interessos», sinó una altra cosa. Busca una línia on hi hagi euros.',
                perque: 'Són les despeses de gestió, {gestio}. L’empresa no en diu «interessos», però també és el que et costa no pagar-ho tot avui.',
            },
            {
                text: 'La TAE serveix per comparar préstecs. Quina és la TAE del préstec ràpid?',
                toca: ['taeRapid'],
                mira: 'costosRapid',
                pista: 'TAE vol dir «taxa anual equivalent». Busca aquestes paraules.',
                perque: 'No és cap errada. Si el deute creixés així durant tot un any, {capital} es convertirien en {unAny}. En canvi, la TAE de pagar a terminis és d’un {taeTerminis}.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'La TAE del préstec ràpid és d’un {taeRapid}. Si el deute creixés així durant tot un any, per quin nombre es multiplicaria?',
                escriu: m => 1 + m.valor('taeRapid') / 100,
                decimals: 2,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'Prova-ho abans amb un nombre més fàcil: si una quantitat creix un 100 %, es multiplica per 2, i no per 1.',
                perque: 'Es multiplicaria per {resposta}: els {capital} es convertirien en {unAny}. En canvi, el TIN només és d’un {tinRapid}, perquè no compta que els interessos també fan interessos.',
                formula: m =>
                    `({${sencer(m.valor('tornar'))}}/{${m.numero('capital')}})^{365/30} = ${dec(1 + m.valor('taeRapid') / 100)}`,
                blau: ['taeRapid'],
            },
            {
                nivell: 2,
                text: 'Cada dia et cobren un {interesDia} dels {capital} que et deixen. Si no tornes res, en quants dies deuries el doble?',
                escriu: m => Math.ceil(m.valor('capital') / m.valor('preuDia')),
                unitat: 'dies',
                mira: 'full1',
                mostra: 'calcul',
                pista: 'Per deure el doble, els interessos han de sumar el mateix que els diners que et deixen. Divideix aquests diners entre els interessos de cada dia.',
                perque: m =>
                    `Deuries el doble en {resposta}, uns tres mesos: el deute creix com una recta. Si cada mes els interessos s’afegissin al deute, només caldrien ${Math.ceil((30 * Math.log(2)) / Math.log(m.valor('tornar') / m.valor('capital')))} dies, perquè creixeria com una exponencial.`,
                formula: ['300 + 3,30x = 600', '300 · 1,33^{x/30} = 600'],
                blau: ['preuDia'],
            },
            {
                nivell: 2,
                text: m =>
                    `Si compres a terminis, avui ja pagues {avui}. És com si et deixessin ${dec(deixen(m))} €, i els tornessis en dos mesos, a 100 € cada mes. Quin interès mensual pagues, de veritat?`,
                ajuda: 'Escriu dos decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => 100 * interesMensual(m),
                unitat: '%',
                marge: 0.02,
                mira: 'full2',
                mostra: 'calendari',
                pista: 'Si i és l’interès d’un mes, escriu x = 1 + i. Per saber què val avui cada pagament, divideix el primer entre x, i el segon entre x². Surt una equació de segon grau.',
                perque: 'Pagues un {resposta} cada mes. L’anunci diu «0 %», però les despeses fan el mateix efecte que un interès. Si l’acumules durant dotze mesos, surt la TAE del paper, un {taeTerminis}.',
                formula: m => [
                    `${dec(deixen(m))} = {100}/{x} + {100}/{x^{2}}`,
                    `${dec(deixen(m))}x^{2} − 100x − 100 = 0`,
                    `x = ${dec(1 + interesMensual(m), 4)}`,
                ],
                blau: ['avui', 'termini'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'L’anunci diu «sense papers». Però, per llei, què ha de fer l’empresa abans de deixar-te els diners?',
                tria: ['Mirar si podràs tornar els diners', 'Només demanar-te el DNI', 'Res: ja ho diu l’anunci'],
                mira: 'tot',
                mostra: 'dretsRapid',
                pista: 'La llei protegeix la persona que demana el préstec. Pensa quin perill té aquesta persona.',
                perque: '«Sense papers» només vol dir que no et demanen cap nòmina. Però ho han de comprovar igualment: aquí diu que miren els fitxers de morosos. Si et deixen diners sabent que no els podràs tornar, els poden multar.',
                font: llei('article 14'),
                blau: ['consultaRapid'],
            },
            {
                nivell: 3,
                text: 'Imagina’t que un de cada deu clients no torna res. Quin interès haurien de pagar els altres clients, perquè l’empresa no perdés diners?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: () => (100 * NO_TORNEN) / (DE_CADA - NO_TORNEN),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'calcul',
                pista: 'Imagina’t que l’empresa deixa 100 € a cada un dels deu clients, i que un client no torna els seus 100 €. Reparteix aquests 100 € entre els altres nou clients.',
                perque: 'Haurien de pagar un {resposta}, perquè nou clients han de tornar els diners de tots deu. En canvi, Xaloc cobra un {pctMes}. Per tant, aquest risc només explica una part del preu.',
                formula: '{10}/{9} − 1 = 0,111',
                blau: ['interessos'],
            },
            {
                nivell: 3,
                text: `A partir del ${LLEI_NOVA.des}, la llei no permet cobrar més d’un ${LLEI_NOVA.mes} % al mes i ${LLEI_NOVA.comissio} € de comissió. Si demanessis {capital}, i els tornessis en tres quotes iguals, quant et costaria?`,
                ajuda: 'Compta els interessos i la comissió. Pots fer servir un full de càlcul.',
                escriu: m => ambLaLleiNova(m).cost,
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'costosRapid',
                pista: 'Cada mes només pagues interessos pels diners que encara deus. Calcula la quota, i mira quants diners pagues de més en tres quotes. Després, suma-hi la comissió.',
                perque: m =>
                    `Et costaria {resposta}: el que pagues de més en tres quotes de ${dec(ambLaLleiNova(m).cadaMes)} €, i la comissió. En canvi, aquest paper és d’abans de la llei, i et cobra {interessos} per un sol mes.`,
                font: 'Reial decret llei 44/2026, de contractes de crèdit al consum.',
                blau: ['interessos'],
            },
        ],
        final: {
            titol: 'El mateix mòbil et pot costar {tornar} o {totalTerminis}',
            text: {
                'Demanar el préstec ràpid':
                    'Has triat la manera més cara. Si et pots esperar, guarda {termini} cada mes. D’aquí a tres mesos podràs comprar el mòbil sense pagar res de més.',
                'Pagar-lo a terminis':
                    'Dels dos papers, has triat el que et surt més a compte. Però si et pots esperar, guarda {termini} cada mes. D’aquí a tres mesos podràs comprar el mòbil sense pagar res de més.',
                'Esperar-me i estalviar':
                    'Has triat l’única manera que no costa res: guardes {termini} cada mes, durant tres mesos. Si no et pots esperar, et surt molt més a compte pagar a terminis que demanar el préstec ràpid.',
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'interessos',
                mira: 'calcul',
                pista: 'Multiplica els interessos de cada dia pels dies que tens els diners.',
            },
            {
                text: 'El primer préstec que vas demanar no tenia interessos. Per quin motiu creus que el fan gratis?',
                tria: [
                    'Perquè en demanis un altre, i aquest ja l’has de pagar',
                    'Perquè la llei no permet cobrar el primer préstec',
                    'Perquè és un préstec molt petit',
                ],
                mira: 'cartaRapid',
                pista: 'Si només demanessis un préstec, l’empresa no guanyaria diners. Pensa què vol l’empresa que facis després.',
                perque: 'És com una mostra gratuïta. En canvi, aquest préstec ja és el segon, i et costa {interessos}.',
            },
            {
                falta: 'totalTerminis',
                mira: 'calendari',
                pista: 'Al calendari hi ha tres pagaments, cada un amb la seva data. Suma aquests tres imports.',
            },
            {
                text: 'L’anunci diu «0 % d’interessos», però la TAE és d’un {taeTerminis}. Com pot ser?',
                tria: [
                    'La TAE també compta les despeses de gestió',
                    'El 0 % només val per al primer termini',
                    'Un dels dos nombres està malament',
                ],
                mira: 'costosTerminis',
                pista: 'Busca què et cobra l’empresa, a més del preu del mòbil.',
                perque: 'Pagar {gestio} per dos mesos no sembla gaire, però és com pagar un interès del {taeTerminis} durant tot un any.',
                groc: ['taeTerminis'],
                blau: ['gestio'],
            },
            {
                text: `Ja estàs pagant a terminis unes sabatilles (${ALTRES_TERMINIS.sabatilles} € cada mes) i uns auriculars (${ALTRES_TERMINIS.auriculars} € cada mes). Si també compres el mòbil a terminis, quants euros pagaràs el mes que ve?`,
                escriu: m => m.valor('termini') + ALTRES_TERMINIS.sabatilles + ALTRES_TERMINIS.auriculars,
                unitat: '€',
                mira: 'calendari',
                pista: 'El mes que ve has de pagar el segon termini del mòbil. Suma-hi el que pagues per les sabatilles i pels auriculars.',
                perque: 'Pagaràs {resposta}. Si mires cada compra sola, sembla petita. Per això costa adonar-se de tots els diners que deus.',
                blau: ['termini'],
            },
            {
                text: 'L’empresa et vol cobrar un termini, però al teu compte no hi ha prou diners. Quants euros et cobrarà de més?',
                toca: ['retardTerminis'],
                mira: 'full2',
                pista: 'Busca la línia que diu què passa si et retardes.',
                perque: 'Et cobrarà 15 € de més, i encara hauràs de pagar el termini. És més del triple que les despeses de gestió.',
            },
            {
                text: 'Un altre anunci diu: «Et deixem 50 € i, al cap de 15 dies, en tornes 65». Aquest préstec és més car que el préstec de Xaloc?',
                tria: ['Sí: és un 30 % en la meitat de dies', 'No: només són 15 €', 'No: un 30 % és menys que un 33 %'],
                mira: 'calcul',
                pista: 'Pagues 15 € de més per 50 €, que és un 30 %. Però també has de comparar els dies que tens els diners.',
                perque: 'Xaloc cobra un 33 % per {dies}. En canvi, amb l’altre anunci pagaries dues vegades un 30 % en {dies}. Per tant, surt gairebé el doble de car.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `Una altra empresa anuncia: «Et deixem ${ANUNCI.deixa} € i, al cap de ${ANUNCI.dies} dies, en tornes ${ANUNCI.torna}». Quina TAE té aquest préstec?`,
                ajuda: 'Escriu la TAE sense decimals. Un any té 365 dies.',
                escriu: () => taeAnunci,
                unitat: '%',
                decimals: 0,
                marge: 5,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: `Busca per quin nombre es multiplica el deute cada ${ANUNCI.dies} dies, i calcula quantes vegades hi ha ${ANUNCI.dies} dies en un any. El segon nombre és l’exponent.`,
                perque: 'Té una TAE d’un {resposta}, semblant a la TAE de Xaloc. Deu euros semblen molt pocs diners, però són un 10 % en només deu dies.',
                formula: `1,1^{365/10} − 1 = ${dec(taeAnunci / 100)}`,
                blau: ['taeRapid'],
            },
            {
                nivell: 2,
                text: `Una targeta de crèdit té una TAE del ${dec(TAE_TARGETA)} %. Si Xaloc tingués la mateixa TAE, quants euros d’interessos pagaries per {capital}, en 30 dies?`,
                escriu: comUnaTargeta,
                unitat: '€',
                marge: 0.05,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'La TAE és l’interès de 365 dies, i tu vols l’interès de 30 dies. Per tant, has de fer servir l’exponent 30/365.',
                perque: 'Pagaries {resposta}, en lloc de {interessos}: unes vint vegades menys. I això que les targetes de crèdit ja es consideren cares.',
                formula: m => `${m.numero('capital')} · (1,2184^{30/365} − 1) = ${dec(comUnaTargeta(m))}`,
                blau: ['interessos'],
            },
            {
                nivell: 2,
                text: `Si tornes els diners al cap de ${ABANS} dies, només pagues ${ABANS} dies d’interessos. Què li passa a la TAE?`,
                tria: ['Puja, encara que paguis menys', 'Baixa, perquè pagues menys', 'Queda igual'],
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'La TAE diu què pagaries si repetissis el préstec durant tot un any. Compara quantes vegades el repetiries, amb 10 dies i amb 30 dies.',
                perque: m =>
                    `Només pagues ${sencer(siTornesAviat(m).interessos)} €, en lloc de {interessos}. Però la TAE puja fins a un ${sencer(siTornesAviat(m).tae)} %, perquè els interessos s’acumularien més sovint. Per això, si un préstec dura pocs dies, compara els euros que pagues.`,
                formula: ['1,11^{365/10} − 1 = 44,11', '1,33^{365/30} − 1 = 31,13'],
                blau: ['taeRapid'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El mòbil no funciona bé, i la botiga no te’l vol arreglar ni canviar. A qui més pots reclamar?',
                tria: [
                    'A Gregal Pay, que et finança la compra',
                    'Al banc de la teva targeta',
                    'A ningú: només a la botiga',
                ],
                mira: 'tot',
                mostra: 'compra',
                pista: 'La botiga ja ha cobrat el mòbil. Pensa a quina empresa deus els terminis.',
                perque: 'Aquest crèdit només serveix per pagar el mòbil. Per això la llei diu que els dos contractes van lligats. En primer lloc, reclama a la botiga. Si no et fa cas, reclama el mateix a Gregal Pay.',
                font: llei('article 29'),
            },
            {
                nivell: 3,
                text: 'No pagues un deute, i t’apunten en un fitxer de morosos, que és una llista de gent que deu diners. Quant de temps hi pots sortir, com a màxim?',
                tria: ['Cinc anys', 'Un any', 'Tota la vida'],
                mira: 'tot',
                mostra: 'retard',
                pista: 'La llei de protecció de dades hi posa un límit, però és més llarg del que sembla.',
                perque: 'Si pagues el deute, t’han d’esborrar del fitxer. Si no, per un mòbil de 300 € podries passar cinc anys sense que et donessin una hipoteca. Per menys de 50 €, no t’hi poden apuntar.',
                font: 'Llei orgànica 3/2018, de protecció de dades, article 20 i disposició addicional sisena.',
                blau: ['morosos'],
            },
            {
                nivell: 3,
                text: `Demanes el préstec ràpid, però al cap de ${ET_REPENSES} dies te’n penedeixes i et fas enrere. Quants diners has de tornar?`,
                escriu: m => m.valor('capital') + ET_REPENSES * m.valor('preuDia'),
                unitat: '€',
                mira: 'tot',
                mostra: 'calcul',
                pista: 'Durant els primers 14 dies et pots fer enrere, sense donar cap explicació. Però has de pagar els interessos dels dies que has tingut els diners.',
                perque: `Has de tornar {resposta}: els diners, i els interessos de ${ET_REPENSES} dies. Per fer-te enrere, ho has de dir per escrit durant els primers 14 dies. Després, tens 30 dies per tornar els diners.`,
                font: llei('article 28'),
                blau: ['preuDia'],
            },
        ],
        final: {
            titol: 'Ja saps comparar dues maneres de pagar',
            text: 'Si una empresa et deixa diners de pressa, mira quants diners has de tornar, i quin dia. Si pagues a terminis, suma tots els terminis, i també els terminis de les altres compres.',
        },
    };

    // ── «I si…?»: es mou un nombre i es torna a comparar ───────────────────
    const mouDies = limits => ({
        nom: 'Dies que tens els diners',
        unitat: 'dies',
        ...limits,
        inici: m => m.valor('dies'),
        canvia: dies => ({ dies }),
    });
    const prova = {
        nom: 'I si trigues més?',
        capcalera: {
            logo: 'xaloc',
            emissor: 'Xaloc i Gregal Pay',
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
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaDeute',
                titol: 'El que deuries, si no paguessis res',
                x: { id: 'mesosDeute', fins: 12, pas: 1, marques: [0, 3, 6, 9, 12] },
                eix: 2000,
                corbes: [
                    { id: 'senseAcumular', nom: 'Recta', on: 12 },
                    { id: 'acumulat', nom: 'Exponencial', on: 9.6 },
                ],
                files: [
                    { nom: 'Mesos sense pagar res', nombres: ['mesosDeute'] },
                    { nom: 'Acumulant interessos', nombres: ['acumulat'], corba: 2 },
                    { nom: 'Sense acumular-ne', nombres: ['senseAcumular'], corba: 1 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaDoble',
                titol: 'El que deuries al cap d’un any',
                x: { id: 'pctProva', fins: 15, pas: 1, marques: [0, 3, 6, 9, 12, 15] },
                eix: 300,
                corbes: [
                    { id: 'ambProva', nom: 'El deute', on: 13 },
                    { id: 'doble', nom: 'El doble', on: 14 },
                ],
                files: [
                    { nom: 'Interès de cada mes', nombres: ['pctProva'] },
                    { nom: 'El deute', nombres: ['ambProva'], corba: 1 },
                    { nom: 'El doble de 300 €', nombres: ['doble'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaMorosos',
                titol: 'El que guanya Xaloc amb cada client, de mitjana',
                x: { id: 'noTornen', fins: 50, pas: 5, marques: [0, 10, 20, 30, 40, 50] },
                eix: 50,
                corbes: [{ id: 'guany', nom: 'Euros', on: 30 }],
                files: [
                    { nom: 'Clients que no tornen res', nombres: ['noTornen'] },
                    { nom: 'El que hi guanya', nombres: ['guany'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaTerminis',
                titol: 'La TAE de pagar a terminis',
                x: { id: 'gestio', fins: 30, pas: 1.5, marques: [0, 5, 10, 15, 20, 25, 30] },
                eix: 50,
                corbes: [{ id: 'taeTerminis', nom: 'TAE', on: 27 }],
                files: [
                    { nom: 'Despeses de gestió', nombres: ['gestio'] },
                    { nom: 'TAE', nombres: ['taeTerminis'], corba: 1 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'Cada 30 dies pagues una pròrroga, perquè no pots tornar els diners. Puja els dies, fins que el mòbil et costi més del doble del que val.',
                mou: mouDies({ min: 30, max: 360, pas: 30 }),
                fet: m => m.valor('tornar') > 2 * m.valor('preu'),
                fins: 120,
                resultats: [{ id: 'tornar', nom: 'Pagues, en total' }],
                mira: 'dibuixParts',
                perque: 'En {dies} hauràs pagat {tornar}. Amb les pròrrogues només pagues interessos, i no tornes els diners. Per tant, l’últim dia encara has de tenir els {capital}.',
            },
            {
                text: 'Ara al revés. Quants dies pots tenir els diners del préstec ràpid perquè et surti més a compte que pagar a terminis?',
                mou: mouDies({ min: 1, max: 30, pas: 1 }),
                fet: m => m.valor('tornar') < m.valor('totalTerminis'),
                fins: 1,
                resultats: [{ id: 'interessos', nom: 'Pagues de més' }],
                mira: 'dibuixParts',
                perque: 'Només els pots tenir un dia. Cada dia d’interessos et costa {preuDia}. En canvi, pagar a terminis et costa {gestio} en total.',
            },
            {
                text: 'A partir del 25 de febrer de 2027, el límit legal és d’un 6 % al mes, que és un 0,2 % cada dia. Baixa l’interès fins a aquest límit.',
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
                resultats: [{ id: 'interessos', nom: 'Interessos' }],
                mira: 'dibuixParts',
                perque: 'Els interessos baixarien de {abans} a {interessos}. A part, l’empresa et podria cobrar una comissió, de 15 € com a màxim.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'No pots tornar el préstec. Per això, cada mes demanes un altre préstec ràpid, per tornar l’anterior i els seus interessos. En quants mesos deuries més de 3.000 €?',
                mou: {
                    nom: 'Mesos sense pagar res',
                    unitat: 'mesos',
                    min: 0,
                    max: 12,
                    pas: 1,
                    inici: m => m.valor('mesosDeute'),
                    canvia: mesosDeute => ({ mesosDeute }),
                    punt: true,
                },
                fet: primerCop('mesosDeute', -1, m => m.valor('acumulat') > 3000),
                fins: 9,
                resultats: [{ id: 'acumulat', nom: 'Deuries' }],
                mira: 'corbaDeute',
                perque: 'En {mesosDeute} deuries {acumulat}, que és el que valen tretze mòbils com aquest. Hi ha gent que queda atrapada així. Si n és el nombre de mesos, el deute és:',
                formula: '300 · 1,33^{n}',
            },
            {
                nivell: 2,
                text: 'Si no pagues el deute de Xaloc, en un any es multiplica per 30. Quin interès mensual hauria de tenir perquè només es multipliqués per 2?',
                mou: {
                    nom: 'Interès de cada mes',
                    unitat: '%',
                    decimals: 0,
                    min: 1,
                    max: 15,
                    pas: 1,
                    inici: m => m.valor('pctProva'),
                    canvia: pctProva => ({ pctProva }),
                },
                fet: primerCop('pctProva', -1, m => m.valor('ambProva') >= m.valor('doble')),
                fins: 6,
                resultats: [{ id: 'ambProva', nom: 'Al cap d’un any' }],
                mira: 'corbaDoble',
                perque: `Hauria de tenir un interès mensual del {pctProva}, que és el màxim legal a partir del ${LLEI_NOVA.des}. Amb l’interès de Xaloc, un {pctMes}, deuries quinze vegades més diners.`,
                formula: ['1,06^{12} = 2,01', '1,33^{12} = 30,64'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Xaloc deixa diners a gairebé tothom, i hi ha clients que no els tornen. Quin tant per cent dels clients podrien no tornar res, sense que l’empresa perdés diners?',
                mou: {
                    nom: 'Clients que no tornen res',
                    unitat: '%',
                    decimals: 0,
                    min: 0,
                    max: 50,
                    pas: 1,
                    inici: m => m.valor('noTornen'),
                    canvia: noTornen => ({ noTornen }),
                },
                fet: primerCop('noTornen', 1, m => m.valor('guany') >= 0),
                fins: 24,
                resultats: [{ id: 'guany', nom: 'Hi guanya, de cada un' }],
                mira: 'corbaMorosos',
                perque: 'Podrien no tornar res un {noTornen} dels clients, gairebé un de cada quatre. Per això Xaloc no mira gaire a qui deixa els diners. Els clients que ho tornen tot també paguen pels altres.',
            },
            {
                nivell: 3,
                text: `A partir del ${LLEI_NOVA.des}, les despeses d’una compra així no poden passar d’un ${LLEI_NOVA.terminis} % del preu. Puja les despeses fins al màxim, i mira quina TAE surt.`,
                mou: {
                    nom: 'Despeses de gestió',
                    unitat: '€',
                    min: 0,
                    max: 30,
                    pas: 1.5,
                    inici: m => m.valor('gestio'),
                    canvia: gestio => ({ gestio }),
                },
                fet: primerCop('gestio', 1.5, m => m.valor('gestio') <= (LLEI_NOVA.terminis * m.valor('preu')) / 100),
                fins: 21,
                resultats: [{ id: 'taeTerminis', nom: 'TAE' }],
                mira: 'corbaTerminis',
                perque: 'Amb unes despeses de {gestio}, la TAE seria d’un {taeTerminis}, i seria legal. Quan un crèdit dura tan poc temps, la TAE no t’ajuda gaire. Per això, compara els euros que pagues de més.',
            },
        ],
        final: {
            titol: 'El mateix mòbil, pagat de cinc maneres',
            text: 'Això és el que pagues de més pel mòbil, segons la manera que triïs.',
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
