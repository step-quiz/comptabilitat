/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/documents/llum.js
 * ROL: La factura de la llum: els nombres, la lectura, les preguntes i la còpia
 *      neta. La factura tal com arriba a casa és a llum-paper.js, i la lectura i les
 *      preguntes es fan allà. L'empresa, el consum i els preus són inventats;
 *      l'estructura, els horaris i els impostos són els reals: tarifa 2.0TD,
 *      impost elèctric del 5,11269632 % sobre potència, energia i bo social, i
 *      IVA del 21 % sobre tot (novembre i desembre de 2026).
 * DEPENDÈNCIES: js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.llum = (() => {
    const POTENCIES = [
        { clau: 'Punta', preu: 0.098, quan: 'de 8 a 24 h els dies feiners' },
        { clau: 'Vall', preu: 0.046, quan: 'de 0 a 8 h i els caps de setmana' },
    ];
    const PERIODES = [
        {
            clau: 'Punta',
            kwh: 70,
            preu: 0.205,
            quan: 'De 10 a 14 h i de 18 a 22 h els dies feiners. Són les hores més cares.',
        },
        {
            clau: 'Pla',
            kwh: 62,
            preu: 0.142,
            quan: 'De 8 a 10 h, de 14 a 18 h i de 22 a 24 h els dies feiners. El preu és intermedi.',
        },
        {
            clau: 'Vall',
            kwh: 98,
            preu: 0.095,
            quan: 'De 0 a 8 h els dies feiners i tot el cap de setmana. Són les hores més barates.',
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
        { id: 'energia', pct: 'pctEnergia', nom: 'Energia', que: 'l’energia' },
        { id: 'fix', pct: 'pctFix', nom: 'Part fixa', que: 'la part fixa' },
        { id: 'impostos', pct: 'pctImpostos', nom: 'Impostos', que: 'els impostos' },
    ];
    const claus = (prefix, llista) => llista.map(({ clau }) => prefix + clau);
    const enPeriode = clau => `en període ${clau.toLowerCase()}`;
    const barres = [...MESOS.map(([clau]) => 'mes' + clau), 'kwhTotal'];

    const nodes = {
        dies: {
            nom: 'Dies facturats',
            unitat: 'dies',
            valor: 30,
            font: 'calendari',
            que: 'Els dies que cobreix la factura. Si un altre mes en cobreix més, és normal que surti més cara.',
        },

        // La potència: es paga per dia, gastis el que gastis
        ...perCada(POTENCIES, ({ clau, preu, quan }) => ({
            [`kw${clau}`]: {
                nom: `Potència contractada ${enPeriode(clau)}`,
                unitat: 'kW',
                valor: 3.45,
                font: 'contracte',
                que: `Marca quants aparells pots tenir engegats alhora, ${quan}. Si et passes, salta la llum.`,
            },
            [`preuKw${clau}`]: {
                nom: `Preu de la potència ${enPeriode(clau)}`,
                unitat: '€/kW·dia',
                valor: preu,
                font: 'contracte',
                que: 'El que pagues cada dia per cada kW contractat, el facis servir o no.',
            },
            [`potencia${clau}`]: {
                nom: `Import de la potència ${enPeriode(clau)}`,
                unitat: '€',
                op: 'producte',
                de: [`kw${clau}`, 'dies', `preuKw${clau}`],
                que: 'Es paga per kW contractat i per dia. No depèn de la llum que gastes.',
            },
        })),
        potencia: {
            nom: 'Total de la potència',
            unitat: '€',
            op: 'suma',
            de: claus('potencia', POTENCIES),
            que: 'És fix: el pagues encara que siguis tot el mes de vacances.',
        },

        // L'energia: es paga pel que has gastat
        ...perCada(PERIODES, ({ clau, kwh, preu, quan }) => ({
            [`kwh${clau}`]: {
                nom: `Energia consumida ${enPeriode(clau)}`,
                unitat: 'kWh',
                valor: kwh,
                font: 'comptador',
                que: quan,
            },
            [`preu${clau}`]: {
                nom: `Preu del kWh ${enPeriode(clau)}`,
                unitat: '€/kWh',
                valor: preu,
                font: 'contracte',
                que: 'El que costa cada kWh gastat en aquest període. Canvia d’una companyia a una altra.',
            },
            [`energia${clau}`]: {
                nom: `Import de l’energia ${enPeriode(clau)}`,
                unitat: '€',
                op: 'producte',
                de: [`kwh${clau}`, `preu${clau}`],
                que: 'Els kWh gastats en aquest període, al seu preu.',
            },
        })),
        kwhTotal: {
            nom: 'Energia consumida aquest mes',
            unitat: 'kWh',
            op: 'suma',
            de: claus('kwh', PERIODES),
            que: '1 kWh és el que gasta en una hora un aparell de 1.000 W, com una estufa elèctrica petita.',
        },
        energia: {
            nom: 'Total de l’energia',
            unitat: '€',
            op: 'suma',
            de: claus('energia', PERIODES),
            que: 'És la part que depèn de tu: de quanta llum gastes i de l’hora en què la gastes.',
        },

        // Altres conceptes
        preuBoSocial: {
            nom: 'Aportació diària al bo social',
            unitat: '€/dia',
            valor: 0.0247,
            font: 'estat',
            que: 'Uns cèntims per dia, a totes les factures.',
        },
        boSocial: {
            nom: 'Finançament del bo social',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuBoSocial'],
            que: 'El bo social és un descompte per a famílies que ho necessiten. El paguem entre tots els contractes.',
        },
        preuComptador: {
            nom: 'Lloguer del comptador per dia',
            unitat: '€/dia',
            valor: 0.0266,
            font: 'estat',
            que: 'Uns 80 cèntims al mes, si el comptador no és teu.',
        },
        comptador: {
            nom: 'Lloguer del comptador',
            unitat: '€',
            op: 'producte',
            de: ['dies', 'preuComptador'],
            que: 'El comptador sol ser de l’empresa que porta la llum fins a casa, i te’l lloga.',
        },

        altres: {
            nom: 'Altres conceptes',
            unitat: '€',
            op: 'suma',
            de: ['boSocial', 'comptador'],
            que: 'El bo social i el comptador, junts.',
        },

        // Impostos
        baseImpost: {
            nom: 'Base de l’impost elèctric',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'boSocial'],
            que: 'Els imports sobre els quals es calcula aquest impost.',
        },
        tipusImpost: {
            nom: 'Tipus de l’impost elèctric',
            unitat: '%',
            valor: 5.11269632,
            font: 'estat',
            que: 'Al paper surt arrodonit. El valor exacte és 5,11269632 %.',
        },
        impost: {
            nom: 'Impost elèctric',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusImpost', 'baseImpost'],
            que: 'Un impost que només es paga per l’electricitat.',
        },
        baseIva: {
            nom: 'Base de l’IVA',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'boSocial', 'comptador', 'impost'],
            que: 'Tots els altres imports. L’impost elèctric també hi és: pagues un impost sobre un altre impost.',
        },
        tipusIva: {
            nom: 'Tipus de l’IVA',
            unitat: '%',
            decimals: 0,
            valor: 21,
            font: 'estat',
            que: 'El mateix que pagues quan compres roba o un mòbil.',
        },
        iva: {
            nom: 'IVA',
            unitat: '€',
            op: 'percentatge',
            de: ['tipusIva', 'baseIva'],
            que: 'L’impost sobre gairebé tot el que comprem.',
        },
        total: {
            nom: 'Total que has de pagar',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'energia', 'altres', 'impostos'],
            que: 'La suma de les quatre parts de la factura.',
        },
        costDia: {
            nom: 'Cost mitjà de cada dia',
            unitat: '€',
            op: 'quocient',
            de: ['total', 'dies'],
            que: 'El que t’ha costat la llum cada dia, si tots els dies haguessin estat iguals.',
        },

        // El consum de l'últim any
        ...perCada(MESOS, ([clau, quan, valor]) => ({
            [`mes${clau}`]: {
                nom: `Energia consumida ${quan}`,
                unitat: 'kWh',
                valor,
                font: 'comptador',
                que: 'Cada barra del gràfic és un mes. Com més alta, més energia es va gastar.',
            },
        })),
        kwhAny: {
            nom: 'Energia consumida en 12 mesos',
            unitat: 'kWh',
            op: 'suma',
            de: barres,
            que: 'La suma de les dotze barres del gràfic.',
        },
        mesosAny: {
            nom: 'Mesos del gràfic',
            unitat: 'mesos',
            valor: barres.length,
            font: 'calendari',
            que: 'Els dotze últims mesos: hi ha una barra per a cada un.',
        },
        mitjana: {
            nom: 'Mitjana de cada mes',
            unitat: 'kWh',
            op: 'quocient',
            de: ['kwhAny', 'mesosAny'],
            que: 'El que s’hauria gastat cada mes si tots els mesos fossin iguals.',
        },

        // On van els diners
        fix: {
            nom: 'Part fixa',
            unitat: '€',
            op: 'suma',
            de: ['potencia', 'boSocial', 'comptador'],
            que: 'El que es paga per dia, encara que no encenguis cap llum.',
        },
        impostos: {
            nom: 'Impostos',
            unitat: '€',
            op: 'suma',
            de: ['impost', 'iva'],
            que: 'Els dos impostos junts.',
        },
        ...PartsDelTotal.nodes(PARTS),

        // El que no entra a cap càlcul, però s'ha de saber trobar
        numFactura: { ...DADES.numFactura, dada: 'LO26-1130-004718' },
        iban: { ...DADES.iban, dada: 'ES00 0000 0000 00** **** 0000' },
        numComptador: { ...DADES.numComptador, dada: '00 000 000 000' },
        cups: {
            nom: 'CUPS',
            dada: 'ES00 0000 0000 0000 0000 AA 0F',
            que: 'El codi del punt on arriba la llum a casa teva. No canvia encara que canviïs d’empresa.',
        },
        refContracte: {
            nom: 'Referència del contracte',
            dada: '0000 0000 0000',
            que: 'El número del teu contracte amb l’empresa que et ven la llum. Si canvies d’empresa, en tindràs un altre.',
        },
        permanencia: {
            nom: 'Permanència',
            dada: 'No',
            que: 'Si n’hi hagués i canviessis d’empresa abans d’hora, et podrien cobrar una penalització.',
        },
        telConsultes: {
            nom: 'Telèfon de consultes i contractes',
            dada: '000 000 000',
            que: 'Per a dubtes sobre el preu o el contracte. És de la comercialitzadora, l’empresa que et ven la llum.',
        },
        telReclamacions: {
            nom: 'Telèfon de reclamacions',
            dada: '000 000 001',
            que: 'Si creus que la factura té un error, truca aquí i demana un número de reclamació.',
        },
        telAvaries: {
            nom: 'Telèfon d’avaries',
            dada: '000 000 002',
            que: 'Si et quedes sense llum, truca aquí. És de la distribuïdora, que és qui la porta fins a casa.',
        },
    };

    const fila = (nom, id) => filaDe(nodes, nom, id);

    return {
        nom: 'Factura de la llum',
        portada: {
            titol: 'Ha arribat la factura de la llum',
            text: 'Entre imports, dates i codis hi ha més de {nombres} nombres. No cal entendre-ho tot: en {passos} passos sabràs on has de mirar i d’on surt cada euro.',
            accio: 'Investiguem-la',
        },
        capcalera: {
            logo: 'llum',
            emissor: 'Llums i Ombres',
            titol: 'La factura, passada a net',
            detall: 'De l’1 al 30 de novembre de 2026',
            avis: 'Exemple per aprendre: l’empresa i els preus són inventats.',
        },
        nodes,

        full: [
            {
                tipus: 'taula',
                files: [
                    { nom: 'Dies facturats', nombres: ['dies'] },
                    { nom: 'Total', nombres: ['total'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Potència contractada',
                columnes: ['kW', '× dies', '× €/kW·dia', '= €'],
                files: [
                    ...POTENCIES.map(({ clau }) => fila(clau, 'potencia' + clau)),
                    { nom: 'Total', nombres: [null, null, null, 'potencia'], suma: true },
                ],
            },
            {
                tipus: 'taula',
                titol: 'Energia consumida',
                columnes: ['kWh', '× €/kWh', '= €'],
                files: [
                    ...PERIODES.map(({ clau }) => fila(clau, 'energia' + clau)),
                    { nom: 'Total', nombres: ['kwhTotal', null, 'energia'], suma: true },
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
            { tipus: 'taula', files: [{ nom: 'Total', nombres: ['total'], destaca: true }] },
            {
                tipus: 'barres',
                id: 'dibuixAny',
                titol: 'Consum dels últims 12 mesos, en kWh',
                barres: barres.map((id, i) => ({ id, etiqueta: MESOS[i]?.[0] ?? 'Nov' })),
                mitjana: 'mitjana',
                files: [
                    { nom: 'Total de l’any', nombres: ['kwhAny'] },
                    { nom: 'Mitjana de cada mes', nombres: ['mitjana'] },
                ],
            },
            PartsDelTotal.bloc(PARTS),
        ],

        lectura: [
            {
                titol: 'Quant has de pagar?',
                text: 'Has de pagar {total} per {dies} de llum. Són els dos nombres que cal mirar primer.',
                groc: ['total', 'dies'],
                mira: 'dades',
            },
            {
                titol: 'Què et pots saltar?',
                text: 'Gairebé tot! Els codis, el compte del banc i els telèfons són per fer gestions, i també hi ha publicitat. Per entendre el preu, només et cal el que encara es veu bé.',
                groc: [],
                mira: 'net',
            },
            {
                titol: 'Quines parts té el preu?',
                text: 'Quatre: la potència, l’energia, altres conceptes i els impostos. Si les sumes, surten els {total}.',
                groc: ['total'],
                blau: ['potencia', 'energia', 'altres', 'impostos'],
                mira: 'resum',
            },
            {
                titol: 'Quanta llum has gastat?',
                text: 'Ara mirem el detall, al segon full. Has gastat {kwhTotal}, i el comptador els separa en tres períodes: punta, pla i vall.',
                groc: ['kwhTotal'],
                blau: ['kwhPunta', 'kwhPla', 'kwhVall'],
                mira: 'detall',
            },
            {
                titol: 'Quant val el que has gastat?',
                text: 'Cada període té el seu preu. A la punta: {kwhPunta} × {preuPunta} = {energiaPunta}. Al paper hi diu 0,205000: els zeros del final no canvien res.',
                groc: ['energiaPunta'],
                blau: ['kwhPunta', 'preuPunta'],
                mira: 'detall',
            },
            {
                titol: 'Què pagues encara que no gastis gens?',
                text: 'La potència, el bo social i el comptador es paguen per dia. Aquest mes sumen {fix}, amb la llum encesa o apagada.',
                groc: ['potencia', 'boSocial', 'comptador'],
                blau: ['dies'],
                mira: 'detall',
            },
            {
                titol: 'Quins impostos hi ha?',
                text: 'N’hi ha dos: {impost} i {iva}. L’IVA es calcula sobre tot el que has vist fins ara, fins i tot sobre l’altre impost.',
                groc: ['impost', 'iva'],
                blau: ['baseImpost', 'baseIva'],
                mira: 'detall',
            },
            {
                titol: 'Has gastat més que altres mesos?',
                text: 'La línia del gràfic és la mitjana: {mitjana} cada mes. Al novembre n’has gastat {kwhTotal}, una mica més.',
                groc: ['mitjana', 'kwhTotal'],
                mira: 'grafic',
            },
            {
                titol: 'Ja la saps llegir',
                text: 'Una factura són multiplicacions i, al final, una suma. Toca qualsevol altra part del paper i veuràs per a què serveix.',
                groc: ['total'],
                blau: ['potencia', 'energia', 'altres', 'impostos'],
                mira: 'net',
            },
        ],

        practica: [
            {
                text: 'Quant costa la factura sencera? Toca el nombre.',
                toca: ['total'],
                pista: 'És a les dades de la factura, a dalt del primer full.',
                perque: 'El total és {total}. Surt a les dades de la factura, al resum i al final del detall.',
            },
            {
                text: 'Quin és el preu més barat del kWh? Toca’l.',
                toca: ['preuVall'],
                pista: 'Busca el detall, al segon full, i compara els tres preus de l’energia.',
                perque: 'El kWh més barat és el del període vall: {preuVall}.',
            },
            {
                text: 'Toca un import que pagaries igual encara que no gastessis gens de llum.',
                toca: ['potenciaPunta', 'potenciaVall', 'potencia', 'boSocial', 'comptador', 'altres'],
                pista: 'Ha de ser un import que no surti de multiplicar kWh.',
                perque: 'La potència, el bo social i el comptador es paguen per dia: no depenen dels kWh.',
            },
            {
                falta: 'energiaPla',
                pista: 'Multiplica els kWh pel preu de cada kWh.',
            },
            {
                falta: 'iva',
                pista: 'Per trobar el 21 % d’un nombre, multiplica’l per 0,21.',
            },
            {
                text: 'Quin mes es va gastar més energia? Toca la barra.',
                toca: ['mesGen'],
                pista: 'Busca la barra més alta del gràfic, al primer full.',
                perque: 'Al gener es van gastar {mesGen}. A l’hivern fa més fred i hi ha menys hores de sol.',
            },
            {
                text: 'Compara el consum d’aquest mes amb la mitjana de l’any. Com és?',
                tria: ['5 kWh més alt', '5 kWh més baix', 'Igual que la mitjana'],
                pista: 'Els dos nombres són a sota del gràfic, al primer full.',
                perque: 'Aquest mes s’han gastat {kwhTotal} i la mitjana és de {mitjana}.',
            },
            {
                text: 'Vols canviar de companyia i et demanen el CUPS. Toca’l.',
                toca: ['cups'],
                pista: 'Comença per ES, però no és el compte del banc. Busca les dades del subministrament.',
                perque: 'És el codi del punt on arriba la llum a casa teva. Te’l demanaran per canviar de companyia, de titular o de potència.',
            },
            {
                text: 'Se n’ha anat la llum a tot el carrer. A quin telèfon truques? Toca’l.',
                toca: ['telAvaries'],
                pista: 'No és cap dubte ni cap queixa: és una urgència.',
                perque: 'Les avaries són de la distribuïdora, que és qui porta la llum fins a casa. Per això té un altre telèfon.',
            },
            {
                text: 'Si passes 20 kWh del període punta al període vall, quants euros baixa l’energia?',
                escriu: m => 20 * (m.valor('preuPunta') - m.valor('preuVall')),
                unitat: '€',
                pista: 'Per cada kWh que mous t’estalvies la diferència entre els dos preus.',
                perque: '20 kWh × ({preuPunta} − {preuVall}) = {resposta}. I els impostos també baixen una mica.',
            },
        ],

        prova: {
            resultats: [{ id: 'total', nom: 'Total' }],
            mandos: [
                { id: 'kwhPunta', nom: 'Energia en període punta', min: 0, max: 300, pas: 1 },
                { id: 'kwhPla', nom: 'Energia en període pla', min: 0, max: 300, pas: 1 },
                { id: 'kwhVall', nom: 'Energia en període vall', min: 0, max: 300, pas: 1 },
                {
                    id: 'kwPunta',
                    nom: 'Potència contractada',
                    min: 2.3,
                    max: 6.9,
                    pas: 1.15,
                    canvia: kw => ({ kwPunta: kw, kwVall: kw }),
                },
            ],
            reptes: [
                {
                    text: 'Posa a zero l’energia dels tres períodes. Quant pagues encara?',
                    fet: m => m.valor('kwhTotal') === 0,
                    perque: 'Encara pagues {total}: la part fixa i els seus impostos.',
                },
                {
                    text: 'Fes que el total baixi de 60 € sense gastar menys kWh que al principi.',
                    fet: (m, inicial) => m.valor('total') < 60 && m.valor('kwhTotal') >= inicial.valor('kwhTotal'),
                    perque: 'Hi ha dues maneres: passar energia al període vall o contractar menys potència.',
                },
            ],
        },
    };
})();
