/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/gas.js
 * ROL: La factura del gas d'un pis amb calefacció: el comptador va en m³, es paga per
 *      kWh i hi ha un servei de manteniment que no és obligatori. L'empresa, el consum i
 *      els preus són inventats (semblants als del mercat lliure a finals de 2026); els
 *      impostos són els reals d'octubre i novembre de 2026: 0,65 €/GJ (0,00234 €/kWh)
 *      d'hidrocarburs i IVA del 21 %. La tarifa regulada (TUR 2) és a 0,0504 €/kWh.
 * DEPENDÈNCIES: js/motor/format.js, js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.gas = (() => {
    // Els m³ de dos mesos segons els graus de casa: l'aigua calenta i la cuina gasten sempre el
    // mateix; la calefacció, un 7 % més per cada grau (IDAE)
    const [AIGUA_I_CUINA, CALEFACCIO, GRAUS] = [28, 56, 21];
    const gasAmb = graus => Math.round(AIGUA_I_CUINA + CALEFACCIO * (1 + 0.07 * (graus - GRAUS)));

    const LECTURA_ABANS = 4382;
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
    };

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
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si a casa teniu gas, busca a la factura el factor de conversió, els serveis afegits i quan toca la pròxima inspecció.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
    const fila = (nom, id) => filaDe(nodes, nom, id);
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
        ],
        preguntes: [
            {
                text: 'Baixa la calefacció un grau, de 21 a 20. Quant t’estalvies?',
                ajuda: 'És la mateixa factura, passada a net: aquí els nombres es poden canviar.',
                mou: {
                    nom: 'Temperatura de casa',
                    unitat: '°C',
                    min: 16,
                    max: 24,
                    pas: 1,
                    inici: () => GRAUS,
                    canvia: graus => ({ lecturaAra: LECTURA_ABANS + gasAmb(graus) }),
                },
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
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els graus de la calefacció, el preu del kWh i els serveis que hi has afegit.',
        },
    };

    return { nom: 'La factura del gas', grup: 'casa', nodes, investiga, practica, prova };
})();
