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
            que: 'La suma de les sis barres del gràfic. Et farà falta si vols comparar ofertes d’altres empreses.',
        },
    });

    const nodes = {
        mesos: {
            nom: 'Mesos facturats',
            unitat: 'mesos',
            valor: 2,
            que: 'El gas se sol pagar cada dos mesos, com l’aigua.',
        },

        // Del comptador als kWh
        ...lecturesDelComptador(LECTURA_ABANS, LECTURA_ABANS + gasAmb(GRAUS)),
        m3: {
            nom: 'Gas gastat',
            unitat: 'm³',
            op: 'resta',
            de: ['lecturaAra', 'lecturaAbans'],
            que: 'La diferència entre les dues lectures. El comptador mesura el gas en m³, però es paga per kWh.',
        },
        factor: {
            nom: 'Factor de conversió',
            unitat: 'kWh/m³',
            valor: 11.75,
            que: 'L’energia que dona cada m³ de gas. Canvia una mica a cada factura, perquè el gas no sempre porta la mateixa energia.',
        },
        kwh: {
            nom: 'Energia gastada',
            unitat: 'kWh',
            op: 'producte',
            de: ['m3', 'factor'],
            que: 'Els m³ de gas, passats a kWh. És el que et cobren.',
        },

        // El gas
        ...quotaMensual({
            id: 'fix',
            preuId: 'preuFix',
            nom: 'Terme fix',
            preu: 9.5,
            que: 'El que pagues per tenir gas a casa, encara que no en gastis.',
        }),
        preuGas: { nom: 'Preu de cada kWh', unitat: '€/kWh', valor: 0.089 },
        consum: {
            nom: 'Import del gas gastat',
            unitat: '€',
            op: 'producte',
            de: ['kwh', 'preuGas'],
            que: 'El que pagues pel gas que has gastat. A l’hivern puja, sobretot per la calefacció.',
        },
        gas: {
            nom: 'Gas natural',
            unitat: '€',
            op: 'suma',
            de: ['fix', 'consum'],
            que: 'El que et cobren pel gas: una part fixa i els kWh que has gastat.',
        },

        // El servei i el comptador
        mesosServei: { nom: 'Mesos amb el servei', unitat: 'mesos', valor: 2 },
        ...quotaMensual({
            id: 'servei',
            preuId: 'preuServei',
            nom: 'Servei de manteniment',
            preu: 8.9,
            que: 'Una quota per tenir algú que et revisi i t’arregli la caldera. No és obligatori: te’n pots donar de baixa.',
            mesos: 'mesosServei',
        }),
        ...quotaMensual({
            id: 'comptador',
            preuId: 'preuComptador',
            nom: 'Lloguer del comptador',
            preu: 0.58,
            que: 'El comptador no és teu: és de la distribuïdora, i te’l lloga.',
        }),
        serveis: {
            nom: 'Serveis i comptador',
            unitat: '€',
            op: 'suma',
            de: ['servei', 'comptador'],
            que: 'Dues quotes fixes: la del servei de manteniment i la del comptador.',
        },
        fixos: { nom: 'Part fixa', unitat: '€', op: 'suma', de: ['fix', 'servei', 'comptador'] },

        // Impostos i total
        preuImpost: { nom: 'Impost de cada kWh', unitat: '€/kWh', decimals: 5, valor: 0.00234 },
        impost: {
            nom: 'Impost sobre hidrocarburs',
            unitat: '€',
            op: 'producte',
            de: ['kwh', 'preuImpost'],
            que: 'Un impost que també porten la gasolina i el gasoil. Aquí es paga per cada kWh.',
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
            que: 'El que et costa cada kWh si hi comptes tota la factura. A l’estiu surt més car, perquè la part fixa es reparteix entre menys kWh.',
        },

        // El consum de l'últim any
        ...any.nodes,
        kwhPassat: {
            nom: 'Mateix període de l’any passat',
            unitat: 'kWh',
            valor: 1074,
            que: 'El que vas gastar en els mateixos dos mesos, fa un any. És la millor comparació, perquè el gas depèn molt del fred.',
        },
        ...PartsDelTotal.nodes(PARTS),

        // ── El gas i el fred: la recta de regressió de les sis factures ────
        pctGrau: {
            nom: 'Estalvi de cada grau',
            unitat: '%',
            decimals: 0,
            valor: PER_GRAU,
            que: 'És una regla aproximada, per als dies de fred. Canvia segons la casa i la temperatura del carrer.',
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
            que: 'El que hi pagaries cada mes, encara que no gastessis gas.',
        },
        preuTur: {
            nom: 'Preu regulat del gas',
            unitat: '€/kWh',
            decimals: 6,
            valor: 0.050428,
            que: 'El que hi val cada kWh. Compara’l amb el del teu contracte, que és al detall de la factura.',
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
            text: 'Hi ha més de {nombres} nombres, i el gas es mesura d’una manera i es cobra d’una altra. En {passos} preguntes sabràs què estàs pagant.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'Quant has de pagar?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros.',
                perque: 'Has de pagar {total} per {mesos}: surt a {perMes} cada mes.',
            },
            {
                text: 'El comptador mesura el gas en m³. Quants n’has gastat?',
                toca: ['m3'],
                mira: 'lectures',
                pista: 'No és cap de les dues lectures, sinó la diferència.',
                perque: 'Has gastat {m3}: el que marca ara el comptador menys el que marcava fa dos mesos.',
                blau: ['lecturaAra', 'lecturaAbans'],
            },
            {
                text: 'Però el gas es paga per kWh, com la llum. Quin nombre passa els m³ a kWh?',
                toca: ['factor'],
                mira: 'lectures',
                pista: 'És el que multiplica els m³ i dona els kWh.',
                perque: 'El factor de conversió: {factor}. Amb ell, {m3} de gas són {kwh}. Canvia una mica a cada factura, perquè el gas no sempre porta la mateixa energia.',
                blau: ['m3', 'kwh'],
            },
            {
                text: 'Quina línia puja quan poses la calefacció?',
                toca: ['consum', 'gas'],
                mira: ['detallGas', 'detallServeis'],
                pista: 'Ha de ser una línia que depengui dels kWh.',
                perque: 'La del gas que has gastat: {consum}. El preu de cada kWh no canvia; el que puja a l’hivern són els kWh.',
                groc: ['consum'],
                blau: ['kwh', 'preuGas'],
            },
            {
                text: 'Troba una línia que pagaries encara que no gastessis gens de gas.',
                toca: ['fix', 'comptador', 'servei', 'serveis'],
                mira: ['detallGas', 'detallServeis'],
                pista: 'Busca una línia que no porti kWh.',
                perque: 'El terme fix, el servei i el comptador es paguen per mes. Aquí sumen {fixos}, i a l’estiu, el mateix.',
            },
            {
                text: 'Hi ha una línia que no és gas, ni comptador, ni cap impost. Quina?',
                toca: ['servei'],
                mira: ['detallGas', 'detallServeis', 'detallImpostos'],
                pista: 'Porta un nom que s’ha inventat l’empresa.',
                perque: 'Un servei de manteniment: {servei}. La caldera s’ha de revisar cada dos anys, però no cal pagar una quota cada mes. Te’n pots donar de baixa.',
            },
            {
                text: 'La ratlla és la mitjana de l’any. Quantes factures la passen?',
                tria: ['Dues', 'Quatre', 'Cap'],
                mira: 'grafic',
                pista: 'Compta les barres que arriben més amunt que la ratlla.',
                perque: 'Només les dues de l’hivern, quan hi ha calefacció. Per això la mitjana no diu si una factura és normal.',
                groc: ['kwhDesGen', 'kwhFebMar'],
                blau: ['mitjana'],
            },
            {
                text: 'És millor comparar amb els mateixos mesos de l’any passat. Has gastat més o menys?',
                tria: m => {
                    const diferencia = Format.text(m.valor('kwhPassat') - m.valor('kwh'), { unitat: 'kWh' });
                    return [`${diferencia} menys`, `${diferencia} més`, 'El mateix'];
                },
                mira: 'comparacio',
                pista: 'Compara les dues primeres línies.',
                perque: 'L’any passat, {kwhPassat}, i ara, {kwh}. Amb el gas, compara sempre hivern amb hivern.',
                groc: ['kwh'],
                blau: ['kwhPassat'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'A l’agost i al setembre vas gastar {kwhAgoSet}. Amb els mateixos preus, de quant va ser aquella factura?',
                escriu: m => ambKwh(m, m.valor('kwhAgoSet')),
                unitat: '€',
                marge: 0.05,
                mira: 'full2',
                mostra: ['detallGas', 'detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'Quines línies no canvien? Les altres depenen dels kWh. I l’IVA, de tot.',
                perque: '{resposta}: més de la meitat que ara, amb una tercera part del gas. Hi ha una part que pagues encara que no gastis res. Si x són els kWh, el total és la funció:',
                formula: m => `f(x) = ${rectaDelTotal(m)} · x`,
                blau: ['fix', 'preuGas', 'servei', 'comptador', 'preuImpost', 'tipusIva'],
            },
            {
                nivell: 2,
                text: `Una altra companyia cobra ${ALTRA.fix} € al mes i ${dec(ALTRA.preu, 3)} €/kWh. A partir de quants kWh al mes et sortiria més barata?`,
                escriu: iguals,
                unitat: 'kWh',
                mira: 'full2',
                mostra: 'detallGas',
                pista: 'Si x són els kWh d’un mes, què et cobra cada companyia? Busca amb quina x et cobren el mateix.',
                perque: m =>
                    `A partir de {resposta} cada mes, perquè el terme fix és més car, però cada kWh és més barat. En un any gastes {kwhAny}, uns ${Format.numero(m.valor('kwhAny') / 12, {})} al mes: et convindria.`,
                formula: m => [
                    `${m.numero('preuFix')} + ${dec(m.valor('preuGas'), 3)}x = ${ALTRA.fix} + ${dec(ALTRA.preu, 3)}x`,
                    `x = {${ALTRA.fix} − ${m.numero('preuFix')}}/{${dec(m.valor('preuGas'), 3)} − ${dec(ALTRA.preu, 3)}}`,
                ],
                blau: ['preuFix', 'preuGas'],
            },
            {
                nivell: 2,
                text: 'El servei de manteniment no és obligatori. Quin tant per cent de tota la factura és, amb el seu IVA?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => (100 * m.valor('servei') * ivaDe(m)) / m.valor('total'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: ['detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'En primer lloc, afegeix el 21 % d’IVA a la quota dels dos mesos. Després, compara-ho amb el total.',
                perque: 'Un {resposta}. I a l’estiu, amb una factura més petita, encara més, perquè la quota és sempre la mateixa.',
                formula: m =>
                    `{${m.numero('servei')} · ${dec(ivaDe(m))}}/{${m.numero('total')}} = ${dec((m.valor('servei') * ivaDe(m)) / m.valor('total'), 3)}`,
                blau: ['servei', 'tipusIva', 'total'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'L’anunci diu que, amb una caldera nova, gastaràs «fins a un 30 % menys de gas». Amb què ho compara?',
                tria: [
                    'Amb una caldera de més de 20 anys',
                    'Amb la que tens ara a casa',
                    'Amb la mitjana de totes les calderes',
                ],
                mira: 'tot',
                mostra: 'asterisc',
                pista: 'Hi ha un asterisc. Busca a on porta.',
                perque: 'Ho diu la lletra petita, a baix de tot. A més, «fins a» vol dir que un 30 % és el màxim, i no el que estalviaràs tu. I la instal·lació es paga a part.',
            },
            {
                nivell: 3,
                text: 'Amb el gas de tot un any, quant t’estalviaries si passessis a la tarifa regulada?',
                ajuda: 'Amb l’IVA. Ho pots fer amb un full de càlcul.',
                escriu: estalviTur,
                unitat: '€',
                marge: 0.5,
                mira: 'tot',
                mostra: 'regulada',
                pista: 'Compara el terme fix de dotze mesos i el preu de cada kWh. Els kWh d’un any són al primer full.',
                perque: '{resposta}. Gairebé tot ve del preu de cada kWh, que és molt més baix. En canvi, el preu regulat pot pujar cada tres mesos, i el del teu contracte, no.',
                formula: m => [
                    `12 · (${m.numero('preuFix')} − ${m.numero('fixRegulat')}) + ${m.numero('kwhAny')} · (${dec(m.valor('preuGas'), 3)} − ${m.numero('preuTur')})`,
                    `${dec(estalviTur(m) / ivaDe(m))} · ${dec(ivaDe(m))} = ${dec(estalviTur(m))}`,
                ],
                font: 'Ordre ITC/1660/2009, que diu com es calcula la tarifa regulada del gas.',
                blau: ['fixRegulat', 'preuTur'],
            },
            {
                nivell: 3,
                text: `La caldera d’un pis s’ha de revisar cada dos anys, i et costaria uns ${REVISIO} €. Amb el servei de manteniment, quant pagues de més en dos anys?`,
                ajuda: 'Amb l’IVA. Toca el paper per acostar-t’hi.',
                escriu: m => quotesDosAnys(m) - REVISIO,
                unitat: '€',
                marge: 0.05,
                mira: 'tot',
                mostra: 'servei',
                pista: 'La quota és de cada mes i no porta IVA. Quants mesos són dos anys?',
                perque: m =>
                    `{resposta}: dos anys de quota són ${dec(quotesDosAnys(m))} €. A canvi, te la revisen cada any, i no cada dos. La revisió la pot fer qualsevol empresa autoritzada.`,
                font: 'Reial decret 1027/2007, el reglament de les instal·lacions tèrmiques dels edificis (RITE), IT 3.',
                blau: ['preuServei'],
            },
        ],
        final: {
            titol: 'Ja la saps llegir',
            text: 'Quan te n’arribi una, compara els kWh amb els de fa un any i mira si hi ha cap servei que no vulguis. El que ara es veu fluix te’l pots saltar.',
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'kwh',
                mira: 'lectures',
                pista: 'Multiplica els m³ pel factor de conversió.',
            },
            {
                text: 'A casa fa olor de gas. A quin telèfon truques?',
                toca: ['telUrgencies'],
                mira: 'telefons',
                pista: 'No pot esperar: ha de contestar a qualsevol hora.',
                perque: 'Al d’urgències. Però abans obre les finestres, tanca la clau del gas i surt. No toquis cap interruptor, i truca des de fora.',
            },
            {
                falta: 'consum',
                mira: 'detallGas',
                pista: 'Multiplica els kWh pel preu de cada kWh.',
            },
            {
                text: 'Truquen a la porta: «Inspecció del gas! Són 90 €, en efectiu.» Què fas?',
                tria: [
                    'No pagar: la de debò es cobra a la factura',
                    'Pagar, perquè la inspecció és obligatòria',
                    'Pagar, si porta la roba de l’empresa',
                ],
                mira: 'inspeccio',
                pista: 'Al paper hi diu com es paga.',
                perque: 'La inspecció és cada cinc anys, t’avisen per escrit i va a la factura. Si et demanen diners a la porta, és una estafa.',
            },
            {
                text: 'Tens la tarifa regulada o una del mercat lliure?',
                toca: ['mercat'],
                mira: 'full2',
                pista: 'És una dada del contracte.',
                perque: 'Del mercat lliure: el preu el posa l’empresa. Aquí, cada kWh val gairebé 9 cèntims; a la tarifa regulada, la TUR, ara en val uns 5.',
            },
            {
                falta: 'iva',
                mira: 'detallImpostos',
                pista: m =>
                    `El ${m.text('tipusIva')} d’un nombre és aquest nombre multiplicat per 0,${m.numero('tipusIva')}.`,
            },
            {
                text: 'Quant costa el servei de manteniment en un any, sense comptar l’IVA?',
                escriu: m => 12 * m.valor('preuServei'),
                unitat: '€',
                mira: 'detallServeis',
                pista: 'Aquí n’hi ha dos mesos, i un any en té dotze.',
                perque: '12 × {preuServei} són {resposta} cada any, tant si l’has fet servir com si no.',
                blau: ['preuServei'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'A l’agost i al setembre, sense calefacció, vas gastar {kwhAgoSet}. En aquesta factura, quin tant per cent del gas és de la calefacció?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => 100 * (1 - m.valor('kwhAgoSet') / m.valor('kwh')),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'grafic',
                pista: 'L’aigua calenta i la cuina gasten el mateix tot l’any. Els altres kWh, d’on venen?',
                perque: 'Un {resposta}: dos de cada tres kWh. A l’estiu només queden l’aigua calenta i la cuina. Per això, per gastar menys, el primer que has de mirar és la calefacció.',
                formula: m =>
                    `1 − {${m.numero('kwhAgoSet')}}/{${m.numero('kwh')}} = ${dec(1 - m.valor('kwhAgoSet') / m.valor('kwh'), 3)}`,
                blau: ['kwh', 'kwhAgoSet'],
            },
            {
                nivell: 2,
                text: 'El paper diu que un grau menys de calefacció estalvia un {pctGrau}. Un dia que al carrer fa 7 °C, passes de 21 a 20 °C. Quin tant per cent estalvies?',
                ajuda: 'La calor que perd una casa és proporcional a la diferència de temperatura entre dins i fora.',
                escriu: () => 100 / (21 - 7),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'consell',
                pista: 'Quants graus de diferència hi ha entre dins i fora amb 21 °C? I amb 20 °C?',
                perque: 'Un {resposta}: el paper té raó. La diferència passa de 14 a 13 graus. En canvi, un dia que al carrer fa 14 °C, estalvies el doble, perquè la diferència només és de 7.',
                formula: '{21 − 20}/{21 − 7} = {1}/{14} = 0,071',
                blau: ['pctGrau'],
            },
            {
                nivell: 2,
                text: `La pròxima factura serà la del desembre i el gener. Si al carrer fa ${FRED} °C de mitjana, de quant serà?`,
                ajuda: 'Si x és la temperatura mitjana, la recta de regressió de les teves sis factures dona els kWh:',
                dada: m => `y = ${m.numero('kwhAZero')} − ${Format.numero(-m.valor('kwhPerGrau'), {})}x`,
                escriu: m => ambKwh(m, segonsLaRecta(m)),
                unitat: '€',
                marge: 1,
                mira: 'full2',
                mostra: ['detallGas', 'detallServeis', 'detallImpostos', 'detallTotal'],
                pista: 'En primer lloc, troba els kWh amb la recta. Després, fes la factura amb els preus d’aquest paper.',
                perque: m =>
                    `Uns {resposta}: gairebé el doble que ara. Una recta de regressió no endevina res, però et diu quants diners has de guardar.`,
                formula: m => [
                    `${m.numero('kwhAZero')} − ${Format.numero(-m.valor('kwhPerGrau'), {})} · ${FRED} = ${Format.numero(segonsLaRecta(m), {})}`,
                    `${rectaDelTotal(m)} · ${Format.numero(segonsLaRecta(m), {})} = ${dec(ordenada(m) + pendent(m) * segonsLaRecta(m), 0)}`,
                ],
                blau: ['preuFix', 'preuGas', 'servei', 'comptador', 'preuImpost', 'tipusIva'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una caldera nova val {preuCaldera}, instal·lada, i gasta un {menysGas} menys que la teva. En quants anys recuperes els diners?',
                ajuda: 'Amb els impostos. Ho pots fer amb un full de càlcul.',
                escriu: m => Math.ceil(m.valor('preuCaldera') / estalviCaldera(m)),
                unitat: 'anys',
                marge: 0.8,
                mira: 'tot',
                mostra: 'comparacio',
                pista: 'Quants kWh gastes en un any, i quant et costa cada un, amb l’impost i l’IVA?',
                perque: m =>
                    `En {resposta}: cada any estalvies ${dec(estalviCaldera(m))} €. És, més o menys, el que dura una caldera. Si la teva va bé, no la canviïs només pels diners.`,
                formula: m => [
                    `${dec(m.valor('menysGas') / 100)} · ${m.numero('kwhAny')} · (${dec(m.valor('preuGas'), 3)} + ${m.numero('preuImpost')}) · ${dec(ivaDe(m))} = ${dec(estalviCaldera(m))}`,
                    `{${m.numero('preuCaldera')}}/{${dec(estalviCaldera(m))}} = ${dec(m.valor('preuCaldera') / estalviCaldera(m), 1)}`,
                ],
                blau: ['kwhAny'],
            },
            {
                nivell: 3,
                text: 'Una bomba de calor fa 3 kWh de calor amb 1 kWh de llum. La teva caldera perd un 10 % del gas. Si la llum val 0,18 €/kWh, amb què escalfes més barat?',
                tria: ['Amb la bomba: costa la meitat', 'Amb la caldera: costa la meitat', 'Costa el mateix'],
                mira: 'tot',
                mostra: 'detallGas',
                pista: 'Calcula què costa 1 kWh de calor de cada manera. El kWh de gas també porta impostos.',
                perque: 'La llum és més cara que el gas, però la bomba no fabrica la calor: porta cap a dins la del carrer. Cada kWh de calor costa:',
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
                pista: 'Mira què diu el paper al costat d’aquesta data.',
                perque: 'Es renova cada any. Si els preus canvien, t’han d’avisar un mes abans. Com que no tens permanència, llavors, o quan vulguis, te’n pots anar sense pagar res.',
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si a casa teniu gas, busca a la factura el factor de conversió, els serveis afegits i quan toca la pròxima inspecció.',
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
                text: 'Baixa la calefacció un grau, de 21 a 20. Quant t’estalvies?',
                ajuda: 'És la mateixa factura, passada a net: aquí els nombres es poden canviar.',
                mou: mouGraus,
                groc: ['m3'],
                fet: m => m.valor('m3') === gasAmb(GRAUS - 1),
                fins: GRAUS - 1,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocConsum',
                perque: 'Pagues {total} en comptes de {abans}. Cada grau de menys estalvia, més o menys, un 7 % de la calefacció.',
            },
            {
                text: 'Dona’t de baixa del servei de manteniment: treu-ne els dos mesos. Quant baixa el total?',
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
                perque: 'Pagues {total} en comptes de {abans}. Baixa més que la quota, perquè també t’estalvies l’IVA del servei.',
            },
            {
                text: 'A la tarifa regulada, cada kWh val uns 0,05 €. Posa’l a aquest preu: quant pagaries?',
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
                perque: 'Pagaries {total} en comptes de {abans}, amb el mateix gas. El preu regulat canvia cada tres mesos: compara’l abans de passar-t’hi.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `No vols pagar més de ${PRESSUPOST} €. A quants graus, com a màxim, pots posar la calefacció?`,
                mou: mouGraus,
                fet: primerCop('lecturaAra', M3_PER_GRAU, m => m.valor('total') <= PRESSUPOST),
                fins: 18,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'rectaTotal',
                perque: 'A 18 °C: pagaries {total}. Com que la gràfica és una recta, baixar tres graus estalvia el triple que baixar-ne un.',
            },
            {
                nivell: 2,
                text: 'La recta de regressió diu quant gas gastaràs, segons la temperatura del carrer. A partir de quants graus diu una cosa impossible?',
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
                perque: 'A {tempFora}, dona {kwhRecta}: no pots gastar kWh negatius. A l’estiu, l’aigua calenta i la cuina continuen gastant. Una recta de regressió només és fiable a prop de les dades que la fan.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'El preu de la tarifa regulada pot pujar cada tres mesos. Quant hauria de pujar perquè et sortís més cara que el teu contracte?',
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
                perque: 'Un {pujada}. El teu contracte et dona tranquil·litat, perquè saps què pagaràs. Però ara mateix, aquesta tranquil·litat val més de 300 € l’any.',
            },
            {
                nivell: 3,
                text: 'A casa teva, la caldera nova no surt a compte. Quant gas hauria de gastar una casa per recuperar els {preuCaldera} en deu anys?',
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
                perque: 'Uns {kwhCasa} l’any: una casa gran, o en un lloc molt fred. Amb el doble de gas, la meitat d’anys, perquè són inversament proporcionals.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els graus de la calefacció, el preu del kWh i els serveis que hi has afegit.',
        },
    };

    return { nom: 'La factura del gas', grup: 'casa', nodes, investiga, practica, prova };
})();
