/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/llum.js
 * ROL: La factura de la llum: els nombres, les preguntes i la còpia neta. La
 *      factura tal com arriba a casa és a llum-paper.js. L'empresa, el consum i els
 *      preus són inventats; l'estructura, els horaris i els impostos són els reals:
 *      tarifa 2.0TD, impost elèctric del 5,11269632 % sobre potència, energia i bo
 *      social, i IVA del 21 % sobre tot (novembre i desembre de 2026).
 *      A Batxillerat, el total és una funció dels kWh i els impostos van un darrere l'altre;
 *      a la universitat, què decideix la companyia, què no i què surt més a compte.
 * DEPENDÈNCIES: js/motor/format.js, js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.llum = (() => {
    const POTENCIES = [
        { clau: 'Punta', preu: 0.098, quan: 'De 8 a 24 h, els dies feiners.' },
        { clau: 'Vall', preu: 0.046, quan: 'De 0 a 8 h, els caps de setmana i els festius.' },
    ];
    const PERIODES = [
        {
            clau: 'Punta',
            kwh: 70,
            preu: 0.205,
            quan: 'Les hores més cares: de 10 a 14 h i de 18 a 22 h, els dies feiners.',
        },
        {
            clau: 'Pla',
            kwh: 62,
            preu: 0.142,
            quan: 'Les hores de preu intermedi: de 8 a 10 h, de 14 a 18 h i de 22 a 24 h, els dies feiners.',
        },
        {
            clau: 'Vall',
            kwh: 98,
            preu: 0.095,
            quan: 'Les hores més barates: de 0 a 8 h, els caps de setmana i els festius.',
        },
    ];
    // Els onze mesos d'abans; el dotzè és el d'aquesta factura (kwhTotal).
    const MESOS = [
        ['Des', 'al desembre', 262],
        ['Gen', 'al gener', 281],
        ['Feb', 'al febrer', 254],
        ['Mar', 'al març', 226],
        ['Abr', 'a l’abril', 198],
        ['Mai', 'al maig', 181],
        ['Jun', 'al juny', 192],
        ['Jul', 'al juliol', 243],
        ['Ago', 'a l’agost', 231],
        ['Set', 'al setembre', 187],
        ['Oct', 'a l’octubre', 215],
    ];
    const PARTS = [
        { id: 'energia', pct: 'pctEnergia', nom: 'Energia' },
        { id: 'fix', pct: 'pctFix', nom: 'Part fixa' },
        { id: 'impostos', pct: 'pctImpostos', nom: 'Impostos' },
    ];
    const claus = (prefix, llista) => llista.map(({ clau }) => prefix + clau);
    const enPeriode = clau => `en període ${clau.toLowerCase()}`;
    const barres = [...MESOS.map(([clau]) => 'mes' + clau), 'kwhTotal'];
    const euros = (x, decimals = 2) => Format.text(x, { unitat: '€', decimals });

    const nodes = {
        dies: {
            nom: 'Dies facturats',
            unitat: 'dies',
            valor: 30,
            que: 'Els dies que cobreix la factura. Si un mes en cobreix més, és normal que surti més cara.',
        },

        // La potència: es paga per dia, gastis el que gastis
        ...perCada(POTENCIES, ({ clau, preu, quan }) => ({
            [`kw${clau}`]: { nom: `kW contractats ${enPeriode(clau)}`, unitat: 'kW', valor: 3.45 },
            [`preuKw${clau}`]: { nom: 'Preu de cada kW, cada dia', unitat: '€/kW·dia', valor: preu },
            [`potencia${clau}`]: {
                nom: `Potència ${enPeriode(clau)}`,
                unitat: '€',
                op: 'producte',
                de: [`kw${clau}`, 'dies', `preuKw${clau}`],
                que: `${quan} Pagues cada kW que tens contractat, cada dia.`,
            },
        })),
        potencia: {
            nom: 'Potència contractada',
            unitat: '€',
            op: 'suma',
            de: claus('potencia', POTENCIES),
            que: 'El que pagues per poder tenir uns quants aparells engegats alhora. Es paga per dia: no depèn de la llum que gastes.',
        },

        // L'energia: es paga pel que has gastat
        ...perCada(PERIODES, ({ clau, kwh, preu, quan }) => ({
            [`kwh${clau}`]: { nom: `kWh gastats ${enPeriode(clau)}`, unitat: 'kWh', valor: kwh },
            [`preu${clau}`]: { nom: `Preu del kWh ${enPeriode(clau)}`, unitat: '€/kWh', valor: preu },
            [`energia${clau}`]: {
                nom: `Energia ${enPeriode(clau)}`,
                unitat: '€',
                op: 'producte',
                de: [`kwh${clau}`, `preu${clau}`],
                que: quan,
            },
        })),
        kwhTotal: {
            nom: 'Energia gastada aquest mes',
            unitat: 'kWh',
            op: 'suma',
            de: claus('kwh', PERIODES),
            que: 'La llum que has gastat, en kWh. 1 kWh és el que gasta una estufa petita en una hora.',
        },
        energia: {
            nom: 'Energia consumida',
            unitat: '€',
            op: 'suma',
            de: claus('energia', PERIODES),
            que: 'El que pagues per la llum que has gastat. Baixa si en gastes menys o si la gastes a les hores barates.',
        },

        // Altres conceptes
        preuBoSocial: { nom: 'Aportació de cada dia', unitat: '€/dia', valor: 0.0247 },
        boSocial: {
            nom: 'Finançament del bo social',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuBoSocial'],
            que: 'Una aportació de pocs cèntims al dia, a totes les factures. Paga el descompte que tenen les famílies vulnerables.',
        },
        preuComptador: { nom: 'Lloguer de cada dia', unitat: '€/dia', valor: 0.0266 },
        comptador: {
            nom: 'Lloguer del comptador',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuComptador'],
            que: 'El comptador no és teu: és de l’empresa que porta la llum fins a casa, i te’l lloga.',
        },
        altres: {
            nom: 'Altres conceptes',
            unitat: '€',
            op: 'suma',
            de: ['boSocial', 'comptador'],
            que: 'Dos imports petits que surten a gairebé totes les factures.',
        },

        // Impostos
        baseImpost: {
            nom: 'Potència, energia i bo social',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'boSocial'],
        },
        tipusImpost: { nom: 'Tant per cent de l’impost', unitat: '%', valor: 5.11269632 },
        impost: {
            nom: 'Impost elèctric',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusImpost', 'baseImpost'],
            que: 'Un impost que només té l’electricitat.',
        },
        baseIva: {
            nom: 'Tota la resta de la factura',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'boSocial', 'comptador', 'impost'],
        },
        tipusIva: { nom: 'Tant per cent de l’IVA', unitat: '%', decimals: 0, valor: 21 },
        iva: {
            nom: 'IVA',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusIva', 'baseIva'],
            ...COMUNES.ivaGeneral,
        },
        impostos: {
            nom: 'Impostos',
            unitat: '€',
            op: 'suma',
            de: ['impost', 'iva'],
            ...COMUNES.impostos,
        },
        total: {
            nom: 'Import total de la factura',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'altres', 'impostos'],
            que: 'El que has de pagar, amb tot inclòs. És la suma de quatre imports.',
        },
        costDia: {
            nom: 'Cost mitjà de cada dia',
            unitat: '€',
            op: 'quocient',
            de: ['total', 'dies'],
            que: 'El total, repartit entre els dies de la factura. Va bé per comparar dues factures que no duren el mateix.',
        },

        // El consum de l'últim any
        ...perCada(MESOS, ([clau, quan, valor]) => ({
            [`mes${clau}`]: {
                nom: `Energia gastada ${quan}`,
                unitat: 'kWh',
                valor,
                que: 'Com més alta és la barra, més llum vas gastar aquell mes.',
            },
        })),
        kwhAny: {
            nom: 'Energia gastada en 12 mesos',
            unitat: 'kWh',
            op: 'suma',
            de: barres,
            que: 'La suma de les dotze barres del gràfic. Et farà falta si vols comparar ofertes d’altres empreses.',
        },
        mesosAny: { nom: 'Mesos de l’any', unitat: 'mesos', valor: barres.length },
        mitjana: {
            nom: 'Mitjana de cada mes',
            unitat: 'kWh',
            op: 'quocient',
            de: ['kwhAny', 'mesosAny'],
            que: 'El que hauries gastat cada mes si tots els mesos fossin iguals. Al gràfic és la ratlla.',
        },

        // On van els diners
        fix: { nom: 'Part fixa', unitat: '€', op: 'suma', de: ['potencia', 'boSocial', 'comptador'] },
        ...PartsDelTotal.nodes(PARTS),

        // ── A on van els diners, segons la factura ─────────────────────────
        pctPeatges: { nom: 'Peatges de transport i distribució', unitat: '%', decimals: 1, valor: 16.4 },
        pctCarrecs: { nom: 'Càrrecs', unitat: '%', decimals: 1, valor: 10.9 },
        noDecideix: opera('Peatges, càrrecs i impostos', '%', 'suma', ['pctPeatges', 'pctCarrecs', 'pctImpostos'], {
            decimals: 1,
        }),
        diesAny: { nom: 'Dies d’un any', unitat: 'dies', valor: 365 },
        boSocialAny: opera('Bo social, en un any', '€', 'producte', ['diesAny', 'preuBoSocial']),

        // ── Dos impostos, un darrere l'altre ───────────────────────────────
        impostosJunts: opera('Els dos impostos, com un de sol', '%', 'taxesJuntes', ['tipusImpost', 'tipusIva']),
        kwhMes: opera('Un kWh de punta més, amb impostos', '€', 'apuja', ['preuPunta', 'impostosJunts']),
        preuMitja: opera('Preu mitjà de cada kWh', '€/kWh', 'quocient', ['energia', 'kwhTotal']),

        // ── Si canvia el preu de l'energia o l'IVA ─────────────────────────
        pujada: { nom: 'El que puja l’energia', unitat: '%', decimals: 0, valor: 10 },
        pujadaEnergia: opera('El que puja l’energia, en euros', '€', 'percentatge', ['pujada', 'energia']),
        pujadaTotal: opera('El que puja el total', '€', 'apuja', ['pujadaEnergia', 'impostosJunts']),
        pctPujada: opera('El que puja el total, en tant per cent', '%', 'proporcio', ['pujadaTotal', 'total'], {
            decimals: 1,
        }),
        cent: { nom: 'Una factura de 100 €, sense IVA', unitat: '€', decimals: 0, valor: 100 },
        ivaRebaixat: { nom: 'L’IVA, rebaixat', unitat: '%', decimals: 0, valor: 10 },
        ambIva: opera('La mateixa factura, amb l’IVA d’ara', '€', 'apuja', ['cent', 'tipusIva'], { decimals: 0 }),
        ambIvaRebaixat: opera('I amb l’IVA rebaixat', '€', 'apuja', ['cent', 'ivaRebaixat'], { decimals: 0 }),
        baixadaIva: opera('El que baixa el total', '%', 'rebaixa', ['ambIva', 'ambIvaRebaixat'], { decimals: 1 }),

        // ── Passar consum a les hores barates ──────────────────────────────
        kwhPassats: { nom: 'kWh que passes de la punta a la vall', unitat: 'kWh', valor: 20 },
        cadaPassat: opera('El que t’estalvies amb cada un', '€/kWh', 'resta', ['preuPunta', 'preuVall']),
        passats: opera('El que baixa l’energia', '€', 'producte', ['kwhPassats', 'cadaPassat']),
        estalviVall: opera('El que baixa el total, amb els impostos', '€', 'apuja', ['passats', 'impostosJunts']),

        // ── Una altra companyia, que ven tots els kWh al mateix preu ───────
        preuUnic: { nom: 'Preu únic de cada kWh', unitat: '€/kWh', valor: 0.139 },
        energiaUnica: opera('Energia, amb el preu únic', '€', 'producte', ['kwhTotal', 'preuUnic']),
        baseImpostUnica: opera('Potència, energia i bo social, amb el preu únic', '€', 'suma', [
            'potencia',
            'energiaUnica',
            'boSocial',
        ]),
        impostUnic: opera('Impost elèctric, amb el preu únic', '€', 'percentatge', ['tipusImpost', 'baseImpostUnica']),
        baseIvaUnica: opera('Tot, menys l’IVA, amb el preu únic', '€', 'suma', [
            'baseImpostUnica',
            'comptador',
            'impostUnic',
        ]),
        ivaUnic: opera('IVA, amb el preu únic', '€', 'percentatge', ['tipusIva', 'baseIvaUnica']),
        totalUnic: opera('Total, amb el preu únic', '€', 'suma', ['baseIvaUnica', 'ivaUnic']),
        estalviUnic: opera('El que t’estalviaries amb el preu únic', '€', 'resta', ['total', 'totalUnic']),

        // ── Carregar un cotxe elèctric a casa ──────────────────────────────
        km: { nom: 'Quilòmetres de cada mes', unitat: 'km', valor: 0 },
        consumCotxe: { nom: 'El que gasta el cotxe cada 100 km', unitat: 'kWh', valor: 15 },
        kwhCotxe: opera('El que gasta el cotxe cada mes', 'kWh', 'percentatge', ['consumCotxe', 'km']),
        ...perCada(['Punta', 'Vall'], clau => ({
            [`carrega${clau}`]: opera(`Carregar el cotxe ${enPeriode(clau)}`, '€', 'producte', [
                'kwhCotxe',
                `preu${clau}`,
            ]),
            [`cotxe${clau}`]: opera(`Carregar el cotxe ${enPeriode(clau)}, amb impostos`, '€', 'apuja', [
                `carrega${clau}`,
                'impostosJunts',
            ]),
            [`total${clau}`]: opera(`Total, amb el cotxe carregat ${enPeriode(clau)}`, '€', 'suma', [
                'total',
                `cotxe${clau}`,
            ]),
        })),
    };

    // ── Les fórmules, amb els nombres de la factura ────────────────────────
    const senseZeros = text => text.replace(/0+$/, '');
    const perU = x => senseZeros(tantPerU(100 + x, 4));
    /** Pagar un impost és multiplicar: «1,0511» i «1,21»; i els dos alhora, «1,2719». */
    const factors = m => ['tipusImpost', 'tipusIva'].map(id => perU(m.valor(id)));
    const factorJunts = m => perU(m.valor('impostosJunts'));
    /** El total com a funció dels kWh d'uns quants períodes: «T(x) = 43,89 + 0,261x». */
    function rectaDelTotal(m, ids) {
        const zero = m.amb(Object.fromEntries(ids.map(id => [id, 0])));
        const kwh = ids.reduce((suma, id) => suma + m.valor(id), 0);
        const pendent = (m.valor('total') - zero.valor('total')) / kwh;
        return `T(x) = ${zero.numero('total')} + ${senseZeros(Format.numero(pendent, { decimals: 3 }))}x`;
    }

    const investiga = {
        obre: {
            titol: 'Ha arribat la factura de la llum',
            text: 'Hi ha més de {nombres} nombres, però no cal entendre’ls tots. En {passos} preguntes sabràs on has de mirar i d’on surt cada euro.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'Quant has de pagar?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros.',
                perque: 'Has de pagar {total}. A les factures, el total acostuma a ser el nombre escrit més gros.',
            },
            {
                text: 'Quants dies cobreix aquesta factura?',
                toca: ['dies', 'periode'],
                mira: 'dades',
                pista: 'No és cap data sola. Busca un nombre de dies.',
                perque: 'Cobreix {dies}. Si una factura cobreix més dies que una altra, és normal que surti més cara.',
            },
            {
                text: 'El total és la suma de quatre imports. Quin és el més gros?',
                toca: ['energia'],
                mira: 'resum',
                pista: 'Compara els quatre imports que hi ha a sobre del total.',
                perque: 'L’energia: {energia}, més de la meitat. És el que pagues per la llum que has gastat.',
            },
            {
                text: 'El preu de l’energia canvia segons l’hora. En quin període és més barata?',
                toca: ['preuVall'],
                mira: 'detallEnergia',
                pista: 'Compara els tres preus: són els nombres que porten €/kWh.',
                perque: 'A la vall: de 0 a 8 h, els caps de setmana i els festius. Cada kWh hi costa menys de la meitat que a la punta.',
                blau: ['preuPunta', 'preuPla'],
            },
            {
                text: 'Una estufa petita gasta 1 kWh cada hora. Quant costa tenir-la una hora engegada, en període punta?',
                tria: m => [
                    euros(m.valor('preuPunta'), 3),
                    euros(m.valor('preuVall'), 3),
                    euros(m.valor('energiaPunta')),
                ],
                mira: 'detallEnergia',
                pista: 'Mira la línia de la punta: què val 1 kWh? Els zeros del final no compten.',
                perque: 'És el preu de la punta, {preuPunta}. Tu hi has gastat {kwhPunta}, i per això pagues {energiaPunta}.',
                groc: ['energiaPunta'],
                blau: ['kwhPunta', 'preuPunta'],
            },
            {
                text: 'Troba una línia que no depengui de la llum que gastes.',
                toca: ['potencia', 'potenciaPunta', 'potenciaVall', 'altres', 'boSocial', 'comptador'],
                mira: ['detallPotencia', 'detallEnergia', 'detallAltres'],
                pista: 'Els kWh són la llum que gastes. Busca una línia que no en porti.',
                perque: 'La potència, el bo social i el comptador es paguen per dia: aquí sumen {fix}. Per això també arriba factura quan el pis és buit.',
            },
            {
                text: 'Hi ha dos impostos. Quin és el més car?',
                toca: ['iva'],
                mira: 'detallImpostos',
                pista: 'Compara les dues línies que porten un tant per cent.',
                perque: 'L’IVA: {iva}. És el {tipusIva} de tota la resta de la factura, fins i tot de l’altre impost.',
                blau: ['tipusIva', 'baseIva'],
            },
            {
                text: 'Quin mes vas gastar més llum?',
                toca: ['mesGen'],
                mira: 'grafic',
                pista: 'Busca la barra més alta.',
                perque: 'Al gener: {mesGen}. A l’hivern fa més fred i es fa fosc abans. La ratlla és la mitjana de l’any, {mitjana}.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una estufa petita gasta 1 kWh cada hora. Si l’engegues una hora més, en període punta, quant puja el total?',
                ajuda: 'Amb els impostos. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('kwhMes'),
                unitat: '€',
                mira: 'full2',
                mostra: ['detallEnergia', 'detallAltres', 'detallImpostos'],
                pista: 'El kWh val {preuPunta}, però se li apliquen dos impostos, un darrere l’altre.',
                perque: 'Puja {kwhMes}, més del que diu el preu: també pagues l’impost elèctric i, després, l’IVA, que es calcula sobre tot, fins i tot sobre l’altre impost.',
                formula: m => `${m.numero('preuPunta')} · ${factors(m).join(' · ')} = ${m.numero('kwhMes')}`,
                blau: ['preuPunta', 'tipusImpost', 'tipusIva'],
            },
            {
                nivell: 2,
                text: 'L’impost elèctric i l’IVA, junts, són com un sol impost. De quin tant per cent?',
                ajuda: 'Amb dos decimals. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('impostosJunts'),
                unitat: '%',
                mira: 'full2',
                mostra: 'detallImpostos',
                pista: 'No els sumis: l’IVA també es paga per l’impost elèctric. Prova-ho amb 100 € de llum.',
                perque: m =>
                    `D’un {impostosJunts}, i no d’un ${Format.numero(m.valor('tipusImpost') + m.valor('tipusIva'), { decimals: 2 })} %: el segon tant per cent es calcula sobre un nombre que ja ha crescut.`,
                formula: m => `${factors(m).join(' · ')} = ${factorJunts(m)}`,
                blau: ['tipusImpost', 'tipusIva'],
            },
            {
                nivell: 2,
                text: 'Si el mes que ve gastes el doble de llum, pagaràs el doble?',
                tria: [
                    'No, menys del doble: una part de la factura és fixa',
                    'Sí: el total és proporcional als kWh',
                    'No, més del doble: els impostos també pugen',
                ],
                mira: 'full2',
                mostra: ['detallPotencia', 'detallEnergia', 'detallAltres'],
                pista: 'Hi ha línies que no porten kWh. També es farien el doble?',
                perque: m => {
                    const doble = m.amb(Object.fromEntries(claus('kwh', PERIODES).map(id => [id, 2 * m.valor(id)])));
                    const mes = 100 * (doble.valor('total') / m.valor('total') - 1);
                    return `Pagaries ${doble.text('total')}, un ${Math.round(mes)} % més. Si x són els kWh que gastes, el total és una funció afí: hi ha una part que no depèn de la x.`;
                },
                formula: m => rectaDelTotal(m, claus('kwh', PERIODES)),
                blau: ['kwhTotal', 'potencia', 'altres'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Quin tant per cent del total se’n va en peatges, càrrecs i impostos?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('noDecideix'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'desti',
                pista: 'És al segon full: busca-hi on van a parar els diners que pagues.',
                perque: 'Un {noDecideix}, gairebé la meitat. Els peatges els fixa la CNMC; els càrrecs, el Ministeri, i els impostos, la llei. Són iguals a totes les companyies: si en canvies, només canvia la resta.',
                font: 'Circular 3/2020 de la CNMC, sobre els peatges, i Reial decret 148/2021, sobre els càrrecs.',
                blau: ['pctPeatges', 'pctCarrecs', 'pctImpostos'],
            },
            {
                nivell: 3,
                text: 'Una altra companyia ven la llum sempre al mateix preu, {preuUnic}. Amb els kWh que has gastat aquest mes, quant t’estalviaries?',
                ajuda: 'Compta-hi els impostos. Ho pots fer amb un full de càlcul.',
                escriu: m => m.valor('estalviUnic'),
                unitat: '€',
                mira: 'tot',
                mostra: 'detallEnergia',
                pista: 'Només canvia la línia de l’energia i, de retruc, els impostos. Quant valdria aquesta línia amb el preu únic?',
                perque: 'Només {estalviUnic}. El preu únic sembla baix, però tu gastes molta llum a la vall, que ja és barata. Per triar companyia, compara factures senceres, i no preus solts.',
                blau: ['kwhTotal', 'energia'],
            },
            {
                nivell: 3,
                text: 'El 58,4 % de la llum que compra la teva companyia és renovable. La que t’arriba a casa és diferent de la dels veïns?',
                tria: [
                    'No: pels cables hi va la mateixa per a tothom',
                    'Sí: t’arriba per uns altres cables',
                    'Sí, però només quan fa sol o vent',
                ],
                mira: 'tot',
                mostra: 'origen',
                pista: 'Pensa quants cables arriben al teu edifici.',
                perque: 'A la xarxa, tota l’electricitat es barreja. La companyia compra certificats que diuen que algú ha produït aquests kWh amb energia renovable. Quan la tries, decideixes a qui van els teus diners.',
                font: 'Directiva (UE) 2018/2001, article 19: les garanties d’origen.',
            },
        ],
        final: {
            titol: 'Ja la saps llegir',
            text: 'Amb el que encara es veu bé n’hi ha prou per saber què pagues i per què. La resta és per fer gestions, o te la pots saltar.',
        },
    };

    const practica = {
        preguntes: [
            {
                text: 'Aquest mes, has gastat més llum o menys que la mitjana de l’any?',
                tria: m => {
                    const diferencia = Format.text(m.valor('kwhTotal') - m.valor('mitjana'), { unitat: 'kWh' });
                    return [`${diferencia} més`, `${diferencia} menys`, 'El mateix'];
                },
                mira: 'grafic',
                pista: 'Compara l’última barra amb la ratlla. A sota hi ha els dos nombres.',
                perque: 'Aquest mes has gastat {kwhTotal}, i la mitjana és de {mitjana}.',
                groc: ['kwhTotal'],
                blau: ['mitjana'],
            },
            {
                falta: 'energiaPla',
                mira: 'detallEnergia',
                pista: 'Multiplica els kWh pel preu de cada kWh.',
            },
            {
                text: 'Se n’ha anat la llum a tot el carrer. A quin telèfon truques?',
                toca: ['telAvaries'],
                mira: 'telefons',
                pista: 'No tens cap dubte ni cap queixa: tens una urgència.',
                perque: 'A avaries. Hi contesta la distribuïdora, que és qui porta els cables fins a casa, i no l’empresa que et ven la llum.',
            },
            {
                text: 'Vols canviar d’empresa i et demanen el CUPS. On és?',
                toca: ['cups'],
                mira: 'full2',
                pista: 'És el codi del punt on arriba la llum a casa teva.',
                perque: 'És el codi que comença per ES, a les dades del subministrament. No canvia encara que canviïs d’empresa.',
            },
            {
                falta: 'iva',
                mira: 'detallImpostos',
                pista: m =>
                    `El ${m.text('tipusIva')} d’un nombre és aquest nombre multiplicat per 0,${m.numero('tipusIva')}.`,
            },
            {
                text: 'Et vols canviar d’empresa. Et cobraran alguna cosa per marxar?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['permanencia'],
                mira: 'contracte',
                pista: 'Busca una paraula que vulgui dir «temps que t’has de quedar».',
                perque: 'No hi ha permanència: pots canviar d’empresa quan vulguis, sense pagar cap penalització.',
            },
            {
                text: 'Si passes 20 kWh de la punta a la vall, quants euros et baixa l’energia?',
                escriu: m => 20 * (m.valor('preuPunta') - m.valor('preuVall')),
                unitat: '€',
                mira: 'detallEnergia',
                pista: 'Calcula primer quant t’estalvies per cada kWh: resta els dos preus.',
                perque: '20 × ({preuPunta} − {preuVall}) = {resposta}. I els impostos també baixen una mica.',
                blau: ['preuPunta', 'preuVall'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una altra companyia ven la llum sempre al mateix preu. Per comparar-la amb la teva: quant et costa ara cada kWh, de mitjana?',
                ajuda: 'Sense impostos i amb tres decimals. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('preuMitja'),
                unitat: '€/kWh',
                mira: 'full2',
                mostra: 'detallEnergia',
                pista: 'La mitjana dels tres preus no serveix, perquè no has gastat els mateixos kWh a cada període.',
                perque: m => {
                    const preus = claus('preu', PERIODES).map(m.valor);
                    const mitjana = preus.reduce((a, b) => a + b) / preus.length;
                    return `Et costa {preuMitja}. La mitjana dels tres preus seria més alta, ${Format.text(mitjana, m.nodes.preuMitja)}, però has gastat més kWh a la vall, que és la més barata. És una mitjana ponderada.`;
                },
                formula: m =>
                    `{${PERIODES.map(({ clau }) => `${m.numero('kwh' + clau)} · ${m.numero('preu' + clau)}`).join(' + ')}}/{${m.numero('kwhTotal')}} = ${m.numero('preuMitja')}`,
                blau: [...claus('kwh', PERIODES), ...claus('preu', PERIODES)],
            },
            {
                nivell: 2,
                text: 'A les notícies diuen que l’energia pujarà un {pujada}. Quin tant per cent pujaria el total d’aquesta factura?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('pctPujada'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: ['detallEnergia', 'detallAltres', 'detallImpostos', 'detallTotal'],
                pista: 'Primer, en euros: quant pujaria la línia de l’energia? I amb els impostos?',
                perque: 'Un {pctPujada}: només puja l’energia. La potència, el bo social i el comptador valen el mateix que abans.',
                formula: m =>
                    `{${tantPerU(m.valor('pujada'), 2)} · ${m.numero('energia')} · ${factorJunts(m)}}/{${m.numero('total')}} = ${tantPerU(m.valor('pctPujada'), 3)}`,
                blau: ['energia', 'total'],
            },
            {
                nivell: 2,
                text: 'El 2021, l’IVA de la llum va baixar del {tipusIva} al {ivaRebaixat}. Si tornés a passar, quin tant per cent baixaria el total?',
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: m => m.valor('baixadaIva'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: 'detallImpostos',
                pista: 'Imagina’t que la factura, sense IVA, és de {cent}. Quant pagues ara? I quant pagaries?',
                perque: 'Un {baixadaIva}, i no un 11: de {ambIva} passaries a {ambIvaRebaixat}, i la diferència s’ha de comparar amb els {ambIva} que pagues ara.',
                formula: m =>
                    `1 − {${tantPerU(m.valor('ambIvaRebaixat'), 2)}}/{${tantPerU(m.valor('ambIva'), 2)}} = ${tantPerU(m.valor('baixadaIva'), 3)}`,
                blau: ['tipusIva'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Què t’estalviaria més: una companyia que ven la llum sempre a {preuUnic}, o passar {kwhPassats} de la punta a la vall?',
                tria: m => [
                    `Passar ${m.text('kwhPassats')} a la vall`,
                    'Canviar de companyia',
                    'Les dues coses, el mateix',
                ],
                mira: 'tot',
                mostra: 'detallEnergia',
                pista: 'Calcula què t’estalvies amb cada kWh que passes de la punta a la vall.',
                perque: 'Passar-los a la vall: t’estalviaries {estalviVall}, i canviant de companyia, {estalviUnic}. N’hi ha prou de posar la rentadora i el rentaplats de nit o en cap de setmana.',
                blau: ['preuPunta', 'preuVall', 'kwhTotal'],
            },
            {
                nivell: 3,
                text: 'Al teu codi postal, cada casa gasta 238 kWh de mitjana, i tu n’has gastat {kwhTotal}. Vol dir que gastes poc?',
                tria: [
                    'No ho pots saber: depèn de quanta gent viu a cada casa',
                    'Sí: ets per sota de la mitjana',
                    'No: la diferència és massa petita',
                ],
                mira: 'tot',
                mostra: 'consum',
                pista: 'Pensa què hauries de saber de les altres cases per comparar-t’hi.',
                perque: 'Un pis on viu una persona i un on en viuen cinc compten igual. Per saber si gastes més o menys que abans, compara’t amb tu: el mateix mes de l’any passat.',
                blau: ['kwhTotal'],
            },
            {
                nivell: 3,
                text: 'Les famílies amb pocs ingressos poden demanar un descompte a la llum: el bo social. Qui el paga?',
                tria: [
                    'Tothom, amb uns cèntims cada dia',
                    'L’Estat, amb els diners dels impostos',
                    'Només les empreses que venen la llum',
                ],
                mira: 'tot',
                mostra: 'detallAltres',
                pista: 'Busca-ho a la factura: hi ha una línia amb aquest nom.',
                perque: 'Cada factura hi posa {preuBoSocial}: en un any són {boSocialAny}. A la lletra petita del segon full hi ha com es demana.',
                font: 'Reial decret llei 6/2022, que diu qui el paga, i Reial decret 897/2017, que diu qui hi té dret.',
                blau: ['boSocial', 'preuBoSocial'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si a casa teniu cap factura de la llum, busca-hi el mateix: el total, els dies, els tres preus de l’energia i el CUPS.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
    const fila = (nom, id) => filaDe(nodes, nom, id);
    const mouCapALaVall = {
        nom: 'kWh que passes a la vall',
        unitat: 'kWh',
        min: 0,
        max: 70,
        pas: 1,
        inici: () => 0,
        canvia: (x, inicial) => ({
            kwhPunta: inicial.valor('kwhPunta') - x,
            kwhVall: inicial.valor('kwhVall') + x,
        }),
    };
    const prova = {
        nom: 'I si gastes menys?',
        capcalera: {
            logo: 'llum',
            emissor: 'Electra Vilaexemple',
            titol: 'La factura, passada a net',
            detall: 'De l’1 al 30 de novembre de 2026',
        },
        full: [
            {
                tipus: 'taula',
                files: [
                    { nom: 'Dies facturats', nombres: ['dies'] },
                    { nom: 'Total', nombres: ['total'], destaca: true },
                ],
            },
            PartsDelTotal.bloc(PARTS),
            {
                tipus: 'taula',
                id: 'blocEnergia',
                titol: 'Energia consumida',
                columnes: ['kWh', '× €/kWh', '= €'],
                files: [
                    ...PERIODES.map(({ clau }) => fila(clau, 'energia' + clau)),
                    { nom: 'Total', nombres: ['kwhTotal', null, 'energia'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                id: 'blocPotencia',
                titol: 'Potència contractada',
                columnes: ['kW', '× dies', '× €/kW·dia', '= €'],
                files: [
                    ...POTENCIES.map(({ clau }) => fila(clau, 'potencia' + clau)),
                    { nom: 'Total', nombres: [null, null, null, 'potencia'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Altres conceptes',
                columnes: ['dies', '× €/dia', '= €'],
                files: [fila('Bo social', 'boSocial'), fila('Comptador', 'comptador')],
            },
            {
                tipus: 'taula',
                titol: 'Impostos',
                columnes: ['%', 'de', '= €'],
                files: [fila('Impost elèctric', 'impost'), fila('IVA', 'iva')],
            },
            {
                tipus: 'barres',
                titol: 'Consum dels últims 12 mesos, en kWh',
                barres: barres.map((id, i) => ({ id, etiqueta: MESOS[i]?.[0] ?? 'Nov' })),
                mitjana: 'mitjana',
                files: [
                    { nom: 'Total de l’any', nombres: ['kwhAny'] },
                    { nom: 'Mitjana de cada mes', nombres: ['mitjana'] },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaTotal',
                titol: 'El total, segons els kWh de punta',
                x: { id: 'kwhPunta', fins: 200, pas: 10, marques: [0, 50, 100, 150, 200] },
                eix: 20,
                corbes: [{ id: 'total', nom: 'Total, en euros', on: 130 }],
                files: [
                    { nom: 'kWh de punta', nombres: ['kwhPunta'] },
                    { nom: 'Total', nombres: ['total'], corba: 1 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaCotxe',
                titol: 'El total, si carregues un cotxe elèctric',
                x: { id: 'km', fins: 2000, pas: 100, marques: [0, 500, 1000, 1500, 2000] },
                eix: 20,
                corbes: [
                    { id: 'totalPunta', nom: 'En hores punta', on: 1100 },
                    { id: 'totalVall', nom: 'De nit', on: 1100 },
                ],
                files: [
                    { nom: 'Quilòmetres de cada mes', nombres: ['km'] },
                    { nom: 'Total, en hores punta', nombres: ['totalPunta'], corba: 1 },
                    { nom: 'Total, de nit', nombres: ['totalVall'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'taula',
                id: 'blocUnic',
                titol: 'La teva companyia i una altra, amb un preu únic',
                columnes: ['La teva', 'L’altra'],
                files: [
                    { nom: 'Energia', nombres: ['energia', 'energiaUnica'] },
                    { nom: 'Total', nombres: ['total', 'totalUnic'], destaca: true },
                ],
            },
        ],
        preguntes: [
            {
                text: 'El pis s’ha quedat buit i no s’hi gasta llum. Baixa l’energia a zero: quant es paga igualment?',
                ajuda: 'És la mateixa factura, passada a net: aquí els nombres es poden canviar.',
                mou: {
                    nom: 'Energia gastada',
                    unitat: 'kWh',
                    min: 0,
                    max: 460,
                    pas: 5,
                    inici: m => m.valor('kwhTotal'),
                    // Els tres períodes pugen i baixen alhora, en la mateixa proporció
                    canvia(x, inicial) {
                        const part = clau => Math.round((x * inicial.valor(clau)) / inicial.valor('kwhTotal'));
                        const [kwhPunta, kwhVall] = [part('kwhPunta'), part('kwhVall')];
                        return { kwhPunta, kwhVall, kwhPla: x - kwhPunta - kwhVall };
                    },
                },
                groc: ['kwhTotal'],
                fet: m => m.valor('kwhTotal') === 0,
                fins: 0,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'parts',
                perque: 'Es paguen {total}: la part fixa i els seus impostos.',
            },
            {
                text: 'Fes anar la rentadora i el rentaplats de nit: passa kWh a la vall fins que el total baixi de 60 €.',
                mou: mouCapALaVall,
                fet: m => m.valor('total') < 60,
                fins: 20,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocEnergia',
                perque: 'Gastes els mateixos {kwhTotal}, però pagues {total} en comptes de {abans}. A la vall, cada kWh és més barat.',
            },
            {
                text: 'Contracta menys potència: baixa-la fins a 2,30 kW. Quant t’estalvies?',
                mou: {
                    nom: 'Potència contractada',
                    unitat: 'kW',
                    min: 2.3,
                    max: 5.75,
                    pas: 1.15,
                    inici: m => m.valor('kwPunta'),
                    canvia: x => ({ kwPunta: x, kwVall: x }),
                },
                fet: m => m.valor('kwPunta') === 2.3,
                fins: 2.3,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocPotencia',
                perque: 'Pagues {total} en comptes de {abans}. Però, segons la factura, has arribat a fer servir 2,87 kW alhora: amb 2,30 kW se te n’hauria anat la llum.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'No vols pagar més de 80 €. Quants kWh de punta pots gastar, com a màxim?',
                mou: {
                    nom: 'kWh gastats en hores punta',
                    unitat: 'kWh',
                    min: 0,
                    max: 200,
                    pas: 1,
                    inici: m => m.valor('kwhPunta'),
                    canvia: kwhPunta => ({ kwhPunta }),
                },
                fet: primerCop('kwhPunta', 1, m => m.valor('total') <= 80),
                fins: 138,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'corbaTotal',
                perque: 'Com a màxim, {kwhPunta}. El gràfic és una recta, perquè cada kWh de punta fa pujar el total el mateix: {kwhMes}. Si x són els kWh de punta, el total és:',
                formula: m => rectaDelTotal(m, ['kwhPunta']),
            },
            {
                nivell: 2,
                text: 'Un cotxe elèctric gasta uns {consumCotxe} cada 100 km. Si el carregues de nit, quants quilòmetres pots fer cada mes amb 20 € més a la factura?',
                mou: {
                    nom: 'Quilòmetres de cada mes',
                    unitat: 'km',
                    min: 0,
                    max: 2000,
                    pas: 100,
                    inici: m => m.valor('km'),
                    canvia: km => ({ km }),
                    punt: true,
                },
                fet: primerCop('km', 100, m => m.valor('cotxeVall') <= 20),
                fins: 1100,
                resultats: [
                    { id: 'cotxeVall', nom: 'De nit, el total puja' },
                    { id: 'cotxePunta', nom: 'En hores punta, puja' },
                ],
                mira: 'corbaCotxe',
                perque: 'Uns {km}. Si el carreguessis en hores punta, els mateixos quilòmetres et costarien {cotxePunta}, més del doble. De nit, el que puja el total amb cada quilòmetre és:',
                formula: m => {
                    const cadaKm = m.valor('consumCotxe') / 100;
                    const preu = cadaKm * m.valor('preuVall') * (1 + m.valor('impostosJunts') / 100);
                    return `${Format.numero(cadaKm, { decimals: 2 })} · ${m.numero('preuVall')} · ${factorJunts(m)} = ${Format.text(preu, { unitat: '€', decimals: 3 })}`;
                },
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una altra companyia ven la llum sempre a {preuUnic}. Passa consum de la punta a la vall fins que la teva factura sigui més barata que la seva.',
                mou: mouCapALaVall,
                fet: m =>
                    m.valor('total') < m.valor('totalUnic') &&
                    m.amb({ kwhPunta: m.valor('kwhPunta') + 1, kwhVall: m.valor('kwhVall') - 1 }).valor('total') >=
                        m.valor('totalUnic'),
                fins: 5,
                resultats: [
                    { id: 'total', nom: 'Amb la teva companyia' },
                    { id: 'totalUnic', nom: 'Amb l’altra' },
                ],
                mira: 'blocUnic',
                perque: 'N’hi ha prou amb 5 kWh: unes sis rentadores en tot un mes. El preu únic convé a qui gasta molta llum en hores punta i no la pot passar a la nit.',
            },
            {
                nivell: 3,
                text: 'El màxim que has fet servir alhora són 2,87 kW. Abaixa la potència tant com puguis, però que no se te’n vagi la llum.',
                mou: {
                    nom: 'Potència contractada',
                    unitat: 'kW',
                    min: 2.3,
                    max: 5.75,
                    pas: 0.05,
                    inici: m => m.valor('kwPunta'),
                    canvia: x => ({ kwPunta: x, kwVall: x }),
                },
                fet: m => m.valor('kwPunta') >= 2.87 && m.valor('kwPunta') < 2.92,
                fins: 2.9,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocPotencia',
                perque: 'Amb {kwPunta} n’hi ha prou, i cada mes pagaries {total} en comptes de {abans}. En un any són uns 36 €, i canviar la potència costa uns 11 €, un sol cop.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els kWh que gastes, l’hora en què els gastes i la potència que tens contractada.',
        },
    };

    return { nom: 'La factura de la llum', grup: 'casa', nodes, investiga, practica, prova };
})();
