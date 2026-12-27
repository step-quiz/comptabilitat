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
        { clau: 'Punta', preu: 0.098, quan: 'És la potència que tens contractada de 8 a 24 h, els dies feiners.' },
        {
            clau: 'Vall',
            preu: 0.046,
            quan: 'És la potència que tens contractada de 0 a 8 h i, tot el dia, els caps de setmana i els festius.',
        },
    ];
    const PERIODES = [
        {
            clau: 'Punta',
            kwh: 70,
            preu: 0.205,
            quan: 'És la llum que has gastat a les hores més cares: de 10 a 14 h i de 18 a 22 h, els dies feiners.',
        },
        {
            clau: 'Pla',
            kwh: 62,
            preu: 0.142,
            quan: 'És la llum que has gastat a les hores de preu intermedi: de 8 a 10 h, de 14 a 18 h i de 22 a 24 h, els dies feiners.',
        },
        {
            clau: 'Vall',
            kwh: 98,
            preu: 0.095,
            quan: 'És la llum que has gastat a les hores més barates: de 0 a 8 h i, tot el dia, els caps de setmana i els festius.',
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
            que: 'Són els dies que cobreix la factura. Si una altra factura cobreix més dies, és normal que sigui més cara.',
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
                que: `${quan} Cada dia pagues tots els kW contractats, encara que no gastis gens de llum.`,
            },
        })),
        potencia: {
            nom: 'Potència contractada',
            unitat: '€',
            op: 'suma',
            de: claus('potencia', POTENCIES),
            que: 'És el que pagues per poder tenir uns quants aparells engegats al mateix temps. Cada dia pagues el mateix, tant si gastes molta llum com si en gastes poca.',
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
            que: 'És la llum que has gastat, en quilowatts hora (kWh). Per fer-te’n una idea, una estufa petita gasta 1 kWh cada hora.',
        },
        energia: {
            nom: 'Energia consumida',
            unitat: '€',
            op: 'suma',
            de: claus('energia', PERIODES),
            que: 'És el que pagues per la llum que has gastat. Pagaràs menys si gastes menys llum, o bé si la gastes a les hores més barates.',
        },

        // Altres conceptes
        preuBoSocial: { nom: 'Aportació de cada dia', unitat: '€/dia', valor: 0.0247 },
        boSocial: {
            nom: 'Finançament del bo social',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuBoSocial'],
            que: 'Són uns quants cèntims cada dia, i surten a totes les factures. Amb aquests diners es paga el descompte que tenen les famílies vulnerables.',
        },
        preuComptador: { nom: 'Lloguer de cada dia', unitat: '€/dia', valor: 0.0266 },
        comptador: {
            nom: 'Lloguer del comptador',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuComptador'],
            que: 'El comptador no és teu, sinó de l’empresa que porta la llum fins a casa teva. Per això et cobren un lloguer cada mes.',
        },
        altres: {
            nom: 'Altres conceptes',
            unitat: '€',
            op: 'suma',
            de: ['boSocial', 'comptador'],
            que: 'Són dos imports petits que surten a gairebé totes les factures: el bo social i el lloguer del comptador.',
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
            que: 'És un impost que només pagues per l’electricitat. A més d’aquest impost, també has de pagar l’IVA.',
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
            que: 'És tot el que has de pagar. Surt de sumar quatre imports: la potència, l’energia, els altres conceptes i els impostos.',
        },
        costDia: {
            nom: 'Cost mitjà de cada dia',
            unitat: '€',
            op: 'quocient',
            de: ['total', 'dies'],
            que: 'És el total, dividit entre els dies que cobreix la factura. Et serveix per comparar dues factures que no cobreixen els mateixos dies.',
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
            que: 'És la suma de les dotze barres del gràfic. Necessitaràs aquest nombre si vols comparar ofertes d’altres empreses.',
        },
        mesosAny: { nom: 'Mesos de l’any', unitat: 'mesos', valor: barres.length },
        mitjana: {
            nom: 'Mitjana de cada mes',
            unitat: 'kWh',
            op: 'quocient',
            de: ['kwhAny', 'mesosAny'],
            que: 'És el que hauries gastat cada mes, si tots els mesos haguessis gastat la mateixa llum. Al gràfic, la mitjana és la ratlla horitzontal.',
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
            text: 'Hi ha un munt de nombres: si intentem llegir-los tots alhora, potser no entendrem res. T’ensenyarem per on començar a mirar i també d’on surt cada euro que gastes.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'El més important d’una factura és saber quant has de pagar. En quina línia ho diu?',
                toca: ['total'],
                mira: 'dades',
                pista: 'Busca un import en euros. El total acostuma a tenir les xifres més grosses de tota la factura.',
                perque: 'Has de pagar {total}. Aquest nombre surt unes quantes vegades a la factura, però sempre és el mateix.',
            },
            {
                text: 'Quants dies de llum estàs pagant en aquesta factura?',
                toca: ['dies', 'periode'],
                mira: 'dades',
                pista: 'No has de buscar cap data, sinó un nombre de dies. Llegeix el nom de cada línia.',
                perque: 'La factura cobreix {dies}. Si vols comparar dues factures, fixa’t sempre en els dies: si una factura cobreix més dies, és normal que sigui més cara.',
            },
            {
                text: 'El total surt de sumar quatre imports. Quin d’aquests quatre imports és el més gran?',
                toca: ['energia'],
                mira: 'resum',
                pista: 'Mira els quatre imports que hi ha just a sobre del total, i compara’ls.',
                perque: 'L’import més gran és l’energia, {energia}: més de la meitat del total. És el que pagues per la llum que has gastat.',
            },
            {
                text: 'El preu de la llum canvia segons l’hora. Per això hi ha tres períodes, que es diuen punta, pla i vall. En quin període és més barata?',
                toca: ['preuVall'],
                mira: 'detallEnergia',
                pista: 'A cada línia hi ha el preu d’un període: és el nombre que acaba en €/kWh. Compara els tres preus.',
                perque: 'El període més barat és la vall: de 0 a 8 h i, tot el dia, els caps de setmana i els festius. En aquestes hores, cada kWh et costa menys de la meitat que a la punta.',
                blau: ['preuPunta', 'preuPla'],
            },
            {
                text: 'Una estufa petita gasta 1 kWh cada hora. Quant et costa tenir l’estufa engegada durant una hora, en període punta?',
                tria: m => [
                    euros(m.valor('preuPunta'), 3),
                    euros(m.valor('preuVall'), 3),
                    euros(m.valor('energiaPunta')),
                ],
                mira: 'detallEnergia',
                pista: 'Mira la línia de la punta, i busca-hi el preu d’1 kWh. No facis cas dels zeros del final.',
                perque: 'És el preu d’1 kWh en període punta. Aquest mes has gastat {kwhPunta} en aquest període i, per tant, has de pagar {energiaPunta}.',
                groc: ['energiaPunta'],
                blau: ['kwhPunta', 'preuPunta'],
            },
            {
                text: 'Hi ha coses que has de pagar encara que no gastis gens de llum. Troba una d’aquestes línies.',
                toca: ['potencia', 'potenciaPunta', 'potenciaVall', 'altres', 'boSocial', 'comptador'],
                mira: ['detallPotencia', 'detallEnergia', 'detallAltres'],
                pista: 'La llum que gastes es mesura en kWh. Per tant, busca una línia on no hi hagi cap quantitat de kWh.',
                perque: 'La potència, el bo social i el lloguer del comptador es paguen cada dia, i en total són {fix}. Per això, si un pis és buit, també hi arriba una factura.',
            },
            {
                text: 'En aquesta factura has de pagar dos impostos. Quin dels dos impostos és el més car?',
                toca: ['iva'],
                mira: 'detallImpostos',
                pista: 'Busca les dues línies que porten un tant per cent, i compara els euros que pagues en cada línia.',
                perque: 'L’impost més car és l’IVA, amb {iva}. És el {tipusIva} de tota la resta de la factura. Per tant, també pagues IVA per l’altre impost.',
                blau: ['tipusIva', 'baseIva'],
            },
            {
                text: 'El gràfic mostra la llum que has gastat durant els últims 12 mesos. Quin mes vas gastar més llum?',
                toca: ['mesGen'],
                mira: 'grafic',
                pista: 'Cada barra és un mes. Busca la barra més alta.',
                perque: 'Vas gastar més llum al gener: {mesGen}. A l’hivern fa més fred i es fa fosc més aviat. La ratlla horitzontal és la mitjana de l’any, {mitjana} cada mes.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una estufa petita gasta 1 kWh cada hora. Si la tens engegada una hora més, en període punta, quant puja el total de la factura?',
                ajuda: 'Compta també els impostos. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('kwhMes'),
                unitat: '€',
                mira: 'full2',
                mostra: ['detallEnergia', 'detallAltres', 'detallImpostos'],
                pista: 'Busca el preu d’1 kWh en període punta. A aquest preu, afegeix-hi l’impost elèctric i, al resultat, afegeix-hi l’IVA.',
                perque: 'El total puja {kwhMes}. És més que el preu d’1 kWh, perquè també pagues l’impost elèctric i, després, l’IVA, que es calcula sobre tot: fins i tot sobre l’impost elèctric.',
                formula: m => `${m.numero('preuPunta')} · ${factors(m).join(' · ')} = ${m.numero('kwhMes')}`,
                blau: ['preuPunta', 'tipusImpost', 'tipusIva'],
            },
            {
                nivell: 2,
                text: 'L’impost elèctric i l’IVA s’apliquen un darrere l’altre. Si només hi hagués un impost, i paguessis el mateix que ara, quin tant per cent hauria de ser?',
                ajuda: 'Escriu dos decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('impostosJunts'),
                unitat: '%',
                mira: 'full2',
                mostra: 'detallImpostos',
                pista: 'No sumis els dos tants per cent, perquè l’IVA també es calcula sobre l’impost elèctric. Imagina’t que gastes 100 € de llum: afegeix-hi el primer impost i, al resultat, afegeix-hi el segon.',
                perque: m =>
                    `Hauria de ser un {impostosJunts}. Si sumes els dos tants per cent, et surt un ${Format.numero(m.valor('tipusImpost') + m.valor('tipusIva'), { decimals: 2 })} %, però no és correcte, perquè el segon es calcula sobre una quantitat que ja ha crescut.`,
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
                pista: 'Hi ha línies de la factura on no surt cap quantitat de kWh. Pensa si aquestes línies també valdrien el doble.',
                perque: m => {
                    const doble = m.amb(Object.fromEntries(claus('kwh', PERIODES).map(id => [id, 2 * m.valor(id)])));
                    const mes = 100 * (doble.valor('total') / m.valor('total') - 1);
                    return `Pagaries ${doble.text('total')}, que és un ${Math.round(mes)} % més. Si x són els kWh que gastes, el total és una funció afí, i no una funció lineal, perquè hi ha una part que pagues encara que x sigui 0.`;
                },
                formula: m => rectaDelTotal(m, claus('kwh', PERIODES)),
                blau: ['kwhTotal', 'potencia', 'altres'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Quin tant per cent del total va a parar a peatges, càrrecs i impostos?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('noDecideix'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: 'desti',
                pista: 'Al segon full hi ha una part que explica on van a parar els diners que pagues. Suma els tres tants per cent que et demanen.',
                perque: 'Hi va a parar un {noDecideix}, gairebé la meitat. Els peatges els fixa la CNMC; els càrrecs, el Ministeri, i els impostos, la llei. Per tant, si canvies de companyia, només pots estalviar en la resta.',
                font: 'Circular 3/2020 de la CNMC, sobre els peatges, i Reial decret 148/2021, sobre els càrrecs.',
                blau: ['pctPeatges', 'pctCarrecs', 'pctImpostos'],
            },
            {
                nivell: 3,
                text: 'Una altra companyia ven la llum al mateix preu a totes hores: {preuUnic}. Si aquest mes haguessis tingut aquesta companyia, quants euros t’hauries estalviat?',
                ajuda: 'Compta també els impostos. Pots fer servir un full de càlcul.',
                escriu: m => m.valor('estalviUnic'),
                unitat: '€',
                mira: 'tot',
                mostra: 'detallEnergia',
                pista: 'Calcula què valdria l’energia amb el preu únic, i resta-ho del que has pagat per l’energia. Després, afegeix els dos impostos a aquesta diferència.',
                perque: 'Només t’hauries estalviat {estalviUnic}. El preu únic sembla baix, però tu gastes molta llum al període vall, que ja és barat. Per això, quan triïs companyia, compara factures senceres, i no el preu d’un kWh.',
                blau: ['kwhTotal', 'energia'],
            },
            {
                nivell: 3,
                text: 'La factura diu que el 58,4 % de la llum que compra la teva companyia és renovable. La llum que arriba a casa teva és diferent de la llum dels teus veïns?',
                tria: [
                    'No: pels cables arriba la mateixa llum a tothom',
                    'Sí: t’arriba per uns altres cables',
                    'Sí, però només quan fa sol o vent',
                ],
                mira: 'tot',
                mostra: 'origen',
                pista: 'Pensa quants cables de la llum arriben al teu edifici, i si cada companyia hi té un cable propi.',
                perque: 'Tota l’electricitat es barreja a la xarxa. La companyia compra certificats que garanteixen que algú ha produït aquests kWh amb energia renovable. Quan tries companyia, no canvia la llum que t’arriba, sinó a qui van a parar els teus diners.',
                font: 'Directiva (UE) 2018/2001, article 19: les garanties d’origen.',
            },
        ],
        final: {
            titol: 'Ja saps llegir una factura de la llum',
            text: 'Al paper encara es veuen bé les parts que has mirat, i amb aquestes parts ja saps què pagues i per què. La resta de la factura només et farà falta per fer gestions.',
        },
    };

    const practica = {
        preguntes: [
            {
                text: 'Aquest mes, has gastat més llum o menys llum que la mitjana de l’any?',
                tria: m => {
                    const diferencia = Format.text(m.valor('kwhTotal') - m.valor('mitjana'), { unitat: 'kWh' });
                    return [`${diferencia} més`, `${diferencia} menys`, 'El mateix'];
                },
                mira: 'grafic',
                pista: 'L’última barra és aquest mes, i la ratlla horitzontal és la mitjana. A sota del gràfic hi ha els dos nombres: compara’ls.',
                perque: 'Aquest mes has gastat {kwhTotal}. En canvi, la mitjana de l’any és de {mitjana} cada mes.',
                groc: ['kwhTotal'],
                blau: ['mitjana'],
            },
            {
                falta: 'energiaPla',
                mira: 'detallEnergia',
                pista: 'En aquesta línia hi ha els kWh que has gastat i el preu de cada kWh. Multiplica aquests dos nombres.',
            },
            {
                text: 'Se n’ha anat la llum a tot el carrer. A quin telèfon has de trucar?',
                toca: ['telAvaries'],
                mira: 'telefons',
                pista: 'No vols fer cap pregunta sobre la factura, ni tampoc cap reclamació. Busca el telèfon que serveix per a les urgències.',
                perque: 'Has de trucar al telèfon d’avaries. Hi contesta la distribuïdora, que és l’empresa que porta els cables fins a casa teva. No és la mateixa empresa que et ven la llum.',
            },
            {
                text: 'Vols canviar d’empresa, i la nova empresa et demana el codi CUPS. On és aquest codi?',
                toca: ['cups'],
                mira: 'full2',
                pista: 'El CUPS identifica el punt on arriba la llum a casa teva. Busca la part del paper que parla del subministrament.',
                perque: 'El CUPS és el codi que comença per ES. Aquest codi és del pis, i no de l’empresa. Per això no canvia, encara que canviïs d’empresa.',
            },
            {
                falta: 'iva',
                mira: 'detallImpostos',
                pista: m =>
                    `L’IVA és el ${m.text('tipusIva')} del nombre que hi ha a la mateixa línia. Per calcular-lo, multiplica aquest nombre per 0,${m.numero('tipusIva')}.`,
            },
            {
                text: 'Et vols canviar d’empresa. Hauràs de pagar una penalització per marxar?',
                ajuda: 'Toca la línia que ho diu.',
                toca: ['permanencia'],
                mira: 'contracte',
                pista: 'Busca una paraula que vulgui dir «temps que t’has de quedar en una empresa».',
                perque: 'Aquest contracte no té permanència. Per tant, pots canviar d’empresa quan vulguis, sense pagar cap penalització.',
            },
            {
                text: 'Aquest mes has gastat {kwhPunta} en període punta. Si n’haguessis gastat 20 en període vall, quants euros t’hauries estalviat d’energia?',
                escriu: m => 20 * (m.valor('preuPunta') - m.valor('preuVall')),
                unitat: '€',
                mira: 'detallEnergia',
                pista: 'En primer lloc, resta els dos preus: així sabràs quant t’estalvies amb cada kWh. Després, multiplica el resultat per 20.',
                perque: 'T’hauries estalviat 20 · ({preuPunta} − {preuVall}) = {resposta}. A més, també hauries pagat una mica menys d’impostos.',
                blau: ['preuPunta', 'preuVall'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Una altra companyia ven la llum al mateix preu a totes hores, i la vols comparar amb la teva companyia. Quant et costa ara cada kWh, de mitjana?',
                ajuda: 'No comptis els impostos, i escriu tres decimals. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('preuMitja'),
                unitat: '€/kWh',
                mira: 'full2',
                mostra: 'detallEnergia',
                pista: 'La mitjana dels tres preus no et serveix, perquè no has gastat els mateixos kWh en cada període. Divideix tot el que pagues per l’energia entre tots els kWh que has gastat.',
                perque: m => {
                    const preus = claus('preu', PERIODES).map(m.valor);
                    const mitjana = preus.reduce((a, b) => a + b) / preus.length;
                    return `Cada kWh et costa {preuMitja}, de mitjana. Si fessis la mitjana dels tres preus, et sortiria ${Format.text(mitjana, m.nodes.preuMitja)}. Però has gastat més kWh en període vall, que és el més barat. Per això has de fer una mitjana ponderada.`;
                },
                formula: m =>
                    `{${PERIODES.map(({ clau }) => `${m.numero('kwh' + clau)} · ${m.numero('preu' + clau)}`).join(' + ')}}/{${m.numero('kwhTotal')}} = ${m.numero('preuMitja')}`,
                blau: [...claus('kwh', PERIODES), ...claus('preu', PERIODES)],
            },
            {
                nivell: 2,
                text: 'A les notícies diuen que el preu de l’energia pujarà un {pujada}. Quin tant per cent pujaria el total d’aquesta factura?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('pctPujada'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: ['detallEnergia', 'detallAltres', 'detallImpostos', 'detallTotal'],
                pista: 'En primer lloc, calcula quants euros pujaria l’energia, i afegeix-hi els dos impostos. Després, divideix el resultat entre el total.',
                perque: 'El total pujaria un {pctPujada}, i no un {pujada}, perquè només puja el preu de l’energia. En canvi, la potència, el bo social i el comptador valdrien el mateix que ara.',
                formula: m =>
                    `{${tantPerU(m.valor('pujada'), 2)} · ${m.numero('energia')} · ${factorJunts(m)}}/{${m.numero('total')}} = ${tantPerU(m.valor('pctPujada'), 3)}`,
                blau: ['energia', 'total'],
            },
            {
                nivell: 2,
                text: 'El 2021, l’IVA de la llum va baixar del {tipusIva} al {ivaRebaixat}. Si tornés a passar, quin tant per cent baixaria el total de la factura?',
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: m => m.valor('baixadaIva'),
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: 'detallImpostos',
                pista: 'Imagina’t que la factura, sense IVA, és de {cent}. Calcula què pagues amb l’IVA d’ara i què pagaries amb l’IVA rebaixat. Després, compara la diferència amb el que pagues ara.',
                perque: 'El total baixaria un {baixadaIva}, i no un 11 %. En una factura de {cent} sense IVA, passaries de pagar {ambIva} a pagar {ambIvaRebaixat}. Aquesta diferència s’ha de comparar amb els {ambIva} que pagues ara.',
                formula: m =>
                    `1 − {${tantPerU(m.valor('ambIvaRebaixat'), 2)}}/{${tantPerU(m.valor('ambIva'), 2)}} = ${tantPerU(m.valor('baixadaIva'), 3)}`,
                blau: ['tipusIva'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Vols pagar menys. Què et surt més a compte: canviar a una companyia que ven la llum sempre a {preuUnic}, o bé gastar {kwhPassats} en període vall, en lloc de gastar-los en període punta?',
                tria: m => [
                    `Passar ${m.text('kwhPassats')} a la vall`,
                    'Canviar de companyia',
                    'T’estalvies el mateix',
                ],
                mira: 'tot',
                mostra: 'detallEnergia',
                pista: 'Calcula quant t’estalvies amb cada kWh que passes de la punta a la vall, i multiplica-ho per {kwhPassats}. Després, compara-ho amb el que t’estalviaries si canviessis de companyia.',
                perque: 'T’estalviaries {estalviVall}. En canvi, si canviessis de companyia, només t’estalviaries {estalviUnic}. N’hi ha prou de posar la rentadora i el rentaplats de nit, o bé els caps de setmana.',
                blau: ['preuPunta', 'preuVall', 'kwhTotal'],
            },
            {
                nivell: 3,
                text: 'La factura diu que, al teu codi postal, cada casa gasta 238 kWh de mitjana. Tu has gastat {kwhTotal}. Això vol dir que gastes poca llum?',
                tria: [
                    'No ho pots saber: depèn de quanta gent viu a cada casa',
                    'Sí: ets per sota de la mitjana',
                    'No: la diferència és massa petita',
                ],
                mira: 'tot',
                mostra: 'consum',
                pista: 'Pensa què has de saber de les altres cases, per poder-les comparar amb casa teva.',
                perque: 'En aquesta mitjana, un pis on viu una persona compta igual que un pis on viuen cinc persones. Si vols saber si gastes més que abans, compara aquesta factura amb la factura del mateix mes de l’any passat.',
                blau: ['kwhTotal'],
            },
            {
                nivell: 3,
                text: 'Les famílies amb pocs ingressos poden demanar un descompte en la factura de la llum, que es diu «bo social». Qui paga aquest descompte?',
                tria: [
                    'Tothom, amb uns cèntims cada dia',
                    'L’Estat, amb els diners dels impostos',
                    'Només les empreses que venen la llum',
                ],
                mira: 'tot',
                mostra: 'detallAltres',
                pista: 'Busca a la teva factura una línia que porti aquest nom.',
                perque: 'Cada client paga {preuBoSocial}, que en un any són {boSocialAny}. Si creus que la teva família té dret al bo social, a la lletra petita del segon full diu com es demana.',
                font: 'Reial decret llei 6/2022, que diu qui el paga, i Reial decret 897/2017, que diu qui hi té dret.',
                blau: ['boSocial', 'preuBoSocial'],
            },
        ],
        final: {
            titol: 'Ja saps fer servir una factura de la llum',
            text: 'Si a casa teva teniu una factura de la llum, busca-hi les mateixes coses: el total, els dies, els tres preus de l’energia i el codi CUPS.',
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
                corbes: [{ id: 'total', nom: 'Total, en euros', on: 195 }],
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
                    { id: 'totalPunta', nom: 'En hores punta', on: 1900 },
                    { id: 'totalVall', nom: 'De nit', on: 1300 },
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
                text: 'El pis s’ha quedat buit, i ningú no hi gasta llum. Baixa l’energia a zero, i mira quants euros has de pagar igualment.',
                ajuda: 'Aquesta és la mateixa factura, passada a net. Aquí pots canviar els nombres, i veuràs com canvia el total.',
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
                perque: 'Encara has de pagar {total}: són la part fixa de la factura i els impostos d’aquesta part fixa.',
            },
            {
                text: 'Vols pagar menys de 60 €. Posa la rentadora i el rentaplats de nit: passa kWh al període vall, fins que ho aconsegueixis.',
                mou: mouCapALaVall,
                fet: m => m.valor('total') < 60,
                fins: 20,
                resultats: [{ id: 'total', nom: 'Total' }],
                mira: 'blocEnergia',
                perque: 'Has gastat la mateixa llum que abans, {kwhTotal}, però ara pagues {total} en lloc de {abans}, perquè en període vall cada kWh és més barat.',
            },
            {
                text: 'També pots pagar menys si contractes menys potència. Baixa-la fins a 2,30 kW, i mira quants euros t’estalvies.',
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
                perque: 'Ara pagues {total} en lloc de {abans}. Però la factura diu que has arribat a fer servir 2,87 kW al mateix temps. Per tant, amb 2,30 kW se te n’hauria anat la llum.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'No vols pagar més de 80 € per la llum. Quants kWh pots gastar en període punta, com a màxim?',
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
                perque: 'En pots gastar {kwhPunta}, com a màxim. El gràfic és una recta, perquè cada kWh de punta sempre fa pujar el total {kwhMes}. Si x són els kWh de punta, el total és:',
                formula: m => rectaDelTotal(m, ['kwhPunta']),
            },
            {
                nivell: 2,
                text: 'Un cotxe elèctric gasta uns {consumCotxe} cada 100 km, i no vols que la factura pugi més de 20 €. Si carregues el cotxe de nit, quants quilòmetres pots fer cada mes?',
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
                perque: 'Pots fer uns {km} cada mes. Si carreguessis el cotxe en hores punta, els mateixos quilòmetres et costarien {cotxePunta}, més del doble. De nit, cada quilòmetre fa pujar el total:',
                formula: m => {
                    const cadaKm = m.valor('consumCotxe') / 100;
                    const preu = cadaKm * m.valor('preuVall') * (1 + m.valor('impostosJunts') / 100);
                    return `${Format.numero(cadaKm, { decimals: 2 })} · ${m.numero('preuVall')} · ${factorJunts(m)} = ${Format.text(preu, { unitat: '€', decimals: 3 })}`;
                },
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una altra companyia ven la llum sempre a {preuUnic}. Passa kWh al període vall, fins que la teva factura sigui més barata que la factura de l’altra companyia.',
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
                perque: 'N’hi ha prou de passar 5 kWh, que són unes sis rentadores en tot el mes. El preu únic surt a compte a qui gasta molta llum en hores punta i no la pot gastar de nit.',
            },
            {
                nivell: 3,
                text: 'La factura diu que has arribat a fer servir 2,87 kW al mateix temps. Baixa la potència tant com puguis, però vigila que no se te’n vagi la llum.',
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
                perque: 'En tens prou amb {kwPunta}. Cada mes pagaries {total} en lloc de {abans} i, en un any, t’estalviaries uns 36 €. Fer el canvi costa uns 11 €, però només els pagues una vegada.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el total de la factura',
            text: 'El total depèn de tres coses: els kWh que gastes, l’hora en què els gastes i la potència que tens contractada.',
        },
    };

    return { nom: 'La factura de la llum', grup: 'casa', nodes, investiga, practica, prova };
})();
