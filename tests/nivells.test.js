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
};

for (const [id, doc] of Object.entries(Documents)) {
    if (!APART[id]) continue;
    suite(doc.nom);
    const model = Model.crea(doc.nodes);
    const { respostes, diuen } = APART[id]();
    const preguntes = [doc.investiga, doc.practica, doc.prova].flatMap(activitat =>
        activitat.preguntes.filter(p => Preguntes.nivellDe(p) > 1)
    );
    eq('hi ha una resposta per pregunta', respostes.length, preguntes.length);
    preguntes.forEach((p, i) => {
        const titol = `«${Preguntes.titolDe(p, model).slice(0, 60)}…»`;
        if (p.escriu) {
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
