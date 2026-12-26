/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/nivells.test.js
 * ROL: Les respostes de Batxillerat i d'universitat, tornades a calcular aquí a part: amb
 *      els nombres que hi ha escrits al paper i sense fer servir cap node del document. I el
 *      que afirmen els textos d'aquestes preguntes, quan és un nombre o una comparació.
 *      A cada document, `respostes` en té una per pregunta de nivell 2 i 3, en el mateix
 *      ordre: el que s'escriu, la primera posició bona del mando o, si es tria o es toca, null.
 *      I `diuen`, el que afirmen els textos.
 * ÚS: node tests/nivells.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const { Format, Model, Preguntes, Documents } = require('./carrega');

const cent = x => Math.round(x * 100 + 1e-7) / 100;
const suma = (...x) => cent(x.flat().reduce((a, b) => a + b, 0));
const de = (min, max, pas) => Array.from({ length: Math.round((max - min) / pas) + 1 }, (_, i) => min + i * pas);
/** Es compta com a l'escola: «1/3» és a prop de 0,33. */
const vora = (x, y, marge) => Math.abs(x - y) <= marge;

// ── Préstecs, sense les fórmules del motor: sumant i mes a mes ──────────────
/** La quota que fa que totes, portades a avui, valguin els diners que et deixen. */
const quotaExacta = (capital, tin, mesos) =>
    capital / de(1, mesos, 1).reduce((total, mes) => total + (1 + tin / 1200) ** -mes, 0);
const quotaDe = (...prestec) => cent(quotaExacta(...prestec));
/** El que encara es deu després d'uns quants mesos pagant. */
const deu = (capital, tin, quota, mesos) => de(1, mesos, 1).reduce(queda => queda * (1 + tin / 1200) - quota, capital);
/** Quants mesos dura un deute, i amb la part que faria falta de l'últim. */
function mesosExactes(deute, tin, quota) {
    let mesos = 0;
    for (; deute * (1 + tin / 1200) > quota; mesos++) deute = deute * (1 + tin / 1200) - quota;
    return mesos + (deute * (1 + tin / 1200)) / quota;
}
const mesosPagant = (...prestec) => Math.ceil(mesosExactes(...prestec) - 1e-4);
/** El que valen avui unes quantes quotes, si un any de temps val un `puja` %. */
const avui = (quota, mesos, puja) =>
    de(1, mesos, 1).reduce((total, mes) => total + quota / (1 + puja / 100) ** (mes / 12), 0);

