/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/llum.js
 * ROL: La factura de la llum: els nombres, les preguntes i la còpia neta. La
 *      factura tal com arriba a casa és a llum-paper.js. L'empresa, el consum i els
 *      preus són inventats; l'estructura, els horaris i els impostos són els reals:
 *      tarifa 2.0TD, impost elèctric del 5,11269632 % sobre potència, energia i bo
 *      social, i IVA del 21 % sobre tot (novembre i desembre de 2026).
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
            que: 'El mateix que pagues quan compres roba o un mòbil. Es calcula sobre tota la resta, fins i tot sobre l’altre impost.',
        },
        impostos: {
            nom: 'Impostos',
            unitat: '€',
            op: 'suma',
            de: ['impost', 'iva'],
            que: 'L’empresa els cobra i els passa a Hisenda: no se’ls queda.',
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
    };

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
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Si a casa teniu cap factura de la llum, busca-hi el mateix: el total, els dies, els tres preus de l’energia i el CUPS.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
    const fila = (nom, id) => filaDe(nodes, nom, id);
    const prova = {
        nom: 'I si gastes menys?',
        capcalera: {
            logo: 'llum',
            emissor: 'Llums i Ombres',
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
                mou: {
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
                },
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
        ],
        final: {
            titol: 'Ja saps què fa canviar el total',
            text: 'Els kWh que gastes, l’hora en què els gastes i la potència que tens contractada.',
        },
    };

    return { nom: 'La factura de la llum', nodes, investiga, practica, prova };
})();
