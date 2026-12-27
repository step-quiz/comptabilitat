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
                perque: 'D’acord. Ara mirarem els dos papers de prop i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'Xaloc et deixa {capital}. Quant li has de tornar?',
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

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'La TAE del préstec ràpid és del {taeRapid}. Si el deute creixés així durant tot un any, per quin nombre es multiplicaria?',
                escriu: m => 1 + m.valor('taeRapid') / 100,
                decimals: 2,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'Si una cosa creix un 100 %, es multiplica per 2, i no per 1.',
                perque: 'Per {resposta}: els {capital} es convertirien en {unAny}. El TIN només és del {tinRapid}, perquè no compta que els interessos també fan interessos.',
                formula: m =>
                    `({${sencer(m.valor('tornar'))}}/{${m.numero('capital')}})^{365/30} = ${dec(1 + m.valor('taeRapid') / 100)}`,
                blau: ['taeRapid'],
            },
            {
                nivell: 2,
                text: 'Amb un {interesDia} cada dia, sempre sobre els {capital} que et deixen, en quants dies deuries el doble?',
                escriu: m => Math.ceil(m.valor('capital') / m.valor('preuDia')),
                unitat: 'dies',
                mira: 'full1',
                mostra: 'calcul',
                pista: 'Per deure el doble, els interessos han de ser com els diners que et deixen.',
                perque: m =>
                    `En {resposta}: tres mesos. I si cada mes els interessos s’afegissin al deute, en ${Math.ceil((30 * Math.log(2)) / Math.log(m.valor('tornar') / m.valor('capital')))} dies. En el primer cas, el deute creix com una recta; en el segon, com una exponencial.`,
                formula: ['300 + 3,30x = 600', '300 · 1,33^{x/30} = 600'],
                blau: ['preuDia'],
            },
            {
                nivell: 2,
                text: m =>
                    `A terminis, avui ja pagues {avui}. És com si et deixessin ${dec(deixen(m))} €, i en tornes 100 cada mes, durant dos mesos. Quin interès mensual hi ha, de debò?`,
                ajuda: 'Amb dos decimals. Toca el paper per acostar-t’hi.',
                escriu: m => 100 * interesMensual(m),
                unitat: '%',
                marge: 0.02,
                mira: 'full2',
                mostra: 'calendari',
                pista: 'Si i és l’interès d’un mes, posa x = 1 + i. Surt una equació de segon grau.',
                perque: 'Un {resposta}. Encara que l’anunci digui «0 %», les despeses fan el mateix que un interès. Acumulat durant dotze mesos, és la TAE del paper: un {taeTerminis}.',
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
                text: 'L’anunci diu «sense papers». Per llei, què ha de fer l’empresa abans de deixar-te els diners?',
                tria: ['Mirar si els podràs tornar', 'Només demanar-te el DNI', 'Res: ja ho diu l’anunci'],
                mira: 'tot',
                mostra: 'dretsRapid',
                pista: 'Pensa a qui protegeix aquesta llei.',
                perque: '«Sense papers» vol dir que no et demanen cap nòmina, i no que no ho hagin de comprovar: aquí diu que miren els fitxers de morosos. Si et deixen diners sabent que no els podràs tornar, els poden multar.',
                font: llei('article 14'),
                blau: ['consultaRapid'],
            },
            {
                nivell: 3,
                text: 'Si un de cada deu clients no tornés res, quin interès hauria de cobrar l’empresa per no perdre-hi diners?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: () => (100 * NO_TORNEN) / (DE_CADA - NO_TORNEN),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'calcul',
                pista: 'Imagina que deixa 100 € a cada un. Qui paga els que no torna el desè?',
                perque: 'Un {resposta}: els nou que paguen han de tornar els diners de tots deu. Xaloc en cobra un {pctMes}. El risc explica una part del preu, però no tot.',
                formula: '{10}/{9} − 1 = 0,111',
                blau: ['interessos'],
            },
            {
                nivell: 3,
                text: `A partir del ${LLEI_NOVA.des}, un préstec així no pot cobrar més d’un ${LLEI_NOVA.mes} % al mes i ${LLEI_NOVA.comissio} € de comissió. En tres quotes iguals, quant costarien {capital}?`,
                ajuda: 'Compta-hi els interessos i la comissió. Ho pots fer amb un full de càlcul.',
                escriu: m => ambLaLleiNova(m).cost,
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'costosRapid',
                pista: 'Cada mes pagues interessos només pels diners que encara deus.',
                perque: m =>
                    `{resposta}: tres quotes de ${dec(ambLaLleiNova(m).cadaMes)} € i la comissió. Aquest paper, que és d’abans, en cobra {interessos} per un sol mes.`,
                font: 'Reial decret llei 44/2026, de contractes de crèdit al consum.',
                blau: ['interessos'],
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
                perque: 'Xaloc cobra un 33 % per {dies}. Aquí, en {dies}, serien dues vegades el 30 %: gairebé el doble.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `Una altra empresa anuncia: «Et deixem ${ANUNCI.deixa} € i, al cap de ${ANUNCI.dies} dies, en tornes ${ANUNCI.torna}». Quina TAE és?`,
                ajuda: 'Sense decimals. Un any té 365 dies.',
                escriu: () => taeAnunci,
                unitat: '%',
                decimals: 0,
                marge: 5,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: `Per quin nombre es multiplica el deute cada ${ANUNCI.dies} dies? I quantes vegades hi ha ${ANUNCI.dies} dies en un any?`,
                perque: 'Un {resposta}, com la de Xaloc. Deu euros semblen molt pocs, però és un 10 % en només deu dies.',
                formula: `1,1^{365/10} − 1 = ${dec(taeAnunci / 100)}`,
                blau: ['taeRapid'],
            },
            {
                nivell: 2,
                text: `Una targeta de crèdit té una TAE del ${dec(TAE_TARGETA)} %. Si Xaloc cobrés el mateix, quants euros d’interessos pagaries per {capital} en 30 dies?`,
                escriu: comUnaTargeta,
                unitat: '€',
                marge: 0.05,
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'La TAE és per a 365 dies. Quin exponent has de posar perquè sigui per a 30?',
                perque: '{resposta}, i no {interessos}: vint vegades menys. I les targetes ja es consideren cares.',
                formula: m => `${m.numero('capital')} · (1,2184^{30/365} − 1) = ${dec(comUnaTargeta(m))}`,
                blau: ['interessos'],
            },
            {
                nivell: 2,
                text: `Si tornes els diners al cap de ${ABANS} dies, pagues ${ABANS} dies d’interessos, i no 30. Què li passa a la TAE?`,
                tria: ['Puja, encara que paguis menys', 'Baixa, perquè pagues menys', 'Es queda igual'],
                mira: 'full1',
                mostra: 'costosRapid',
                pista: 'La TAE és com si ho repetissis tot un any. Quantes vegades l’any hi ha 10 dies?',
                perque: m =>
                    `Pagues ${sencer(siTornesAviat(m).interessos)} € en comptes de {interessos}, però la TAE és d’un ${sencer(siTornesAviat(m).tae)} %, perquè els interessos s’acumularien més sovint. Per a uns quants dies, val més comparar euros.`,
                formula: ['1,11^{365/10} − 1 = 44,11', '1,33^{365/30} − 1 = 31,13'],
                blau: ['taeRapid'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El mòbil surt defectuós, i la botiga no te’l vol arreglar ni canviar. A qui més ho pots reclamar?',
                tria: ['A Gregal Pay, que te’l finança', 'Al banc de la teva targeta', 'A ningú: només a la botiga'],
                mira: 'tot',
                mostra: 'compra',
                pista: 'A qui deus els terminis?',
                perque: 'Aquest crèdit només serveix per pagar el mòbil, i la llei diu que són dos contractes lligats. Primer reclama a la botiga i, si no et fa cas, demana el mateix a Gregal Pay.',
                font: llei('article 29'),
            },
            {
                nivell: 3,
                text: 'No pagues el deute, i t’apunten en un fitxer de morosos. Quant de temps hi pots sortir, com a màxim?',
                tria: ['Cinc anys', 'Un any', 'Tota la vida'],
                mira: 'tot',
                mostra: 'retard',
                pista: 'La llei de protecció de dades hi posa un límit, però és llarg.',
                perque: 'Si pagues, te n’han d’esborrar. Per un mòbil de 300 € et podries passar cinc anys sense que et donin una hipoteca. Per menys de 50 €, no t’hi poden apuntar.',
                font: 'Llei orgànica 3/2018, de protecció de dades, article 20 i disposició addicional sisena.',
                blau: ['morosos'],
            },
            {
                nivell: 3,
                text: `Al cap de ${ET_REPENSES} dies de demanar el préstec ràpid, t’ho repenses i et fas enrere. Quant has de tornar?`,
                escriu: m => m.valor('capital') + ET_REPENSES * m.valor('preuDia'),
                unitat: '€',
                mira: 'tot',
                mostra: 'calcul',
                pista: 'Els primers 14 dies et pots fer enrere sense donar cap explicació. Però els dies que has tingut els diners es paguen.',
                perque: `{resposta}: els diners i els interessos de ${ET_REPENSES} dies. Ho has de dir en els 14 primers dies, per escrit, i després en tens 30 per tornar-los.`,
                font: llei('article 28'),
                blau: ['preuDia'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si et deixen diners de pressa, mira quant n’has de tornar i quin dia. Si pagues a terminis, suma’ls tots, també els de les altres compres.',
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
                text: 'Cada 30 dies pagues una pròrroga. Fes que tot plegat et costi més del doble que el mòbil.',
                mou: mouDies({ min: 30, max: 360, pas: 30 }),
                fet: m => m.valor('tornar') > 2 * m.valor('preu'),
                fins: 120,
                resultats: [{ id: 'tornar', nom: 'Pagues, en total' }],
                mira: 'dibuixParts',
                perque: 'En {dies} pagues {tornar}. Les pròrrogues no serveixen per tornar res: l’últim dia encara has de tenir els {capital}.',
            },
            {
                text: 'I al revés: quants dies podries tenir els diners perquè et sortís més barat que pagar a terminis?',
                mou: mouDies({ min: 1, max: 30, pas: 1 }),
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
                resultats: [{ id: 'interessos', nom: 'Interessos' }],
                mira: 'dibuixParts',
                perque: 'Baixarien de {abans} a {interessos}. A part, podrien cobrar una comissió de 15 € com a molt.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Cada mes demanes un altre préstec ràpid per tornar el d’abans, amb els interessos. En quants mesos deuries més de 3.000 €?',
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
                perque: 'En {mesosDeute}, {acumulat}: tretze mòbils com aquest. Hi ha gent que hi queda atrapada així. Si n són els mesos, el deute és:',
                formula: '300 · 1,33^{n}',
            },
            {
                nivell: 2,
                text: 'Amb Xaloc, un deute que no es paga es multiplica per 30 en un any. Amb quin interès de cada mes només es multiplicaria per 2?',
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
                perque: `Amb un {pctProva}, el màxim legal a partir del ${LLEI_NOVA.des}. Amb un {pctMes}, el deute és quinze vegades més gran.`,
                formula: ['1,06^{12} = 2,01', '1,33^{12} = 30,64'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Xaloc deixa diners a gairebé tothom. Quants clients podrien no tornar res, sense que l’empresa hi perdés?',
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
                perque: 'Un {noTornen}: gairebé un de cada quatre. Per això no necessita mirar gaire a qui els deixa. Els clients que ho tornen tot, paguen també pels altres.',
            },
            {
                nivell: 3,
                text: `A partir del ${LLEI_NOVA.des}, una compra així no pot costar més d’un ${LLEI_NOVA.terminis} % de despeses. Puja-les fins al màxim. Quina TAE seria?`,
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
                perque: 'Amb {gestio}, la TAE seria d’un {taeTerminis}, i seria legal. Quan un crèdit dura tan poc, la TAE espanta molt i no ajuda gaire: compara euros amb euros.',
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
