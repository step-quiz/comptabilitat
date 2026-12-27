/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/gas.js
 * ROL: La factura del gas d'un pis amb calefacció: el comptador va en m³, es paga per
 *      kWh i hi ha un servei de manteniment que no és obligatori. L'empresa, el consum i
 *      els preus són inventats (semblants als del mercat lliure a finals de 2026); els
 *      impostos són els reals d'octubre i novembre de 2026: 0,65 €/GJ (0,00234 €/kWh)
 *      d'hidrocarburs i IVA del 21 %. La tarifa regulada (TUR 2) és a 0,0504 €/kWh.
 *      A Batxillerat, el total i el consum són rectes: el total segons els kWh i, amb una
 *      regressió, els kWh segons la temperatura (les del carrer són inventades, versemblants
 *      a Barcelona); a la universitat, si val la pena canviar: de tarifa, de servei, de caldera.
 * DEPENDÈNCIES: js/motor/format.js, js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.gas = (() => {
    // Els m³ de dos mesos segons els graus de casa: l'aigua calenta i la cuina gasten sempre el
    // mateix; la calefacció, un 7 % més per cada grau (IDAE)
    const [AIGUA_I_CUINA, CALEFACCIO, GRAUS, PER_GRAU] = [28, 56, 21, 7];
    const gasAmb = graus => Math.round(AIGUA_I_CUINA + CALEFACCIO * (1 + (PER_GRAU / 100) * (graus - GRAUS)));

    const LECTURA_ABANS = 4382;
    const TEMPERATURES = [9.4, 11.3, 16.2, 23.7, 24.6, 15.1]; // °C de mitjana al carrer, a cada factura
    const PARTS = [
        { id: 'consum', pct: 'pctConsum', nom: 'Gas gastat' },
        { id: 'fixos', pct: 'pctFixos', nom: 'Part fixa' },
        { id: 'impostos', pct: 'pctImpostos', nom: 'Impostos' },
    ];
    const any = ultimAny({
        prefix: 'kwh',
        que: 'Energia',
        unitat: 'kWh',
        valors: [2310, 1960, 840, 370, 331],
        ara: 'kwh',
        total: {
            id: 'kwhAny',
            que: 'És la suma de les sis barres del gràfic. Necessitaràs aquest nombre si vols comparar ofertes d’altres empreses.',
        },
    });

    const nodes = {
        mesos: {
            nom: 'Mesos facturats',
            unitat: 'mesos',
            valor: 2,
            que: 'La factura del gas sol arribar cada dos mesos, com la factura de l’aigua.',
        },

        // Del comptador als kWh
        ...lecturesDelComptador(LECTURA_ABANS, LECTURA_ABANS + gasAmb(GRAUS)),
        m3: {
            nom: 'Gas gastat',
            unitat: 'm³',
            op: 'resta',
            de: ['lecturaAra', 'lecturaAbans'],
            que: 'Si restes les dues lectures del comptador, sabràs quants m³ de gas has gastat. Però el gas no es paga per m³, sinó per kWh.',
        },
        factor: {
            nom: 'Factor de conversió',
            unitat: 'kWh/m³',
            valor: 11.75,
            que: 'És l’energia que dona cada m³ de gas. Aquest nombre canvia una mica a cada factura, perquè el gas no sempre té la mateixa energia.',
        },
        kwh: {
            nom: 'Energia gastada',
            unitat: 'kWh',
            op: 'producte',
            de: ['m3', 'factor'],
            que: 'És l’energia que has gastat, i és el que et cobren. Surt de multiplicar els m³ de gas pel factor de conversió.',
        },

        // El gas
        ...quotaMensual({
            id: 'fix',
            preuId: 'preuFix',
            nom: 'Terme fix',
            preu: 9.5,
            que: 'És el que pagues per tenir gas a casa, encara que no en gastis gens.',
        }),
        preuGas: { nom: 'Preu de cada kWh', unitat: '€/kWh', valor: 0.089 },
        consum: {
            nom: 'Import del gas gastat',
            unitat: '€',
            op: 'producte',
            de: ['kwh', 'preuGas'],
            que: 'És el que pagues pel gas que has gastat. A l’hivern pagues més, sobretot per la calefacció.',
        },
        gas: {
            nom: 'Gas natural',
            unitat: '€',
            op: 'suma',
            de: ['fix', 'consum'],
            que: 'És el que et cobren pel gas: una part fixa, i els kWh que has gastat.',
        },

        // El servei i el comptador
        mesosServei: { nom: 'Mesos amb el servei', unitat: 'mesos', valor: 2 },
        ...quotaMensual({
            id: 'servei',
            preuId: 'preuServei',
            nom: 'Servei de manteniment',
            preu: 8.9,
            que: 'És una quota per tenir algú que et revisi la caldera, i que te l’arregli si s’espatlla. Aquest servei no és obligatori: te’n pots donar de baixa.',
            mesos: 'mesosServei',
        }),
        ...quotaMensual({
            id: 'comptador',
            preuId: 'preuComptador',
            nom: 'Lloguer del comptador',
            preu: 0.58,
            que: 'El comptador no és teu, sinó de l’empresa distribuïdora. Per això et cobren un lloguer cada mes.',
        }),
        serveis: {
            nom: 'Serveis i comptador',
            unitat: '€',
            op: 'suma',
            de: ['servei', 'comptador'],
            que: 'Són dues quotes fixes: la quota del servei de manteniment, i el lloguer del comptador.',
        },
        fixos: { nom: 'Part fixa', unitat: '€', op: 'suma', de: ['fix', 'servei', 'comptador'] },

        // Impostos i total
        preuImpost: { nom: 'Impost de cada kWh', unitat: '€/kWh', decimals: 5, valor: 0.00234 },
        impost: {
            nom: 'Impost sobre hidrocarburs',
            unitat: '€',
            op: 'producte',
            de: ['kwh', 'preuImpost'],
            que: 'És un impost que també pagues quan compres gasolina o gasoil. A la factura del gas, pagues aquest impost per cada kWh.',
        },
        baseIva: {
            nom: 'Tota la resta de la factura',
            unitat: '€',
            op: 'suma',
            de: ['gas', 'serveis', 'impost'],
        },
        tipusIva: { nom: 'Tant per cent de l’IVA', unitat: '%', decimals: 0, valor: 21 },
        iva: {
            nom: 'IVA',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusIva', 'baseIva'],
            ...COMUNES.ivaGeneral,
        },
        impostos: { nom: 'Impostos', unitat: '€', op: 'suma', de: ['impost', 'iva'], ...COMUNES.impostos },
        total: {
            nom: 'Import total de la factura',
            unitat: '€',
            op: 'suma',
            de: ['gas', 'serveis', 'impost', 'iva'],
            ...COMUNES.totalDosMesos,
        },
        perMes: { nom: 'Cost de cada mes', unitat: '€', op: 'quocient', de: ['total', 'mesos'] },
        costKwh: {
            nom: 'Cost mitjà de cada kWh',
            unitat: '€/kWh',
            op: 'quocient',
            de: ['total', 'kwh'],
            que: 'És el que et costa cada kWh, si comptes tota la factura. A l’estiu et surt més car, perquè la part fixa es reparteix entre menys kWh.',
        },

        // El consum de l'últim any
        ...any.nodes,
        kwhPassat: {
            nom: 'Mateix període de l’any passat',
            unitat: 'kWh',
            valor: 1074,
            que: 'És el gas que vas gastar en els mateixos dos mesos, però de l’any passat. És la millor comparació, perquè el gas que gastes depèn molt del fred que fa.',
        },
        ...PartsDelTotal.nodes(PARTS),

        // ── El gas i el fred: la recta de regressió de les sis factures ────
        pctGrau: {
            nom: 'Estalvi de cada grau',
            unitat: '%',
            decimals: 0,
            valor: PER_GRAU,
            que: 'És una regla aproximada, que serveix per als dies de fred. El que t’estalvies de veritat depèn de la casa i de la temperatura del carrer.',
        },
        ...perCada(any.barres, ({ id, etiqueta }, i) => ({
            [`temp${id}`]: {
                nom: `Temperatura al carrer, ${etiqueta}`,
                unitat: '°C',
                decimals: 1,
                valor: TEMPERATURES[i],
            },
        })),
        tempFora: { nom: 'Temperatura mitjana al carrer', unitat: '°C', valor: 15 },
        kwhPerGrau: { nom: 'Pendent de la recta', unitat: 'kWh/°C', valor: -124 },
        kwhAZero: { nom: 'Consum a 0 °C, segons la recta', unitat: 'kWh', valor: 3203 },
        kwhRecta: opera('Consum, segons la recta', 'kWh', 'recta', ['tempFora', 'kwhPerGrau', 'kwhAZero']),

        // ── Tot un any, amb els impostos: el teu contracte i la tarifa regulada ──
        fixRegulat: {
            nom: 'Terme fix regulat',
            unitat: '€/mes',
            valor: 8.17,
            que: 'És el que pagaries cada mes amb la tarifa regulada, encara que no gastessis gens de gas.',
        },
        preuTur: {
            nom: 'Preu regulat del gas',
            unitat: '€/kWh',
            decimals: 6,
            valor: 0.050428,
            que: 'És el que val cada kWh amb la tarifa regulada. Compara’l amb el preu del teu contracte, que és al detall de la factura.',
        },
        pujada: { nom: 'Pujada del preu regulat', unitat: '%', decimals: 0, valor: 0 },
        preuPujat: opera('Preu regulat, quan ha pujat', '€/kWh', 'apuja', ['preuTur', 'pujada'], { decimals: 4 }),
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        ...perCada(
            [
                ['Contracte', 'amb el teu contracte', 'preuFix', 'preuGas'],
                ['Tur', 'amb la tarifa regulada', 'fixRegulat', 'preuPujat'],
            ],
            ([on, com, fix, preu]) => ({
                [`fixAny${on}`]: opera(`Terme fix d’un any, ${com}`, '€', 'producte', ['mesosAny', fix]),
                [`perKwh${on}`]: opera(`Cada kWh amb l’impost, ${com}`, '€/kWh', 'suma', [preu, 'preuImpost'], {
                    decimals: 6,
                }),
                [`gasAny${on}`]: opera(`El gas d’un any sense IVA, ${com}`, '€', 'recta', [
                    'kwhAny',
                    `perKwh${on}`,
                    `fixAny${on}`,
                ]),
                [`any${on}`]: opera(`El gas d’un any, ${com}`, '€', 'apuja', [`gasAny${on}`, 'tipusIva']),
            })
        ),

        // ── Una caldera nova ───────────────────────────────────────────────
        kwhCasa: { nom: 'Gas que gasta una casa en un any', unitat: 'kWh', valor: 6800 },
        preuCaldera: { nom: 'Caldera nova, instal·lada', unitat: '€', decimals: 0, valor: 2200 },
        menysGas: { nom: 'Gas que gasta de menys', unitat: '%', decimals: 0, valor: 18 },
        kwhMenys: opera('Gas estalviat en un any', 'kWh', 'percentatge', ['menysGas', 'kwhCasa']),
        kwhAmbIva: opera('Cada kWh, amb els impostos', '€/kWh', 'apuja', ['perKwhContracte', 'tipusIva'], {
            decimals: 6,
        }),
        estalviCaldera: opera('Estalvi de cada any', '€', 'producte', ['kwhMenys', 'kwhAmbIva']),
        anysCaldera: opera('Anys per recuperar els diners', 'anys', 'quocient', ['preuCaldera', 'estalviCaldera'], {
            decimals: 1,
        }),
    };

    // ── Els mateixos preus amb uns altres kWh ──────────────────────────────
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const ambKwh = (m, kwh) => m.amb({ kwh }).valor('total');
    const ivaDe = m => 1 + m.valor('tipusIva') / 100;
    const perKwh = m => m.valor('preuGas') + m.valor('preuImpost'); // el gas i el seu impost, sense IVA
    /** El total és ordenada + pendent · kWh: la part fixa i el que costa cada kWh, amb l'IVA. */
    const ordenada = m => m.valor('fixos') * ivaDe(m);
    const pendent = m => perKwh(m) * ivaDe(m);
    const rectaDelTotal = m => `${dec(ordenada(m))} + ${dec(pendent(m), 4)}`;

    const ALTRA = { fix: 14, preu: 0.071 }; // €/mes i €/kWh d'una altra companyia
    const iguals = m => (ALTRA.fix - m.valor('preuFix')) / (m.valor('preuGas') - ALTRA.preu);
    const FRED = 9; // °C de mitjana al carrer, el desembre i el gener que ve
    const segonsLaRecta = m => m.amb({ tempFora: FRED }).valor('kwhRecta');
    const REVISIO = 90; // €, amb l'IVA
    const quotesDosAnys = m => 24 * m.valor('preuServei') * ivaDe(m);
    const estalviTur = m =>
        (12 * (m.valor('preuFix') - m.valor('fixRegulat')) +
            m.valor('kwhAny') * (m.valor('preuGas') - m.valor('preuTur'))) *
        ivaDe(m);
    const estalviCaldera = m => (m.valor('menysGas') / 100) * m.valor('kwhAny') * pendent(m);

    const investiga = {
        obre: {
            titol: 'Ha arribat la factura del gas',
            text: 'Hi ha un munt de nombres i, a més, el comptador mesura el gas d’una manera i l’empresa te’l cobra d’una altra manera. T’ensenyarem, en uns quants passos, què estàs pagant.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'En primer lloc, has de saber quants euros has de pagar. En quina línia ho diu?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros. El total acostuma a tenir les xifres més grosses de tota la factura.',
                perque: 'Has de pagar {total}, però la factura és de {mesos}. Per tant, el gas et costa {perMes} cada mes.',
            },
            {
                text: 'El comptador mesura el gas en metres cúbics (m³). Quants m³ de gas has gastat?',
                toca: ['m3'],
                mira: 'lectures',
                pista: 'Les dues lectures diuen què marcava el comptador en dos dies diferents. El que has gastat és la diferència entre les dues lectures.',
                perque: 'Has gastat {m3}. Surt de restar dos nombres: el que marca ara el comptador, menys el que marcava fa dos mesos.',
                blau: ['lecturaAra', 'lecturaAbans'],
            },
            {
                text: 'El comptador mesura el gas en m³, però l’empresa te’l cobra en kWh, com la llum. Quin nombre serveix per passar els m³ a kWh?',
                toca: ['factor'],
                mira: 'lectures',
                pista: 'Busca un nombre que porti la unitat kWh/m³, perquè diu quants kWh dona cada m³ de gas.',
                perque: 'És el factor de conversió, {factor}. Si multipliques {m3} per aquest nombre, surten {kwh}. El factor canvia una mica a cada factura, perquè el gas no sempre té la mateixa energia.',
                blau: ['m3', 'kwh'],
            },
            {
                text: 'A l’hivern poses la calefacció, i la factura puja. Quina d’aquestes línies és la que puja?',
                toca: ['consum', 'gas'],
                mira: ['detallGas', 'detallServeis'],
                pista: 'Quan poses la calefacció, gastes més kWh. Per tant, busca una línia on hi hagi una quantitat de kWh.',
                perque: 'Puja la línia del gas que has gastat, {consum}. El preu de cada kWh no canvia. El que puja a l’hivern és la quantitat de kWh.',
                groc: ['consum'],
                blau: ['kwh', 'preuGas'],
            },
            {
                text: 'Hi ha coses que has de pagar encara que no gastis gens de gas. Troba una d’aquestes línies.',
                toca: ['fix', 'comptador', 'servei', 'serveis'],
                mira: ['detallGas', 'detallServeis'],
                pista: 'El gas que gastes es paga per kWh. Per tant, busca una línia on no hi hagi cap quantitat de kWh.',
                perque: 'El terme fix, el servei de manteniment i el lloguer del comptador es paguen cada mes. En aquesta factura són {fixos} en total, i a l’estiu pagaràs el mateix.',
            },
            {
                text: 'Hi ha una línia que no té res a veure amb el gas que gastes, ni amb el comptador, ni amb els impostos. Quina línia és?',
                toca: ['servei'],
                mira: ['detallGas', 'detallServeis', 'detallImpostos'],
                pista: 'Busca una línia que porti un nom comercial, com si fos un producte que ven l’empresa.',
                perque: 'És un servei de manteniment, que et costa {servei}. La caldera s’ha de revisar cada dos anys, però ningú no t’obliga a pagar una quota cada mes. Te’n pots donar de baixa.',
            },
            {
                text: 'Al gràfic, la ratlla horitzontal és la mitjana de l’any. Quantes factures passen de la mitjana?',
                tria: ['Dues', 'Quatre', 'Cap'],
                mira: 'grafic',
                pista: 'Cada barra és una factura. Compta les barres que arriben més amunt que la ratlla.',
                perque: 'Són les dues factures de l’hivern, quan poses la calefacció. Per això la mitjana de l’any no et serveix per saber si una factura del gas és normal.',
                groc: ['kwhDesGen', 'kwhFebMar'],
                blau: ['mitjana'],
            },
            {
                text: 'És millor comparar aquesta factura amb la dels mateixos mesos de l’any passat. Has gastat més gas o menys gas que l’any passat?',
                tria: m => {
                    const diferencia = Format.text(m.valor('kwhPassat') - m.valor('kwh'), { unitat: 'kWh' });
                    return [`${diferencia} menys`, `${diferencia} més`, 'El mateix'];
                },
                mira: 'comparacio',
                pista: 'Mira les dues primeres línies: el gas d’aquesta factura, i el gas dels mateixos mesos de l’any passat. Resta els dos nombres.',
                perque: 'L’any passat vas gastar {kwhPassat}. En canvi, ara has gastat {kwh}. Quan comparis factures del gas, compara sempre els mateixos mesos.',
                groc: ['kwh'],
                blau: ['kwhPassat'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'A l’agost i al setembre vas gastar {kwhAgoSet}. Si els preus eren els mateixos que ara, quants euros vas pagar en aquella factura?',
                escriu: m => ambKwh(m, m.valor('kwhAgoSet')),
                unitat: '€',
                marge: 0.05,
                mira: 'full2',
                mostra: ['detallGas', 'detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'Hi ha línies que valen el mateix que ara, i hi ha línies que depenen dels kWh: el gas i l’impost sobre hidrocarburs. Torna a calcular aquestes línies i, al final, afegeix-hi l’IVA.',
                perque: 'Vas pagar {resposta}: més de la meitat que ara, però amb una tercera part del gas. Passa perquè hi ha una part fixa. Si x són els kWh que gastes, el total és la funció:',
                formula: m => `f(x) = ${rectaDelTotal(m)} · x`,
                blau: ['fix', 'preuGas', 'servei', 'comptador', 'preuImpost', 'tipusIva'],
            },
            {
                nivell: 2,
                text: `Una altra companyia et cobraria un terme fix de ${ALTRA.fix} € cada mes, i ${dec(ALTRA.preu, 3)} € per cada kWh. A partir de quants kWh al mes et sortiria més a compte?`,
                escriu: iguals,
                unitat: 'kWh',
                mira: 'full2',
                mostra: 'detallGas',
                pista: 'Si x són els kWh que gastes en un mes, escriu què et cobra cada companyia. Després, busca per a quin valor de la x et cobren el mateix.',
                perque: m =>
                    `Et sortiria més a compte a partir de {resposta} cada mes: el terme fix és més car, però cada kWh és més barat. En un any gastes {kwhAny}, uns ${Format.numero(m.valor('kwhAny') / 12, {})} cada mes. Per tant, pagaries menys.`,
                formula: m => [
                    `${m.numero('preuFix')} + ${dec(m.valor('preuGas'), 3)}x = ${ALTRA.fix} + ${dec(ALTRA.preu, 3)}x`,
                    `x = {${ALTRA.fix} − ${m.numero('preuFix')}}/{${dec(m.valor('preuGas'), 3)} − ${dec(ALTRA.preu, 3)}}`,
                ],
                blau: ['preuFix', 'preuGas'],
            },
            {
                nivell: 2,
                text: 'El servei de manteniment no és obligatori, i també en pagues l’IVA. Quin tant per cent del total de la factura és?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => (100 * m.valor('servei') * ivaDe(m)) / m.valor('total'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: ['detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'En primer lloc, afegeix el 21 % d’IVA al que pagues pel servei. Després, divideix el resultat entre el total.',
                perque: 'És un {resposta} del total. A l’estiu, la factura és més petita, però la quota del servei és la mateixa. Per tant, a l’estiu aquest tant per cent encara és més alt.',
                formula: m =>
                    `{${m.numero('servei')} · ${dec(ivaDe(m))}}/{${m.numero('total')}} = ${dec((m.valor('servei') * ivaDe(m)) / m.valor('total'), 3)}`,
                blau: ['servei', 'tipusIva', 'total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'L’anunci diu que, si compres una caldera nova, gastaràs «fins a un 30 % menys de gas». Amb quina caldera compara la caldera nova?',
                tria: [
                    'Amb una caldera de més de 20 anys',
                    'Amb la caldera que tens ara a casa',
                    'Amb la mitjana de totes les calderes',
                ],
                mira: 'tot',
                mostra: 'asterisc',
                pista: 'A l’anunci hi ha un asterisc (*). Busca la lletra petita que comença amb el mateix asterisc.',
                perque: 'Ho diu la lletra petita. A més, «fins a» vol dir que un 30 % és el màxim, i no el que estalviaràs tu. La instal·lació tampoc no hi està inclosa: l’has de pagar a part.',
            },
            {
                nivell: 3,
                text: 'Si passessis a la tarifa regulada, i gastessis el mateix gas, quants euros t’estalviaries en un any?',
                ajuda: 'Compta també l’IVA. Pots fer servir un full de càlcul.',
                escriu: estalviTur,
                unitat: '€',
                marge: 0.5,
                mira: 'tot',
                mostra: 'regulada',
                pista: 'Calcula la diferència entre els dos termes fixos, per a dotze mesos. Després, calcula la diferència entre els dos preus del kWh, per a tots els kWh d’un any: els trobaràs al primer full.',
                perque: 'T’estalviaries {resposta}. Gairebé tot l’estalvi surt del preu de cada kWh, que és molt més baix. Però el preu regulat pot pujar cada tres mesos. En canvi, el teu preu no canvia fins que s’acaba el contracte.',
                formula: m => [
                    `12 · (${m.numero('preuFix')} − ${m.numero('fixRegulat')}) + ${m.numero('kwhAny')} · (${dec(m.valor('preuGas'), 3)} − ${m.numero('preuTur')})`,
                    `${dec(estalviTur(m) / ivaDe(m))} · ${dec(ivaDe(m))} = ${dec(estalviTur(m))}`,
                ],
                font: 'Ordre ITC/1660/2009, que diu com es calcula la tarifa regulada del gas.',
                blau: ['fixRegulat', 'preuTur'],
            },
            {
                nivell: 3,
                text: `La caldera s’ha de revisar cada dos anys, i aquesta revisió et costaria uns ${REVISIO} €. Si pagues el servei de manteniment, quants euros pagues de més en dos anys?`,
                ajuda: 'Compta també l’IVA. Pots tocar el paper per acostar-t’hi.',
                escriu: m => quotesDosAnys(m) - REVISIO,
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'servei',
                pista: 'Calcula quant pagues de quota en dos anys, que són 24 mesos, i afegeix-hi l’IVA. Després, compara-ho amb el que costa una revisió.',
                perque: m =>
                    `Pagues {resposta} de més, perquè en dos anys la quota et costa ${dec(quotesDosAnys(m))} €. A canvi, et revisen la caldera cada any, i no cada dos anys. Però la revisió la pot fer qualsevol empresa autoritzada.`,
                font: 'Reial decret 1027/2007, el reglament de les instal·lacions tèrmiques dels edificis (RITE), IT 3.',
                blau: ['preuServei'],
            },
        ],
        final: {
            titol: 'Ja saps llegir una factura del gas',
            text: 'Quan arribi a casa teva una factura del gas, compara els kWh amb els de l’any passat, i mira si pagues algun servei que no vols. La part del paper que ara no es veu bé te la pots saltar.',
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'kwh',
                mira: 'lectures',
                pista: 'Per passar els m³ a kWh, multiplica els m³ de gas pel factor de conversió. Els dos nombres són al paper.',
            },
            {
                text: 'A casa teva fa olor de gas. A quin telèfon has de trucar?',
                toca: ['telUrgencies'],
                mira: 'telefons',
                pista: 'Una fuita de gas és perillosa, i no pot esperar. Busca un telèfon on contestin a qualsevol hora.',
                perque: 'Has de trucar al telèfon d’urgències. Però abans obre les finestres, tanca la clau del gas i surt de casa. No toquis cap interruptor, i truca des de fora.',
            },
            {
                falta: 'consum',
                mira: 'detallGas',
                pista: 'En aquesta línia hi ha els kWh que has gastat, i el preu de cada kWh. Multiplica aquests dos nombres.',
            },
            {
                text: 'Algú truca a la porta i et diu: «Inspecció del gas! Són 90 €, en efectiu.» Què has de fer?',
                tria: [
                    'No pagar: la inspecció es cobra a la factura',
                    'Pagar, perquè la inspecció és obligatòria',
                    'Pagar, si porta la roba de l’empresa',
                ],
                mira: 'inspeccio',
                pista: 'Al paper diu com es paga la inspecció. Busca aquesta línia.',
                perque: 'La inspecció es fa cada cinc anys. T’avisen per escrit, i la pagues a la factura. Per tant, si algú et demana diners a la porta, és una estafa.',
            },
            {
                text: 'Hi ha dues menes de tarifes: la tarifa regulada i les tarifes del mercat lliure. Quina tarifa tens tu?',
                toca: ['mercat'],
                mira: 'full2',
                pista: 'Busca la part del paper on hi ha les dades del contracte.',
                perque: 'Tens una tarifa del mercat lliure. Per tant, el preu el decideix l’empresa, i cada kWh et costa gairebé 9 cèntims. En canvi, el paper diu que amb la tarifa regulada, la TUR, en costa uns 5.',
            },
            {
                falta: 'iva',
                mira: 'detallImpostos',
                pista: m =>
                    `L’IVA és el ${m.text('tipusIva')} del nombre que hi ha a la mateixa línia. Per calcular-lo, multiplica aquest nombre per 0,${m.numero('tipusIva')}.`,
            },
            {
                text: 'Quants euros et costa el servei de manteniment en un any? No comptis l’IVA.',
                escriu: m => 12 * m.valor('preuServei'),
                unitat: '€',
                mira: 'detallServeis',
                pista: 'A la línia del servei hi ha el preu de cada mes. Multiplica aquest preu pels dotze mesos de l’any.',
                perque: 'El servei et costa {resposta} cada any, perquè són 12 mesos a {preuServei}. Ho pagues tant si fas servir el servei com si no.',
                blau: ['preuServei'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'A l’agost i al setembre no vas posar la calefacció, i vas gastar {kwhAgoSet}. En aquesta factura, quin tant per cent del gas has gastat per la calefacció?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => 100 * (1 - m.valor('kwhAgoSet') / m.valor('kwh')),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'grafic',
                pista: 'A l’estiu només gastes gas per a l’aigua calenta i la cuina, i a l’hivern en gastes el mateix per a aquestes dues coses. Per tant, tots els altres kWh són de la calefacció.',
                perque: 'Has gastat un {resposta} del gas per la calefacció: dos de cada tres kWh. Per això, si vols gastar menys gas, el primer que has de mirar és la calefacció.',
                formula: m =>
                    `1 − {${m.numero('kwhAgoSet')}}/{${m.numero('kwh')}} = ${dec(1 - m.valor('kwhAgoSet') / m.valor('kwh'), 3)}`,
                blau: ['kwh', 'kwhAgoSet'],
            },
            {
                nivell: 2,
                text: 'El paper diu que, si baixes la calefacció un grau, estalvies un {pctGrau}. Un dia que al carrer fa 7 °C, la baixes de 21 °C a 20 °C. Quin tant per cent estalvies?',
                ajuda: 'La calor que perd una casa és proporcional a la diferència de temperatura entre dins de casa i el carrer.',
                escriu: () => 100 / (21 - 7),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'consell',
                pista: 'Calcula quants graus de diferència hi ha entre dins de casa i el carrer, amb 21 °C i amb 20 °C. Després, compara les dues diferències.',
                perque: 'Estalvies un {resposta}. Per tant, el paper té raó: la diferència passa de 14 a 13 graus. En canvi, si al carrer fa 14 °C, estalvies el doble, perquè la diferència només és de 7 graus.',
                formula: '{21 − 20}/{21 − 7} = {1}/{14} = 0,071',
                blau: ['pctGrau'],
            },
            {
                nivell: 2,
                text: `La pròxima factura serà la del desembre i el gener. Si al carrer fa una mitjana de ${FRED} °C, quants euros hauràs de pagar?`,
                ajuda: 'Si x és la temperatura mitjana del carrer, la recta de regressió de les teves sis factures et diu quants kWh gastaràs:',
                dada: m => `y = ${m.numero('kwhAZero')} − ${Format.numero(-m.valor('kwhPerGrau'), {})}x`,
                escriu: m => ambKwh(m, segonsLaRecta(m)),
                unitat: '€',
                marge: 1,
                mira: 'full2',
                mostra: ['detallGas', 'detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'En primer lloc, calcula els kWh amb la recta. Després, calcula la factura sencera amb els preus d’aquest paper.',
                perque: m =>
                    `Hauràs de pagar uns {resposta}, gairebé el doble que ara. La recta de regressió no endevina el futur, però et serveix per saber, més o menys, quants diners has de guardar.`,
                formula: m => [
                    `${m.numero('kwhAZero')} − ${Format.numero(-m.valor('kwhPerGrau'), {})} · ${FRED} = ${Format.numero(segonsLaRecta(m), {})}`,
                    `${rectaDelTotal(m)} · ${Format.numero(segonsLaRecta(m), {})} = ${dec(ordenada(m) + pendent(m) * segonsLaRecta(m), 0)}`,
                ],
                blau: ['preuFix', 'preuGas', 'servei', 'comptador', 'preuImpost', 'tipusIva'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una caldera nova et costa {preuCaldera}, amb la instal·lació, i gasta un {menysGas} menys de gas que la teva. Quants anys trigaries a recuperar els diners?',
                ajuda: 'Compta també els impostos. Pots fer servir un full de càlcul.',
                escriu: m => Math.ceil(m.valor('preuCaldera') / estalviCaldera(m)),
                unitat: 'anys',
                marge: 0.8,
                mira: 'tot',
                mostra: 'comparacio',
                pista: 'Busca quants kWh gastes en un any, i calcula quant et costa cada kWh, amb els dos impostos. Així podràs saber quants euros t’estalvies cada any amb la caldera nova.',
                perque: m =>
                    `Trigaries {resposta}, perquè cada any només t’estalvies ${dec(estalviCaldera(m))} €. Una caldera dura, més o menys, els mateixos anys. Per tant, si la teva funciona bé, no la canviïs només per estalviar diners.`,
                formula: m => [
                    `${dec(m.valor('menysGas') / 100)} · ${m.numero('kwhAny')} · (${dec(m.valor('preuGas'), 3)} + ${m.numero('preuImpost')}) · ${dec(ivaDe(m))} = ${dec(estalviCaldera(m))}`,
                    `{${m.numero('preuCaldera')}}/{${dec(estalviCaldera(m))}} = ${dec(m.valor('preuCaldera') / estalviCaldera(m), 1)}`,
                ],
                blau: ['kwhAny'],
            },
            {
                nivell: 3,
                text: 'Una bomba de calor fa 3 kWh de calor amb 1 kWh de llum. En canvi, la teva caldera perd un 10 % del gas. Si la llum val 0,18 €/kWh, amb impostos, amb quin aparell pagues menys?',
                tria: ['Amb la bomba: costa la meitat', 'Amb la caldera: costa la meitat', 'Costa el mateix'],
                mira: 'tot',
                mostra: 'detallGas',
                pista: 'Calcula quant et costa 1 kWh de calor amb cada aparell. Recorda que també has d’afegir els impostos al preu del gas.',
                perque: 'Cada kWh de llum és més car que cada kWh de gas. Però la bomba no fabrica la calor, sinó que porta la calor del carrer cap a dins de casa. Cada kWh de calor costa:',
                formula: m => [
                    `{0,18}/{3} = 0,06`,
                    `{${dec(m.valor('preuGas'), 3)} · ${dec(ivaDe(m) * (1 + m.valor('preuImpost') / m.valor('preuGas')), 3)}}/{0,9} = ${dec(pendent(m) / 0.9)}`,
                ],
                blau: ['preuGas'],
            },
            {
                nivell: 3,
                text: 'El teu contracte s’acaba el 30 de juny de 2027. Si no dius res, què passarà?',
                tria: [
                    'Es renovarà, potser amb uns altres preus',
                    'Et tallaran el gas aquell dia',
                    'Passaràs a la tarifa regulada',
                ],
                mira: 'tot',
                mostra: 'contracte',
                pista: 'Busca aquesta data a les dades del contracte, i mira què hi diu al costat.',
                perque: 'El contracte es renova cada any. Si els preus canvien, l’empresa t’ha d’avisar un mes abans. A més, el contracte no té permanència. Per tant, pots marxar quan vulguis, sense pagar res.',
            },
        ],
        final: {
            titol: 'Ja saps fer servir una factura del gas',
            text: 'Si a casa teva teniu gas, busca a la factura el factor de conversió, els serveis que pagueu a part i la data de la pròxima inspecció.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
    const fila = (nom, id) => filaDe(nodes, nom, id);
    const mouGraus = {
        nom: 'Temperatura de casa',
        unitat: '°C',
        min: 16,
        max: 24,
        pas: 1,
        inici: () => GRAUS,
        canvia: graus => ({ lecturaAra: LECTURA_ABANS + gasAmb(graus) }),
    };
    const M3_PER_GRAU = gasAmb(GRAUS) - gasAmb(GRAUS - 1);
    const PRESSUPOST = 140; // €
    const prova = {
        nom: 'I si baixes un grau?',
        capcalera: {
            logo: 'gas',
            emissor: 'Gas Vilaexemple',
            titol: 'La factura, passada a net',
            detall: 'De l’1 d’octubre al 30 de novembre de 2026',
        },
        full: [
            {
                tipus: 'taula',
                files: [
                    { nom: 'Mesos facturats', nombres: ['mesos'] },
                    { nom: 'Total', nombres: ['total'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                id: 'blocConsum',
                titol: 'Gas gastat',
                columnes: ['m³', '× kWh/m³', '= kWh'],
                files: [fila('Ara', 'kwh'), { nom: 'Fa un any', nombres: [null, null, 'kwhPassat'] }],
            },
            PartsDelTotal.bloc(PARTS),
            {
                tipus: 'taula',
                id: 'blocGas',
                titol: 'Gas natural',
                columnes: ['quants', '× €', '= €'],
                files: [
                    fila('Terme fix (mesos)', 'fix'),
                    fila('Consum (kWh)', 'consum'),
                    { nom: 'Total', nombres: [null, null, 'gas'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                id: 'blocServeis',
                titol: 'Serveis i comptador',
                columnes: ['mesos', '× €/mes', '= €'],
                files: [
                    fila('Manteniment', 'servei'),
                    fila('Comptador', 'comptador'),
                    { nom: 'Total', nombres: [null, null, 'serveis'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Impost sobre hidrocarburs',
                columnes: ['kWh', '× €/kWh', '= €'],
                files: [fila('Consum', 'impost')],
            },
            {
                tipus: 'taula',
                titol: 'IVA',
                columnes: ['%', 'de', '= €'],
                files: [fila('Tota la resta', 'iva')],
            },
            {
                tipus: 'barres',
                titol: 'Consum de l’últim any, en kWh',
                barres: any.barres,
                mitjana: 'mitjana',
                files: [
                    { nom: 'Total de l’any', nombres: ['kwhAny'] },
                    { nom: 'Mitjana de cada factura', nombres: ['mitjana'] },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'rectaTotal',
                titol: 'El total, segons els kWh',
                x: { id: 'kwh', fins: 2000, pas: 100, marques: [0, 500, 1000, 1500, 2000] },
                eix: 50,
                corbes: [{ id: 'total', nom: 'Total', on: 1700 }],
                files: [
                    { nom: 'Energia gastada', nombres: ['kwh'] },
                    { nom: 'Total', nombres: ['total'], corba: 1 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'nuvol',
                titol: 'Les sis factures i la recta de regressió, en kWh',
                x: { id: 'tempFora', des: 8, fins: 28, pas: 1, marques: [10, 15, 20, 25] },
                eix: 500,
                punts: any.barres.map(({ id }) => [`temp${id}`, id]),
                corbes: [{ id: 'kwhRecta', nom: 'La recta', on: 18 }],
                files: [
                    { nom: 'Temperatura al carrer', nombres: ['tempFora'] },
                    { nom: 'Segons la recta', nombres: ['kwhRecta'], corba: 1 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaTur',
                titol: 'Un any de gas, si puja el preu regulat',
                x: { id: 'pujada', fins: 120, pas: 10, marques: [0, 40, 80, 120] },
                eix: 200,
                corbes: [
                    { id: 'anyContracte', nom: 'El teu contracte', on: 40 },
                    { id: 'anyTur', nom: 'Tarifa regulada', on: 50 },
                ],
                files: [
                    { nom: 'Pujada del preu regulat', nombres: ['pujada'] },
                    { nom: 'El teu contracte', nombres: ['anyContracte'], corba: 1 },
                    { nom: 'Tarifa regulada', nombres: ['anyTur'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaCaldera',
                titol: 'Els anys per recuperar una caldera nova',
                x: { id: 'kwhCasa', des: 3000, fins: 15000, pas: 200, marques: [3000, 6000, 9000, 12000, 15000] },
                eix: 10,
                corbes: [{ id: 'anysCaldera', nom: 'Anys', on: 5000 }],
                files: [
                    { nom: 'Gas de tot un any', nombres: ['kwhCasa'] },
                    { nom: 'Estalvi de cada any', nombres: ['estalviCaldera'] },
                    { nom: 'Per recuperar-los', nombres: ['anysCaldera'], corba: 1 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'A casa teva tens la calefacció a 21 °C. Baixa-la a 20 °C, i mira quants euros t’estalvies.',
                ajuda: 'Aquesta és la mateixa factura, passada a net. Aquí pots canviar els nombres, i veuràs com canvia el total.',
                mou: mouGraus,
                groc: ['m3'],
                fet: m => m.valor('m3') === gasAmb(GRAUS - 1),
                fins: GRAUS - 1,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocConsum',
                perque: 'Ara pagues {total} en lloc de {abans}. Per cada grau que baixes, la calefacció gasta, més o menys, un 7 % menys de gas.',
            },
            {
                text: 'Et dones de baixa del servei de manteniment. Treu els dos mesos que has pagat, i mira quants euros baixa el total.',
                mou: {
                    nom: 'Mesos amb el servei',
                    unitat: 'mesos',
                    min: 0,
                    max: 2,
                    pas: 1,
                    inici: m => m.valor('mesosServei'),
                    canvia: mesosServei => ({ mesosServei }),
                },
                fet: m => m.valor('mesosServei') === 0,
                fins: 0,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocServeis',
                perque: 'Ara pagues {total} en lloc de {abans}. El total baixa més que la quota del servei, perquè també t’estalvies l’IVA d’aquesta quota.',
            },
            {
                text: 'Amb la tarifa regulada, cada kWh val uns 0,05 €. Posa-hi aquest preu, i mira quants euros pagaries.',
                mou: {
                    nom: 'Preu de cada kWh',
                    unitat: '€/kWh',
                    min: 0.041,
                    max: 0.119,
                    pas: 0.003,
                    inici: m => m.valor('preuGas'),
                    canvia: preuGas => ({ preuGas }),
                },
                fet: m => m.valor('preuGas') === 0.05,
                fins: 0.05,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocGas',
                perque: 'Pagaries {total} en lloc de {abans}, amb la mateixa quantitat de gas. El preu regulat canvia cada tres mesos. Per tant, abans de canviar de tarifa, torna a comparar els preus.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `No vols pagar més de ${PRESSUPOST} € de gas. A quants graus pots posar la calefacció, com a màxim?`,
                mou: mouGraus,
                fet: primerCop('lecturaAra', M3_PER_GRAU, m => m.valor('total') <= PRESSUPOST),
                fins: 18,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'rectaTotal',
                perque: 'La pots posar a 18 °C, i pagaries {total}. Com que la gràfica és una recta, si baixes tres graus, estalvies el triple que si baixes un grau.',
            },
            {
                nivell: 2,
                text: 'La recta de regressió et diu quant gas gastaràs, segons la temperatura del carrer. A partir de quants graus et diu una cosa impossible?',
                mou: {
                    nom: 'Temperatura al carrer',
                    unitat: '°C',
                    min: 8,
                    max: 28,
                    pas: 1,
                    inici: m => m.valor('tempFora'),
                    canvia: tempFora => ({ tempFora }),
                },
                fet: primerCop('tempFora', -1, m => m.valor('kwhRecta') < 0),
                fins: 26,
                resultats: [{ id: 'kwhRecta', nom: 'Segons la recta' }],
                mira: 'nuvol',
                perque: 'A {tempFora}, la recta et diu que gastaràs {kwhRecta}, però no pots gastar una quantitat negativa. Una recta de regressió només és fiable a prop de les dades que has fet servir per calcular-la.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El preu de la tarifa regulada pot pujar cada tres mesos. Quin tant per cent hauria de pujar perquè et sortís més cara que el teu contracte?',
                mou: {
                    nom: 'Pujada del preu regulat',
                    unitat: '%',
                    decimals: 0,
                    min: 0,
                    max: 120,
                    pas: 2,
                    inici: m => m.valor('pujada'),
                    canvia: pujada => ({ pujada }),
                },
                fet: primerCop('pujada', -2, m => m.valor('anyTur') > m.valor('anyContracte')),
                fins: 82,
                resultats: [
                    { id: 'anyTur', nom: 'Un any, regulada' },
                    { id: 'anyContracte', nom: 'Un any, contracte' },
                ],
                mira: 'corbaTur',
                perque: 'Hauria de pujar un {pujada}. El teu contracte et dona tranquil·litat, perquè saps quin preu pagaràs. Però, amb els preus d’aquest paper, aquesta tranquil·litat et costa més de 300 € cada any.',
            },
            {
                nivell: 3,
                text: 'A casa teva, la caldera nova no et surt a compte. Quant gas hauria de gastar una casa, en un any, per recuperar els {preuCaldera} en deu anys?',
                mou: {
                    nom: 'Gas que gasta en un any',
                    unitat: 'kWh',
                    min: 3000,
                    max: 15000,
                    pas: 200,
                    inici: m => m.valor('kwhCasa'),
                    canvia: kwhCasa => ({ kwhCasa }),
                },
                fet: primerCop('kwhCasa', -200, m => m.valor('anysCaldera') <= 10),
                fins: 11200,
                resultats: [{ id: 'anysCaldera', nom: 'Per recuperar-los' }],
                mira: 'corbaCaldera',
                perque: 'Hauria de gastar uns {kwhCasa} cada any, com una casa gran, o una casa en un lloc molt fred. El gas i els anys són inversament proporcionals: amb el doble de gas, trigues la meitat d’anys.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total de la factura',
            text: 'El total depèn de tres coses: els graus de la calefacció, el preu de cada kWh i els serveis que has contractat a part.',
        },
    };

    return { nom: 'La factura del gas', grup: 'casa', nodes, investiga, practica, prova };
})();