const APART = {
    tiquet() {
        const iva = (4.84 / 51.34) * 500; // d'un mes de compres com aquesta
        return {
            respostes: [
                null,
                5.2 + 3.9 / 2,
                (100 * iva) / 1500,
                100 * (Math.sqrt(51.34 / 46.9) - 1),
                null,
                100 * (1 - 1.45 / 1.69),
                de(800, 5000, 100).find(sou => iva / sou < 0.02),
                de(0, 20, 1).find(n => 100 / 1.03 ** n < 80),
            ],
            diuen: {
                'amb 4.000 € de sou, un 1,2 %': vora((100 * iva) / 4000, 1.2, 0.05),
                'en dos anys, un 9,5 %: més del doble de 4,6': vora(100 * (51.34 / 46.9 - 1), 9.5, 0.05),
                'de la malla, 284 grams': vora(2000 * (1 - 1.45 / 1.69), 284, 0.5),
            },
        };
    },

    llum() {
        const factura = ({ kwh = [70, 62, 98], preus = [0.205, 0.142, 0.095], kw = 3.45, iva = 21, puja = 1 } = {}) => {
            const potencia = suma([0.098, 0.046].map(preu => cent(kw * 30 * preu)));
            const energia = puja * suma(kwh.map((n, i) => cent(n * preus[i])));
            const [bo, comptador] = [cent(30 * 0.0247), cent(30 * 0.0266)];
            const impost = cent(0.0511269632 * (potencia + energia + bo));
            const base = potencia + energia + bo + comptador + impost;
            return { total: cent(base * (1 + iva / 100)), energia, impostos: impost + cent((base * iva) / 100) };
        };
        const ara = factura();
        const unic = factura({ preus: [0.139, 0.139, 0.139] });
        const ambImpostos = 1.0511269632 * 1.21;
        const passats = n => factura({ kwh: [70 - n, 62, 98 + n] }).total;
        return {
            respostes: [
                0.205 * ambImpostos,
                100 * (ambImpostos - 1),
                null,
                16.4 + 10.9 + (100 * ara.impostos) / ara.total,
                ara.total - unic.total,
                null,
                ara.energia / 230,
                100 * ((0.1 * ara.energia * ambImpostos) / ara.total),
                100 * (1 - 1.1 / 1.21),
                null,
                null,
                null,
                de(0, 200, 1).findLast(punta => factura({ kwh: [punta, 62, 98] }).total <= 80),
                de(0, 2000, 50).findLast(km => cent(0.15 * km * 0.095 * ambImpostos) <= 20),
                de(0, 70, 1).find(n => passats(n) < unic.total),
                null,
            ],
            diuen: {
                'passar 20 kWh a la vall estalvia més que canviar de companyia':
                    ara.total - passats(20) > ara.total - unic.total,
                'el doble de llum no costa el doble': factura({ kwh: [140, 124, 196] }).total < 2 * ara.total,
                'en hores punta, carregar el cotxe costa més del doble': 0.205 > 2 * 0.095,
            },
        };
    },

    aigua() {
        const PREUS = [0.82, 1.65, 2.56, 3.41, 4.27];
        const CANON = [0.52, 1.21, 3.62, 4.82];
        const perTrams = (m3, limits, preus) =>
            suma(
                preus.map((preu, i) =>
                    cent(preu * Math.max(0, Math.min(m3, limits[i] ?? Infinity) - (limits[i - 1] ?? 0)))
                )
            );
        const variable = (m3, persones = 3) => {
            const mes = Math.max(0, persones - 3);
            return suma(
                perTrams(m3, [12 + 4 * mes, 18 + 6 * mes, 30 + 10 * mes, 36 + 12 * mes], PREUS),
                perTrams(m3, [18 + 6 * mes, 30 + 10 * mes, 36 + 12 * mes], CANON)
            );
        };
        const factura = (m3, persones) => {
            const base = suma(21.16, 2, variable(m3, persones));
            return suma(base, cent(0.1 * base), 11);
        };
        const mitjana = m3 => factura(m3) / m3;
        const M3 = de(1, 50, 1);
        return {
            respostes: [
                factura(23) - factura(22),
                null,
                null,
                null,
                variable(22) / 22,
                null,
                M3.findLast(m3 => factura(m3) <= 60),
                factura(22) - factura(17),
                (100 * 2.2 * (2.56 + 1.21) * 1.1) / factura(22),
                factura(15, 2) + factura(22, 3) - factura(37, 5),
                6 * (factura(37, 3) - factura(37, 5)),
                null,
                M3.find(m3 => M3.every(altre => mitjana(altre) >= mitjana(m3))),
                M3.find(m3 => vora(factura(m3), 150, 2)),
                M3.find(m3 => m3 > 1 && 2.01 * m3 < variable(m3)),
                M3.findLast(m3 => mitjana(m3) > 2 * mitjana(22)),
            ],
            diuen: {
                'el primer m³ costa 1,47 €': vora((PREUS[0] + CANON[0]) * 1.1, 1.47, 0.005),
                'els 18 primers m³ costen 19,74 €': perTrams(18, [12, 18, 30, 36], PREUS) === 19.74,
                'i amb 22, la funció a trossos dona el que hi ha al paper': vora(
                    19.74 + 2.56 * (22 - 18),
                    29.98,
                    0.001
                ),
                '12 m³ de més en dos mesos són gairebé 200 litres cada dia': vora(12000 / 61, 200, 5),
                'amb un sol preu, qui gasta menys paga més, i qui gasta més, menys': M3.every(
                    m3 => m3 >= 23 === 2.01 * m3 < variable(m3)
                ),
                'amb 5 m³, gairebé tot és part fixa': 21.16 + 2 + 11 > 4 * variable(5),
            },
        };
    },

    gas() {
        const factura = kwh => {
            const base = suma(19, cent(0.089 * kwh), 17.8, 1.16, cent(0.00234 * kwh));
            return suma(base, cent(0.21 * base));
        };
        const graus = [9.4, 11.3, 16.2, 23.7, 24.6, 15.1];
        const kwh = [2310, 1960, 840, 370, 331, 987];
        const any = kwh.reduce((a, b) => a + b);
        // Mínims quadrats
        const [mx, my] = [graus, kwh].map(llista => llista.reduce((a, b) => a + b) / 6);
        const dx = graus.map(x => x - mx);
        const pendent = dx.reduce((s, d, i) => s + d * (kwh[i] - my), 0) / dx.reduce((s, d) => s + d * d, 0);
        const cadaKwh = (0.089 + 0.00234) * 1.21;
        const unAny = (fix, preu) => (12 * fix + any * (preu + 0.00234)) * 1.21;
        const calefaccio = graus => 11.75 * Math.round(28 + 56 * (1 + 0.07 * (graus - 21)));
        return {
            respostes: [
                factura(331),
                (14 - 9.5) / (0.089 - 0.071),
                (100 * 17.8 * 1.21) / factura(987),
                null,
                unAny(9.5, 0.089) - unAny(8.17, 0.050428),
                24 * 8.9 * 1.21 - 90,
                (100 * (987 - 331)) / 987,
                100 / 14,
                factura(3203 - 124 * 9),
                Math.ceil(2200 / (0.18 * any * cadaKwh)),
                null,
                null,
                de(16, 24, 1).findLast(t => factura(calefaccio(t)) <= 140),
                de(8, 28, 1).find(t => 3203 - 124 * t < 0),
                de(0, 120, 2).find(puja => unAny(8.17, 0.050428 * (1 + puja / 100)) > unAny(9.5, 0.089)),
                de(3000, 15000, 200).find(casa => 2200 / (0.18 * casa * cadaKwh) <= 10),
            ],
            diuen: {
                'la recta de regressió és la de les sis factures':
                    Math.round(pendent) === -124 && Math.round(my - pendent * mx) === 3203,
                'a l’estiu, més de la meitat de l’import amb un terç del gas':
                    factura(331) > factura(987) / 2 && vora(331 / 987, 1 / 3, 0.01),
                'uns 567 kWh al mes, i l’altra companyia convindria': vora(any / 12, 567, 0.5) && any / 12 > 250,
                'gairebé el doble que ara': vora(factura(2087) / factura(987), 1.8, 0.05),
                'un kWh de calor: 0,06 € amb la bomba i 0,12 € amb la caldera':
                    vora(0.18 / 3, 0.06, 0.001) && vora(cadaKwh / 0.9, 0.12, 0.005),
                'la tranquil·litat val més de 300 € l’any': unAny(9.5, 0.089) - unAny(8.17, 0.050428) > 300,
            },
        };
    },

    nomina() {
        const impost = base =>
            base <= 12450
                ? 0.19 * base
                : base <= 20200
                  ? 2365.5 + 0.24 * (base - 12450)
                  : base <= 35200
                    ? 4225.5 + 0.3 * (base - 20200)
                    : 8725.5 + 0.37 * (base - 35200);
        const reduccio = net =>
            net <= 14852 ? 7302 : net <= 17673.52 ? 7302 - 1.75 * (net - 14852) : 2364.34 - 1.14 * (net - 17673.52);
        const retencio = brut => {
            const net = brut * (1 - 0.065);
            const quota = impost(Math.max(0, net - 2000 - Math.max(0, reduccio(net)))) - 0.19 * 5550;
            return Math.floor((1e4 * Math.max(0, Math.min(quota, 0.43 * (brut - 15876)))) / brut + 1e-6) / 100;
        };
        const nomina = brut => {
            const paga = cent(brut / 14);
            const base = paga + cent((2 * paga) / 12);
            const irpf = cent((retencio(brut) * paga) / 100);
            const mes = cent(paga - irpf - suma([4.7, 0.15, 1.55, 0.1].map(pct => cent((pct * base) / 100))));
            return { mes, any: 12 * mes + 2 * (paga - irpf) };
        };
        const ara = nomina(21000);
        const empresa = suma([23.6, 0.75, 1.65, 5.5, 0.6, 0.2].map(pct => cent((pct * 1750) / 100)));
        /** Un tant cada mes, amb interessos mensuals que en un any fan un 2 %. */
        const guardat = (mes, anys) => {
            let total = 0;
            for (let n = 0; n < 12 * anys; n++) total = total * 1.02 ** (1 / 12) + mes;
            return total;
        };
        return {
            respostes: [
                null,
                (100 * impost(25000)) / 25000,
                100 - 6.5 - 10.49,
                null,
                (100 * ara.any) / (21000 + 12 * empresa),
                null,
                100 * (1 - 1.03 / 1.034),
                Math.round(de(1, 40, 1).reduce(([total, sou]) => [total + sou, sou * 1.02], [0, 21000])[0]),
                100 * ((1221 / 735.9) ** (1 / 8) - 1),
                null,
                (100 * 12 * 800) / ara.any,
                4 * 0.7 * 1750,
                de(10000, 60000, 1000).find(base => impost(base) >= base / 4),
                de(20, 40, 1).find(hores => nomina((21000 * hores) / 40).mes >= 1100),
                de(20000, 24000, 100).find(brut => Math.round(nomina(brut).any / 1.034) >= Math.round(ara.any)),
                de(5, 50, 1).find(pct => guardat((pct * ara.mes) / 100, 10) >= 40000),
            ],
            diuen: {
                '84 € de diferència': 21000 * 0.004 === 84,
                'més d’un milió, que són 840.000 € d’avui': 40 * 21000 === 840000,
                'el salari mínim, un 65,9 % més': vora(100 * (1221 / 735.9 - 1), 65.9, 0.05),
                'el 2 % de 3.000 € són 60 €': 0.02 * 3000 === 60,
                'amb 34 hores, un 15 % menys de feina i un 9 % menys de net':
                    34 / 40 === 0.85 && vora(nomina((21000 * 34) / 40).mes / ara.mes, 0.91, 0.005),
                '22.200 € són un 5,7 % més': vora((100 * 22200) / 21000 - 100, 5.7, 0.05),
                'els interessos no són ni una desena part': guardat(307.22, 10) * 0.9 < 120 * 307.22,
                'el tant per cent de tota la base va per sota del de l’últim euro': de(12500, 60000, 500).every(
                    base => impost(base) / base < (impost(base) - impost(base - 1)) / 1
                ),
            },
        };
    },

    prestec() {
        const [mestral, garbi] = [quotaDe(6000, 6.5, 60), quotaDe(6000, 7.25, 36)];
        const totalGarbi = 36 * garbi;
        const enQuatreAnys = quotaDe(6000, 7.25, 48);
        const taeGarbi = 100 * ((1 + 0.0725 / 12) ** 12 - 1);
        // Al Banc Mestral, després de dos anys; al cèntim cada mes, com el quadre que hi ha imprès
        const queden = de(1, 24, 1).reduce(queda => cent(queda + cent((queda * 6.5) / 1200) - mestral), 6000);
        const abaixant = (max, pas) => de(0, max, pas).reverse();
        return {
            respostes: [
                (100 * cent((6000 * 6.5) / 1200)) / mestral,
                null,
                mesosPagant(6000, 7.25, 150),
                60 * (mestral + 6.9) + 150,
                null,
                36 - mesosPagant(6000, 7.25, garbi + 50),
                enQuatreAnys,
                null,
                taeGarbi,
                queden + cent(queden / 100),
                null,
                100 * ((1 + taeGarbi / 100) / 1.03 - 1),
                de(0, 60, 1).find(mes => deu(6000, 6.5, mestral, mes) <= 3000),
                abaixant(10, 0.25).find(tin => 60 * quotaDe(6000, tin, 60) + 150 <= totalGarbi),
                de(0, 12, 0.5).find(dona => 150 + avui(mestral, 60, dona) < avui(garbi, 36, dona)),
                cent(abaixant(2.5, 0.1).find(comissio => avui(mestral, 60, taeGarbi) <= 60 * (100 - comissio))),
            ],
            diuen: {
                'amb l’assegurança, la TAE passa d’un 7,83 a un 10,47 %':
                    vora(avui(mestral, 60, 7.83), 5850, 1) && vora(avui(mestral + 6.9, 60, 10.47), 5850, 1),
                'pagant 50 € més, t’estalvies 160,07 €': vora(
                    totalGarbi - (garbi + 50) * mesosExactes(6000, 7.25, garbi + 50),
                    160.07,
                    0.1
                ),
                'en 48 mesos, 41,58 € menys cada mes i 235,56 € més en total':
                    cent(garbi - enQuatreAnys) === 41.58 && cent(48 * enQuatreAnys - totalGarbi) === 235.56,
                'si ho tornes tot al cap de dos anys, t’estalvies 396,12 €': cent(36 * mestral - queden) === 396.12,
                'a la meitat del temps encara es deu més de la meitat': deu(6000, 6.5, mestral, 30) > 3000,
                'el TIN hauria de ser la meitat': 2 * 3.25 === 6.5,
                'els estalvis haurien de donar més del que cobren els dos bancs': 8.5 > 7.83 && 8.5 > taeGarbi,
                'amb la mateixa TAE, encara pagues 7.146 € contra 6.694,20':
                    cent(60 * mestral + 0.017 * 6000) === 7146 && cent(totalGarbi) === 6694.2,
            },
        };
    },

    hipoteca() {
        const PIS = 160000;
        const [llevant, primer, segon] = [
            quotaDe(PIS, 3.2, 300),
            quotaDe(PIS, 1.9, 300),
            euribor => quotaDe(deu(PIS, 1.9, quotaDe(PIS, 1.9, 300), 12), euribor + 0.6, 288),
        ];
        const variable = euribor => 12 * primer + 288 * segon(euribor);
        const EURIBORS = [-0.272, -0.481, -0.487, 2.828, 4.022, 2.506, 2.217, 3.314];
        const alCapDUnAny = deu(PIS, 3.2, llevant, 12);
        const interessos = mes => (deu(PIS, 3.2, llevant, mes - 1) * 3.2) / 1200;
        const acaba = avanc => mesosPagant(alCapDUnAny - avanc, 3.2, llevant);
        return {
            respostes: [
                segon(4.314) - segon(3.314),
                (100 * deu(PIS, 3.2, llevant, 150)) / PIS,
                600 / quotaExacta(1, 3.2, 300),
                EURIBORS.filter(euribor => variable(euribor) < 300 * llevant).length,
                31 - (llevant - quotaDe(PIS, 2.9, 300)),
                null,
                100 * (segon(4.022) / segon(-0.487) - 1),
                (PIS * 3.2) / 1200,
                mesosPagant(PIS, 3.2, llevant + 100),
                null,
                40000 + 20000 + 380,
                null,
                de(1, 90, 1).find(mes => llevant - interessos(mes) > interessos(mes)),
                de(10, 50, 1).find(anys => quotaDe(PIS, 3.2, 12 * anys) <= 600),
                Format.arrodoneix(
                    de(-0.486, 5.914, 0.1).findLast(euribor => segon(euribor) <= 0.35 * 2400),
                    3
                ),
                de(0, 50000, 1000).find(avanc => acaba(avanc) <= 288 - 60),
            ],
            diuen: {
                'un punt més són més de 1.000 € l’any': 12 * (segon(4.314) - segon(3.314)) > 1000,
                'al principi, més de la meitat de la quota són interessos': interessos(1) > llevant / 2,
                'el pis més car, de 154.700 €': vora(600 / quotaExacta(0.8, 3.2, 300), 154700, 50),
                'el llindar és un euríbor del 2,70 %': variable(2.7) < 300 * llevant && variable(2.71) > 300 * llevant,
                'amb 40 anys, 591,37 €': quotaDe(PIS, 3.2, 480) === 591.37,
                'amb 100 € més, quatre anys abans': 300 - mesosPagant(PIS, 3.2, llevant + 100) >= 48,
                '…i uns 13.000 € menys d’interessos': vora(
                    300 * llevant - (llevant + 100) * mesosExactes(PIS, 3.2, llevant + 100),
                    13000,
                    100
                ),
                'avançar 10.000 €: uns 10.800 € acabant abans…': vora(
                    288 * llevant - 10000 - llevant * mesosExactes(alCapDUnAny - 10000, 3.2, llevant),
                    10800,
                    50
                ),
                '…i uns 4.300 € baixant la quota': vora(
                    288 * (llevant - quotaDe(alCapDUnAny - 10000, 3.2, 288)) - 10000,
                    4300,
                    50
                ),
                'estalviats, gairebé una tercera part del pis': vora(60380 / 200000, 1 / 3, 0.04),
                'el 2023 passava del límit': segon(4.022) > 840 && segon(3.414) <= 840,
                'avançar costa molt menys que 60 quotes': 1.02 * 24000 < 0.6 * 60 * llevant,
            },
        };
    },

    rapid() {
        const enUnAny = (torna, deixa, dies) => (torna / deixa) ** (365 / dies);
        const dosPagaments = avui => (100 + Math.sqrt(1e4 + 400 * (300 - avui))) / (2 * (300 - avui)) - 1;
        const cadaMes = quotaDe(300, 72, 3);
        const deixaDeGuanyar = pct => cent(((100 - pct) * 399) / 100) < 300;
        return {
            respostes: [
                enUnAny(399, 300, 30),
                Math.ceil(300 / 3.3),
                100 * dosPagaments(104.5),
                null,
                100 * (10 / 9 - 1),
                3 * cadaMes - 300 + 15,
                100 * (enUnAny(110, 100, 10) - 1),
                300 * (1.2184 ** (30 / 365) - 1),
                null,
                null,
                null,
                300 + 5 * 3.3,
                de(0, 12, 1).find(n => 300 * 1.33 ** n > 3000),
                de(1, 15, 1).find(pct => (1 + pct / 100) ** 12 >= 2),
                de(0, 50, 1).findLast(pct => !deixaDeGuanyar(pct)),
                de(0, 30, 1.5).findLast(despeses => despeses <= 0.07 * 300),
            ],
            diuen: {
                'acumulant interessos, el doble en 73 dies': Math.ceil((30 * Math.log(2)) / Math.log(1.33)) === 73,
                'l’1,53 % de cada mes és la TAE del paper': vora(
                    100 * ((1 + dosPagaments(104.5)) ** 12 - 1),
                    20,
                    0.005
                ),
                'el 10 % en deu dies, com Xaloc': vora(enUnAny(110, 100, 10), enUnAny(399, 300, 30), 0.5),
                'vint vegades menys que Xaloc': vora(99 / (300 * (1.2184 ** (30 / 365) - 1)), 20, 0.5),
                'al cap de 10 dies, 33 € i una TAE del 4.411 %':
                    10 * 3.3 === 33 && vora(100 * (enUnAny(333, 300, 10) - 1), 4411, 0.5),
                'en 9 mesos, tretze mòbils': Math.floor((300 * 1.33 ** 9) / 300) === 13,
                'es multiplica per 30, quinze vegades més':
                    vora(1.33 ** 12, 30.64, 0.005) && vora(1.33 ** 12 / 2, 15, 0.5),
                'un 24 % és gairebé un de cada quatre': vora(24, 25, 1),
                'amb 21 €, una TAE del 144 %': vora(100 * ((1 + dosPagaments(121)) ** 12 - 1), 144.24, 0.01),
            },
        };
    },

    targeta() {
        const TIN = 19.92;
        const total = (quota, tin = TIN) => quota * mesosExactes(1300, tin, quota);
        const interessos = tin => total(40, tin) - 1300;
        const limit = (() => {
            let [deute, mesos] = [1300, 0];
            for (; deute < 2000; mesos++) deute = deute * 1.0166 + 120 - 40;
            return mesos;
        })();
        const caixer = (50 * 1.0166 + 3) / 50;
        return {
            respostes: [
                40 / 0.0166,
                mesosPagant(1300, TIN, 100),
                null,
                null,
                limit,
                null,
                19.92 / (2 / 1000),
                Math.ceil(Math.log(0.5) / Math.log(1.0166 * 0.95)),
                100 * (caixer ** 12 - 1),
                null,
                null,
                null,
                de(0, 48, 1).find(mes => deu(1300, TIN, 40, mes) < 650),
                de(22, 60, 1).findLast(quota => total(quota) > 2 * 1300),
                de(0, 120, 2).findLast(compres => deu(1300, TIN, 40 - compres, 12) <= 1300),
                Format.arrodoneix(
                    de(1.92, 19.92, 1).findLast(tin => interessos(tin) <= interessos(TIN) / 2),
                    2
                ),
            ],
            diuen: {
                'pagant el doble, menys de la meitat del temps': mesosPagant(1300, TIN, 80) === 20 && 20 < 48 / 2,
                'dels 80 €, més del triple que dels 40 serveixen per deure menys':
                    80 - 1300 * 0.0166 > 3 * (40 - 1300 * 0.0166),
                'de 2.000 €, amb 40 €, 9 anys': Math.round(mesosPagant(2000, TIN, 40) / 12) === 9,
                'la TAE passa de la mitjana, però no 6 punts': 21.84 > 18.27 && 21.84 < 24.27,
                'els estalvis en donen 26 i el deute en costa 284':
                    1300 * 0.02 === 26 && vora(1300 * (1.0166 ** 12 - 1), 284, 0.5),
                'amb la quota doble, 356,44 € menys d’interessos': vora(total(40) - total(80), 356.44, 0.3),
                'al principi, més de la meitat de la quota són interessos': 1300 * 0.0166 > 20,
                'amb menys de 21,58 €, no s’acaba mai': vora(1300 * 0.0166, 21.58, 0.001),
            },
        };
    },

    refinancament() {
        const DEUTES = [
            [8400, 6.95, 36],
            [2700, 8.5, 18],
            [2100, 19.92, 24],
        ];
        const quotes = DEUTES.map(deute => [quotaDe(...deute), deute[2]]);
        const ara = suma(quotes.map(([quota]) => quota));
        const falta = suma(quotes.map(([quota, mesos]) => cent(quota * mesos)));
        const nou = quotaDe(13200, 9.5, 96);
        const pagatAra = mes => suma(quotes.map(([quota, mesos]) => quota * Math.min(mes, mesos)));
        const pagatNou = mes => 396 + nou * mes;
        const MESOS = de(0, 96, 2);
        const avuiNou = puja => 396 + avui(nou, 96, puja);
        const avuiAra = puja => quotes.reduce((total, [quota, mesos]) => total + avui(quota, mesos, puja), 0);
        const dos = quotaExacta(4800, 9.5, 24);
        return {
            respostes: [
                (8400 * 6.95 + 2700 * 8.5 + 2100 * 19.92) / 13200,
                mesosPagant(13200, 9.5, ara),
                null,
                14,
                null,
                132,
                falta / 36,
                null,
                dos,
                avuiNou(3),
                null,
                mesosPagant(2100, 19.92, quotes[2][0] + 100),
                MESOS.find(mes => mes > 2 && pagatNou(mes) > pagatAra(mes)), // abans, només per la comissió
                MESOS.reduce((millor, mes) =>
                    pagatAra(mes) - pagatNou(mes) > pagatAra(millor) - pagatNou(millor) ? mes : millor
                ),
                de(12, 96, 3).find(mesos => quotaDe(13200, 9.5, mesos) <= 350),
                de(0, 20, 1).find(puja => avuiNou(puja) < avuiAra(puja)),
            ],
            diuen: {
                'l’àrea dels tres esglaons és tot el que falta':
                    suma(18 * ara, 6 * (ara - quotes[1][0]), 12 * quotes[0][0]) === falta,
                'del cotxe deus quatre vegades el de la targeta': 8400 === 4 * 2100,
                'al cap de 36 mesos, 9.400 €: més de dues terceres parts':
                    vora(deu(13200, 9.5, nou, 36), 9400, 50) && deu(13200, 9.5, nou, 36) > (2 / 3) * 13200,
                'ajuntant-ne només dos, 5.289 € en comptes de 5.449':
                    vora(24 * dos, 5289, 0.5) && vora(18 * quotes[1][0] + 24 * quotes[2][0], 5449, 0.5),
                '…però la comissió, 144 €, s’ho menja gairebé tot': 5449 - 5289 - 144 > 0 && 5449 - 5289 - 144 < 20,
                'en diners d’avui, el que falta són 14.222 €, i l’altre camí, gairebé 3.000 més':
                    vora(avuiAra(3), 14222, 1) && vora(avuiNou(3) - avuiAra(3), 3000, 30),
                'la meitat de mesos i 244,08 € menys d’interessos': vora(
                    quotes[2][0] * 24 - (quotes[2][0] + 100) * mesosExactes(2100, 19.92, quotes[2][0] + 100),
                    244.08,
                    0.1
                ),
                'amb 96 mesos, 4.511,64 € més': vora(pagatNou(96) - falta, 4511.64, 0.001),
            },
        };
    },
};

for (const [id, doc] of Object.entries(Documents)) {
    suite(doc.nom);
    const model = Model.crea(doc.nodes);
    const { respostes, diuen } = APART[id]();
    const preguntes = [doc.investiga, doc.practica, doc.prova].flatMap(activitat =>
        activitat.preguntes.filter(p => Preguntes.nivellDe(p) > 1)
    );
    eq('hi ha una resposta per pregunta', respostes.length, preguntes.length);
    preguntes.forEach((p, i) => {
        const titol = `«${Preguntes.titolDe(p, model).slice(0, 60)}…»`;
        if (p.escriu || p.falta) {
            const { valor, node } = Preguntes.esperat(p, model);
            const decimals = Format.decimals(node);
            ok(
                `${titol}: ${Format.text(valor, node)}`,
                vora(valor, respostes[i], 0.75 * 10 ** -decimals),
                `a part surt ${respostes[i]}`
            );
        } else if (p.mou && respostes[i] !== null) eq(`${titol}: ${p.fins}`, p.fins, respostes[i]);
        else ok(`${titol}: no és cap càlcul`, respostes[i] === null);
    });
    for (const [text, es] of Object.entries(diuen)) ok(text, es);
}

finish('NIVELLS');
