/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/irpf.js
 * ROL: El tant per cent d'IRPF que l'empresa treu de cada nòmina. Depèn del que es guanya
 *      en tot l'any i dels fills, i es calcula com diu el Reglament de l'IRPF (articles 80
 *      a 86):
 *        1. al sou se li resten les cotitzacions, 2.000 € i, si és baix, una reducció;
 *        2. el que queda es reparteix en trams, i cada tram paga més que el d'abans;
 *        3. es treu el que tocaria al mínim per viure: el d'una persona i el dels fills;
 *        4. si el sou és baix, no es paga més que un 43 % del que passa d'un cert límit;
 *        5. el tant per cent és el que surt, comparat amb el sou.
 *      És per al cas més habitual: contracte indefinit, menys de 65 anys i, com a màxim, dos
 *      fills, que compten la meitat per a cada progenitor. Les xifres són les del 2026.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Irpf = (() => {
    const TRAMS = [
        { des: 0, pct: 19 },
        { des: 12450, pct: 24 },
        { des: 20200, pct: 30 },
        { des: 35200, pct: 37 },
        { des: 60000, pct: 45 },
        { des: 300000, pct: 47 },
    ];
    const DESPESES = 2000;
    const MINIM = { persona: 5550, fills: [2400, 2700] };
    const SOSTRE = { pct: 43, finsA: 35200, limits: [15876, 16342, 16867] }; // sense fills, amb un, amb dos

    const percentatge = (pct, x) => (pct * Math.max(0, x)) / 100;

    /** Cada tram només puja el tant per cent del que en passa, no el de tot. */
    const quota = base =>
        TRAMS.reduce((total, { des, pct }, i) => total + percentatge(pct - (TRAMS[i - 1]?.pct ?? 0), base - des), 0);

    /** El que paga l'últim euro de la base: el tant per cent del seu tram. */
    const ultimEuro = base => TRAMS.findLast(({ des }) => base > des)?.pct ?? 0;

    /** La dels sous baixos: com menys es guanya, més gran és. Es va fent petita fins a desaparèixer. */
    function reduccio(net) {
        if (net <= 14852) return 7302;
        if (net <= 17673.52) return 7302 - 1.75 * (net - 14852);
        return Math.max(0, 2364.34 - 1.14 * (net - 17673.52));
    }

    /** `brut` i `cotitzat`, de tot l'any; `fills`: 0, 1 o 2. */
    function retencio(brut, cotitzat, fills) {
        const net = brut - cotitzat;
        const minim = MINIM.fills.slice(0, fills).reduce((total, fill) => total + fill / 2, MINIM.persona);
        const aPagar = quota(net - DESPESES - reduccio(net)) - quota(minim);
        const sostre = brut <= SOSTRE.finsA ? percentatge(SOSTRE.pct, brut - SOSTRE.limits[fills]) : Infinity;
        const pct = (100 * Math.max(0, Math.min(aPagar, sostre))) / brut;
        return Math.floor(100 * pct + 1e-6) / 100; // amb dos decimals, sense arrodonir cap amunt
    }

    return { retencio, quota, ultimEuro };
})();
