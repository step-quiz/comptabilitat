/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/motor/operacions.js
 * ROL: Les operacions que fan els nombres d'un document. Cada operació diu com
 *      es calcula i com s'explica:
 *        calcula(...valors) → nombre
 *        signe  el que es posa davant de cada nombre, a partir del segon. Si no n'hi
 *               ha, el càlcul no s'ensenya: no es pot llegir d'una ullada
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Operacions = (() => {
    /** Quota constant (sistema francès): C·i / (1 − (1 + i)^−n), amb i = TIN / 12. */
    function quota(capital, tin, mesos) {
        const i = tin / 1200;
        return i === 0 ? capital / mesos : (capital * i) / (1 - (1 + i) ** -mesos);
    }

    /**
     * TAE en %: el tipus que fa que les quotes, portades al primer dia, valguin just el que has rebut.
     * El valor de les quotes baixa quan el tipus puja: es busca per bisecció (tipus mensual entre 0 i 1).
     */
    function tae(capital, comissio, quotaMensual, mesos) {
        const rebut = capital - comissio;
        const valorAvui = i => (quotaMensual * (1 - (1 + i) ** -mesos)) / i;
        let [baix, alt] = [0, 1];
        for (let volta = 0; volta < 50; volta++) {
            const mig = (baix + alt) / 2;
            if (valorAvui(mig) > rebut) baix = mig;
            else alt = mig;
        }
        return 100 * ((1 + baix) ** 12 - 1);
    }

    return {
        producte: { signe: '×', calcula: (...factors) => factors.reduce((a, b) => a * b) },
        suma: { signe: '+', calcula: (...sumands) => sumands.reduce((a, b) => a + b) },
        resta: { signe: '−', calcula: (a, b) => a - b },
        quocient: { signe: ':', calcula: (a, b) => a / b },
        percentatge: { signe: 'de', calcula: (tantPerCent, total) => (tantPerCent * total) / 100 },
        proporcio: { signe: ':', calcula: (part, total) => (100 * part) / total },
        // Tarifes per trams: d'una quantitat, la part que cau al primer tram, a un del mig o a l'últim
        finsA: { calcula: Math.min },
        entre: { calcula: (x, limit, seguent) => Math.max(0, Math.min(x, seguent) - limit) },
        mesDe: { calcula: (x, limit) => Math.max(0, x - limit) },
        // On acaba un tram: val per a tres persones o menys i s'allarga per cada una de més
        ampliat: { calcula: (limit, persones, extra) => limit + extra * Math.max(0, persones - 3) },
        quota: { calcula: quota },
        tae: { calcula: tae },
    };
})();
