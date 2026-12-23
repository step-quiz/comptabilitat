/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: tests/motor.test.js
 * ROL: El motor contra comptes fets d'una altra manera: el format, la quota i la
 *      TAE (simulant el préstec mes a mes), el graf i la ronda de preguntes.
 * ÚS: node tests/motor.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const { Format, Operacions, Model, Preguntes } = require('./carrega');

const EURO = { unitat: '€' };
const prop = (a, b, marge = 1e-6) => Math.abs(a - b) < marge;

suite('Format');
eq('milers i decimals', Format.text(1234.5, EURO), '1.234,50\u00a0€');
eq('negatius', Format.numero(-0.5, EURO), '−0,50');
eq('sense decimals', Format.text(230, { unitat: 'kWh' }), '230\u00a0kWh');
eq('singular', Format.text(1, { unitat: 'dies' }), '1\u00a0dia');
eq('arrodoneix 1,005 cap amunt', Format.arrodoneix(1.005, 2), 1.01);
eq('arrodoneix 10,125 cap amunt', Format.arrodoneix(10.125, 2), 10.13);
for (const [escrit, x] of [
    ['8,80', 8.8],
    ['8.80', 8.8],
    [' 8,8 € ', 8.8],
    ['1.234,5', 1234.5],
    ['6.694', 6694],
    ['0.142', 0.142],
])
    eq(`llegeix «${escrit}»`, Format.llegeix(escrit), x);
ok('llegeix «hola» → NaN', Number.isNaN(Format.llegeix('hola')));

suite('Quota i TAE');
for (const [capital, tin, mesos, comissio] of [
    [6000, 6.5, 60, 150],
    [6000, 7.25, 36, 0],
    [15000, 12, 84, 300],
    [1000, 0, 12, 0],
]) {
    const nom = `${capital} € al ${tin} % en ${mesos} mesos, comissió ${comissio} €`;
    const quota = Operacions.quota.calcula(capital, tin, mesos);
    let deute = capital;
    for (let mes = 0; mes < mesos; mes++) deute = deute * (1 + tin / 1200) - quota;
    ok(`${nom}: després de l'última quota no es deu res`, prop(deute, 0));

    const tae = Operacions.tae.calcula(capital, comissio, quota, mesos);
    let valorAvui = 0;
    for (let mes = 1; mes <= mesos; mes++) valorAvui += quota / (1 + tae / 100) ** (mes / 12);
    ok(
        `${nom}: a la TAE (${tae.toFixed(2)} %), les quotes valen el que s'ha rebut`,
        prop(valorAvui, capital - comissio, 0.01)
    );
    if (!comissio)
        ok(`${nom}: sense comissió, TAE = (1 + TIN/12)^12 − 1`, prop(tae, 100 * ((1 + tin / 1200) ** 12 - 1)));
}

suite('Trams: sumar els rectangles o comptar unitat per unitat dona el mateix');
{
    const { finsA, entre, mesDe, ampliat } = Operacions;
    const LIMITS = [12, 18, 30, 36];
    const PREUS = [0.82, 1.65, 2.56, 3.41, 4.27];
    const perTrams = x =>
        finsA.calcula(x, LIMITS[0]) * PREUS[0] +
        [1, 2, 3].reduce((suma, i) => suma + entre.calcula(x, LIMITS[i - 1], LIMITS[i]) * PREUS[i], 0) +
        mesDe.calcula(x, LIMITS[3]) * PREUS[4];
    let unitatPerUnitat = 0;
    const diferents = [];
    for (let x = 1; x <= 60; x++) {
        const tram = LIMITS.findIndex(limit => x <= limit);
        unitatPerUnitat += PREUS[tram === -1 ? 4 : tram];
        if (!prop(perTrams(x), unitatPerUnitat)) diferents.push(x);
    }
    ok('de 1 a 60 m³', !diferents.length, diferents.join(', '));
    eq('fins a tres persones, el límit no canvia', [1, 2, 3].map(p => ampliat.calcula(12, p, 4)).join(), '12,12,12');
    eq('des de la quarta, s’allarga', [4, 5, 8].map(p => ampliat.calcula(12, p, 4)).join(), '16,20,32');
}

suite('El graf');
{
    const nodes = {
        kwh: { unitat: 'kWh', valor: 62 },
        preu: { unitat: '€/kWh', valor: 0.142 },
        cost: { unitat: '€', op: 'producte', de: ['kwh', 'preu'] },
        doble: { unitat: '€', op: 'suma', de: ['cost', 'cost'] },
    };
    const m = Model.crea(nodes);
    eq('els resultats s’arrodoneixen al cèntim i es fan servir arrodonits', m.valor('doble'), 17.6);
    eq('d’on surt', m.origen('cost').join(), 'kwh,preu');
    eq('on va a parar', m.desti('cost').join(), 'doble');
    const canviat = m.amb({ kwh: 0 });
    eq('amb() recalcula…', canviat.valor('doble'), 0);
    eq('…i no toca l’original', m.valor('kwh'), 62);
}

suite('La ronda de preguntes');
{
    const model = Model.crea({ a: { unitat: '€', valor: 10.79 }, b: { unitat: '€', valor: 2 } });
    const ronda = Preguntes.crea([{ toca: ['a'] }, { falta: 'a' }, { tria: ['sí', 'no'] }], model);
    eq('bé a la primera', ronda.respon('a'), 'be');
    ronda.seguent();
    eq('un cèntim de marge', Preguntes.crea([{ falta: 'a' }], model).respon(10.78), 'be');
    eq('dos cèntims, no', ronda.respon(10.77), 'pista');
    eq('bé a la segona', ronda.respon(10.79), 'be');
    ronda.seguent();
    ronda.respon('no');
    eq('dos errors: la solució', ronda.respon('no'), 'solucio');
    eq('els resultats', ronda.resultats.join(), 'primera,segona,fallada');
    ronda.seguent();
    ok('acabada', ronda.acabada);
}

finish('MOTOR');
