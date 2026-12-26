/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/operacions.js
 * ROL: Les operacions que fan els nombres d'un document. Cada operació diu com
 *      es calcula i com s'explica:
 *        calcula(...valors) → nombre
 *        signe  el que es posa davant de cada nombre, a partir del segon (o, si no és
 *               sempre igual, una llista: el de cada un). Si no n'hi ha, el càlcul no
 *               s'ensenya: no es pot llegir d'una ullada
 * DEPENDÈNCIES: js/motor/format.js, js/motor/irpf.js
 * ============================================================================
 */
'use strict';

const Operacions = (() => {
    /** Quota constant (sistema francès): C·i / (1 − (1 + i)^−n), amb i = TIN / 12. */
    function quota(capital, tin, mesos) {
        const i = tin / 1200;
        return i === 0 ? capital / mesos : (capital * i) / (1 - (1 + i) ** -mesos);
    }

    /** El que queda per tornar després d'haver pagat unes quantes quotes. */
    function queda(capital, tin, quotaMensual, pagades) {
        const i = tin / 1200;
        const creix = (1 + i) ** pagades;
        return i === 0 ? capital - quotaMensual * pagades : capital * creix - (quotaMensual * (creix - 1)) / i;
    }

    /**
     * TAE en %: el tipus que fa que tot el que pagues, portat al primer dia, valgui just el que has rebut.
     * `cadaMes`: el que es paga amb cada quota, a més de la quota; `trams`: quota, mesos, quota, mesos…
     * El valor del que pagues baixa quan el tipus puja: es busca per bisecció (tipus mensual entre 0 i 1).
     */
    function taxaAnual(rebut, cadaMes, trams) {
        function valorAvui(i) {
            let [valor, passats] = [0, 0];
            for (let t = 0; t < trams.length; t += 2) {
                const [quotaMensual, mesos] = trams.slice(t, t + 2);
                valor += ((quotaMensual + cadaMes) * (1 - (1 + i) ** -mesos)) / i / (1 + i) ** passats;
                passats += mesos;
            }
            return valor;
        }
        let [baix, alt] = [0, 1];
        for (let volta = 0; volta < 50; volta++) {
            const mig = (baix + alt) / 2;
            if (valorAvui(mig) > rebut) baix = mig;
            else alt = mig;
        }
        return 100 * ((1 + baix) ** 12 - 1);
    }

    /** `parelles`: valor, pes, valor, pes… */
    function mitjanaPonderada(parelles) {
        let [suma, pesos] = [0, 0];
        for (let i = 0; i < parelles.length; i += 2) {
            const [valor, pes] = parelles.slice(i, i + 2);
            [suma, pesos] = [suma + valor * pes, pesos + pes];
        }
        return suma / pesos;
    }

    const cents = x => Format.arrodoneix(x, 2);
    const ambInteressos = (deute, tin) => cents(deute + cents((deute * tin) / 1200));

    /** El que es deu després d'unes quantes quotes, mes a mes i al cèntim, com al quadre d'amortització. */
    function deutePendent(deute, tin, quotaFixa, mesos) {
        let falta = deute;
        for (let mes = 0; mes < mesos && falta > 0; mes++)
            falta = Math.max(0, cents(ambInteressos(falta, tin) - quotaFixa));
        return falta;
    }

    /**
     * El mateix deute, fins que no en queda res: quants `mesos` dura i el `total` que s'haurà pagat
     * (l'última quota és només el que falta). Si la quota no passa dels interessos, no s'acaba mai.
     */
    function finsAcabar(deute, tin, quotaFixa) {
        if (cents(ambInteressos(deute, tin) - quotaFixa) >= deute) return { mesos: Infinity, total: Infinity };
        let [falta, mesos, total] = [deute, 0, 0];
        for (; falta > 0; mesos++) {
            const deu = ambInteressos(falta, tin);
            const paga = Math.min(quotaFixa, deu);
            falta = cents(deu - paga);
            total = cents(total + paga);
        }
        return { mesos, total };
    }

    /** El que val avui tot el que es pagarà: una part ara i una quota cada mes. `anual`: el que donen els estalvis. */
    function valorAvui(ara, quotaMensual, mesos, anual) {
        const i = (1 + anual / 100) ** (1 / 12) - 1;
        return ara + (i === 0 ? quotaMensual * mesos : (quotaMensual * (1 - (1 + i) ** -mesos)) / i);
    }

    /** El que s'ha ajuntat guardant el mateix cada mes: és el valor d'avui, però amb els mesos cap enrere. */
    const estalviat = (cadaMes, anual, anys) => -valorAvui(0, cadaMes, -12 * anys, anual);

    return {
        producte: { signe: '×', calcula: (...factors) => factors.reduce((a, b) => a * b) },
        suma: { signe: '+', calcula: (...sumands) => sumands.reduce((a, b) => a + b) },
        resta: { signe: '−', calcula: (a, b) => a - b },
        quocient: { signe: ':', calcula: (a, b) => a / b },
        percentatge: { signe: 'de', calcula: (tantPerCent, total) => (tantPerCent * total) / 100 },
        proporcio: { signe: ':', calcula: (part, total) => (100 * part) / total },
        mitjanaPonderada: { calcula: (...parelles) => mitjanaPonderada(parelles) },
        recta: { calcula: (x, pendent, ordenada) => ordenada + pendent * x },
        // Tants per cent, un darrere l'altre: cada un es calcula sobre el que ha deixat el d'abans
        apuja: { calcula: (x, tantPerCent, vegades = 1) => x * (1 + tantPerCent / 100) ** vegades },
        descompta: { calcula: (x, tantPerCent, vegades = 1) => x / (1 + tantPerCent / 100) ** vegades },
        taxesJuntes: { calcula: (...taxes) => 100 * (taxes.reduce((x, taxa) => x * (1 + taxa / 100), 1) - 1) },
        variacio: { calcula: (abans, ara) => 100 * (ara / abans - 1) },
        rebaixa: { calcula: (abans, ara) => 100 * (1 - ara / abans) },
        taxaMitjana: { calcula: (abans, ara, vegades) => 100 * ((ara / abans) ** (1 / vegades) - 1) },
        vegadesFinsA: { calcula: (x, fins, taxa) => Math.ceil(Math.log(fins / x) / Math.log(1 + taxa / 100)) },
        // Ofertes per quantitat: quants lots sencers surten d'unes quantes unitats («3 × 2», «la 2a unitat…»)
        lots: { calcula: (unitats, deCadaUn) => Math.floor(unitats / deCadaUn) },
        // Tarifes per trams: d'una quantitat, la part que cau al primer tram, a un del mig o a l'últim
        finsA: { calcula: Math.min },
        entre: { calcula: (x, limit, seguent) => Math.max(0, Math.min(x, seguent) - limit) },
        mesDe: { calcula: (x, limit) => Math.max(0, x - limit) },
        // On acaba un tram: val per a tres persones o menys i s'allarga per cada una de més
        ampliat: { calcula: (limit, persones, extra) => limit + extra * Math.max(0, persones - 3) },
        // Préstecs
        interessosMes: { calcula: (deute, tin) => (deute * tin) / 1200 },
        quota: { calcula: quota },
        capitalDe: { calcula: (quotaMensual, tin, mesos) => quotaMensual / quota(1, tin, mesos) },
        queda: { calcula: queda },
        deutePendent: { calcula: deutePendent },
        valorAvui: { calcula: valorAvui },
        estalviat: { calcula: estalviat },
        // Un interès, descomptant-hi el que pugen els preus
        real: { calcula: (interes, inflacio) => 100 * ((1 + interes / 100) / (1 + inflacio / 100) - 1) },
        tae: { calcula: (capital, comissio, ...trams) => taxaAnual(capital - comissio, 0, trams) },
        taeAmbDespeses: {
            calcula: (capital, inicial, cadaMes, ...trams) => taxaAnual(capital - inicial, cadaMes, trams),
        },
        // La TAE quan es torna tot de cop al cap d'uns quants dies, i la d'un interès que es cobra cada mes
        taeDeCop: { calcula: (rebut, tornat, dies) => 100 * ((tornat / rebut) ** (365 / dies) - 1) },
        taeDelTin: { calcula: tin => 100 * ((1 + tin / 1200) ** 12 - 1) },
        // Targetes: el que es deu d'un mes per l'altre i, si no es compra res més, quan s'acaba
        deuteNou: {
            signe: ['', '+', '+', '−'],
            calcula: (abans, interessos, compres, pagat) => abans + interessos + compres - pagat,
        },
        mesosFinsAcabar: { calcula: (...deute) => finsAcabar(...deute).mesos },
        totalFinsAcabar: { calcula: (...deute) => finsAcabar(...deute).total },
        quedaria: { calcula: (...deute) => Math.max(0, queda(...deute)) },
        // Nòmines
        retencio: { calcula: Irpf.retencio },
        escala: { calcula: Irpf.quota },
        ultimEuro: { calcula: Irpf.ultimEuro },
    };
})();
