/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/motor.test.js
 * ROL: El motor contra comptes fets d'una altra manera: el format, la quota i la TAE
 *      (simulant el préstec mes a mes), l'IRPF (amb els valors publicats), el graf, les
 *      línies, les adreces i la ronda de preguntes.
 * ÚS: node tests/motor.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const { Format, Operacions, Model, Linia, Preguntes, Adreca } = require('./carrega');

const EURO = { unitat: '€' };
const prop = (a, b, marge = 1e-6) => Math.abs(a - b) < marge;

suite('Format');
eq('milers i decimals', Format.text(1234.5, EURO), '1.234,50\u00a0€');
eq('negatius', Format.numero(-0.5, EURO), '−0,50');
eq('sense decimals', Format.text(230, { unitat: 'kWh' }), '230\u00a0kWh');
eq('singular', Format.text(1, { unitat: 'dies' }), '1\u00a0dia');
eq('sense unitat, el nombre sol', Format.text(32.126, { decimals: 2 }), '32,13');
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

suite('El deute mes a mes i el temps');
{
    const { quota, queda, deutePendent, tae, valorAvui, real } = Operacions;
    const [CAPITAL, TIN, MESOS] = [6000, 6.5, 60];
    const exacta = quota.calcula(CAPITAL, TIN, MESOS);
    const fixa = Format.arrodoneix(exacta, 2);
    ok(
        'mes a mes i al cèntim, el mateix que amb la fórmula',
        [0, 1, 12, 33, 59].every(mes =>
            prop(deutePendent.calcula(CAPITAL, TIN, fixa, mes), queda.calcula(CAPITAL, TIN, fixa, mes), 0.3)
        )
    );
    eq('abans de pagar res es deu tot', deutePendent.calcula(CAPITAL, TIN, fixa, 0), CAPITAL);
    eq('i quan s’ha acabat, res', deutePendent.calcula(CAPITAL, TIN, fixa, MESOS + 1), 0);

    // Portar a avui cada quota, una per una
    const valor = (ara, anual) => {
        let total = ara;
        for (let mes = 1; mes <= MESOS; mes++) total += fixa / (1 + anual / 100) ** (mes / 12);
        return total;
    };
    ok(
        'el que val avui tot el que es pagarà: quota per quota, el mateix',
        [0, 3, 8.5].every(anual => prop(valorAvui.calcula(150, fixa, MESOS, anual), valor(150, anual)))
    );
    ok(
        'si els estalvis donen la TAE, val just els diners que et deixen',
        prop(valorAvui.calcula(150, exacta, MESOS, tae.calcula(CAPITAL, 150, exacta, MESOS)), CAPITAL, 0.01)
    );
    ok('un 10 % quan els preus pugen un 10 % no és res', prop(real.calcula(10, 10), 0));
    ok('100 € al 21 %, si els preus pugen un 10 %, valen 110 €', prop(real.calcula(21, 10), 10));
}

suite('Un préstec amb dos trams, com una hipoteca variable');
{
    const { quota, queda, taeAmbDespeses } = Operacions;
    const [CAPITAL, DESPESA, CADA_MES] = [160000, 380, 22];
    const [primer, segon] = [
        { tin: 1.9, mesos: 12 },
        { tin: 3.914, mesos: 288 },
    ];
    primer.quota = quota.calcula(CAPITAL, primer.tin, primer.mesos + segon.mesos);
    const deute = queda.calcula(CAPITAL, primer.tin, primer.quota, primer.mesos);
    segon.quota = quota.calcula(deute, segon.tin, segon.mesos);
    const pagaTram = (inicial, { tin, mesos, quota: q }) => {
        let resta = inicial;
        for (let mes = 0; mes < mesos; mes++) resta = resta * (1 + tin / 1200) - q;
        return resta;
    };
    ok('el que queda és el mateix, amb la fórmula o mes a mes', prop(pagaTram(CAPITAL, primer), deute));
    ok('després de l’última quota no es deu res', prop(pagaTram(deute, segon), 0));
    ok('sense interès, el que queda baixa sempre igual', queda.calcula(1200, 0, 100, 5) === 700);

    const tae = taeAmbDespeses.calcula(
        CAPITAL,
        DESPESA,
        CADA_MES,
        primer.quota,
        primer.mesos,
        segon.quota,
        segon.mesos
    );
    let valorAvui = 0;
    for (let mes = 1; mes <= primer.mesos + segon.mesos; mes++)
        valorAvui += ((mes <= primer.mesos ? primer : segon).quota + CADA_MES) / (1 + tae / 100) ** (mes / 12);
    ok(
        `a la TAE (${tae.toFixed(2)} %), tot el que es paga val el que s'ha rebut`,
        prop(valorAvui, CAPITAL - DESPESA, 0.01)
    );
}

suite('Préstecs ràpids i targetes');
{
    const { taeDeCop, taeDelTin, tae, deuteNou, mesosFinsAcabar, totalFinsAcabar, quedaria, quota } = Operacions;
    // L'exemple que publica una d'aquestes empreses: 100 € i 33 € d'interessos en 30 dies
    eq('100 € per 133 € en 30 dies: la TAE publicada', Number(taeDeCop.calcula(100, 133, 30).toFixed(2)), 3112.64);
    eq('en un any just, la TAE és l’interès', Number(taeDeCop.calcula(100, 120, 365).toFixed(6)), 20);
    const trimestral = taeDelTin.calcula(12);
    ok('un 1 % cada mes són 12,68 % en un any', prop(trimestral, 12.682503));
    ok(
        'la TAE d’un TIN és la d’un préstec sense comissions',
        prop(tae.calcula(1000, 0, quota.calcula(1000, 19.92, 24), 24), taeDelTin.calcula(19.92), 1e-4)
    );
    eq('el deute nou', deuteNou.calcula(1200, 19.92, 120.08, 40), 1300);

    // Com una llibreta: cada mes s'hi apunten els interessos i es resta la quota
    const llibreta = (deute, tin, fixa) => {
        const cents = x => Math.round(x * 100);
        let [deu, pagat, mesos] = [cents(deute), 0, 0];
        while (deu > 0) {
            deu += Math.round((deu * tin) / 1200);
            const paga = Math.min(deu, cents(fixa));
            [deu, pagat, mesos] = [deu - paga, pagat + paga, mesos + 1];
        }
        return `${mesos} mesos, ${pagat / 100} €`;
    };
    for (const [deute, tin, fixa] of [
        [1300, 19.92, 40],
        [1300, 19.92, 25],
        [1700, 19.92, 40],
        [3000, 26, 70],
        [600, 0, 100],
    ])
        eq(
            `${deute} € al ${tin} %, a ${fixa} € cada mes`,
            `${mesosFinsAcabar.calcula(deute, tin, fixa)} mesos, ${totalFinsAcabar.calcula(deute, tin, fixa)} €`,
            llibreta(deute, tin, fixa)
        );
    // Dos exemples publicats, que donen la TAE
    const tinDe = taxa => 1200 * ((1 + taxa / 100) ** (1 / 12) - 1);
    for (const [deute, taxa, fixa, mesos, total] of [
        [1000, 25, 30, 53, 1585.19],
        [3000, 18.26, 60, 88, 5222],
    ]) {
        eq(
            `${deute} € a ${fixa} € cada mes, TAE del ${taxa} %`,
            mesosFinsAcabar.calcula(deute, tinDe(taxa), fixa),
            mesos
        );
        ok(`…i ${total} € en total`, prop(totalFinsAcabar.calcula(deute, tinDe(taxa), fixa), total, 0.5));
    }
    // I dos de les empreses mateixes: 48 quotes de 47,25 € (l'última, més petita) i 400 € per 558,40 € en un mes
    eq('1.500 € al 21,58 %, a 47,25 € cada mes', mesosFinsAcabar.calcula(1500, 21.58, 47.25), 48);
    ok('…i 2.245,02 € en total', prop(totalFinsAcabar.calcula(1500, 21.58, 47.25), 2245.02, 3));
    ok('…amb una TAE del 23,85 %', prop(taeDelTin.calcula(21.58), 23.85, 0.005));
    ok('400 € per 558,40 €: 5.378,04 %', prop(taeDeCop.calcula(400, 558.4, 365 / 12), 5378.04, 0.005));
    eq('si la quota no passa dels interessos, no s’acaba mai', mesosFinsAcabar.calcula(1300, 19.92, 21.58), Infinity);
    eq('amb un cèntim més, sí', Number.isFinite(mesosFinsAcabar.calcula(1300, 19.92, 21.59)), true);
    eq('quan ja no es deu res, no es deu res', quedaria.calcula(1300, 19.92, 40, 60), 0);
}

suite('Un tant per cent darrere l’altre');
{
    const { apuja, descompta, taxesJuntes, variacio, rebaixa, taxaMitjana, vegadesFinsA, mitjanaPonderada, recta } =
        Operacions;
    eq('apujar tres vegades un 10 %', Format.arrodoneix(apuja.calcula(100, 10, 3), 2), 133.1);
    eq('i una, si no es diu', Format.arrodoneix(apuja.calcula(100, 10), 2), 110);
    ok('descomptar desfà el que apuja', prop(descompta.calcula(apuja.calcula(80, 3, 7), 3, 7), 80));
    eq('100 € amb un 5 % i després un 21 %', Format.arrodoneix(taxesJuntes.calcula(5, 21), 2), 27.05);
    eq('de 80 a 100 puja un 25 %', variacio.calcula(80, 100), 25);
    eq('i de 100 a 80 baixa un 20 %', Format.arrodoneix(rebaixa.calcula(100, 80), 9), 20);
    const mitja = taxaMitjana.calcula(100, 150, 5);
    ok('la taxa mitjana de cinc anys, repetida cinc vegades, dona el mateix', prop(apuja.calcula(100, mitja, 5), 150));
    const dolents = [];
    for (const taxa of [1, 3, 33])
        for (const fins of [150, 200, 1000]) {
            let [x, vegades] = [100, 0];
            for (; x < fins; vegades++) x *= 1 + taxa / 100;
            if (vegades !== vegadesFinsA.calcula(100, fins, taxa)) dolents.push(`${taxa} % fins a ${fins}`);
        }
    ok('quantes vegades calen: amb logaritmes o comptant-les', !dolents.length, dolents.join(', '));
    eq('mitjana ponderada: 2 vegades 5 i 3 vegades 10', mitjanaPonderada.calcula(5, 2, 10, 3), 8);
    eq('una recta', recta.calcula(3, -2, 10), 4);
}

suite('Guardar cada mes i demanar el que es pot pagar');
{
    const { estalviat, capitalDe, quota } = Operacions;
    let guardat = 0;
    const mensual = 1.02 ** (1 / 12);
    for (let mes = 0; mes < 60; mes++) guardat = guardat * mensual + 100;
    ok('5 anys guardant 100 €, al 2 %: mes a mes, el mateix', prop(estalviat.calcula(100, 2, 5), guardat));
    eq('i sense interès, 6.000 €', estalviat.calcula(100, 0, 5), 6000);
    ok(
        'la quota del capital que surt d’una quota és aquella quota',
        prop(quota.calcula(capitalDe.calcula(600, 3.2, 300), 3.2, 300), 600)
    );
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

suite('Ofertes per quantitat: els lots sencers, comptant unitat per unitat');
for (const deCadaUn of [2, 3])
    ok(
        `de ${deCadaUn} en ${deCadaUn}, fins a 30 unitats`,
        Array.from({ length: 31 }, (_, unitats) => unitats).every(unitats => {
            let lots = 0;
            for (let unitat = 1; unitat <= unitats; unitat++) if (unitat % deCadaUn === 0) lots++;
            return Operacions.lots.calcula(unitats, deCadaUn) === lots;
        })
    );

suite('La retenció de l’IRPF, amb un 6,5 % de cotitzacions');
{
    const retencio = (brut, fills) => Operacions.retencio.calcula(brut, 0.065 * brut, fills);
    // Els que donen les taules i els simuladors del 2026
    for (const [brut, fills, pct] of [
        [17094, 0, 3.06], // el salari mínim
        [22000, 0, 11.96],
        [22000, 1, 11.05],
        [22000, 2, 10.03],
        [30000, 0, 16.42],
    ])
        eq(`${brut} €, ${fills} fills`, retencio(brut, fills), pct);
    eq('un sou molt baix no paga', retencio(14000, 0), 0);

    const baixen = [];
    const net = brut => brut * (1 - 0.065 - retencio(brut, 0) / 100);
    for (let brut = 14000; brut <= 70000; brut += 100) if (net(brut + 100) <= net(brut)) baixen.push(brut);
    ok('canviar de tram no fa perdre mai diners: si puja el brut, puja el net', !baixen.length, baixen.join(', '));
}

suite('L’impost per trams');
{
    // Euro a euro: cada un paga el tant per cent del tram on cau
    const TRAMS = [
        [12450, 19],
        [20200, 24],
        [35200, 30],
        [60000, 37],
    ];
    let impost = 0;
    const dolents = [];
    for (let euro = 1; euro <= 60000; euro++) {
        impost += TRAMS.find(([fins]) => euro <= fins)[1] / 100;
        if (euro % 5000 === 0 && !prop(Operacions.escala.calcula(euro), impost)) dolents.push(euro);
    }
    ok('fins a 60.000 €, comptat euro a euro', !dolents.length, dolents.join(', '));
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
    const canviat = m.amb({ kwh: 0 });
    eq('amb() recalcula…', canviat.valor('doble'), 0);
    eq('…i no toca l’original', m.valor('kwh'), 62);
}

suite('Les línies d’un paper');
{
    const nodes = {
        kwh: { nom: 'kWh gastats', unitat: 'kWh' },
        cost: { nom: 'Cost de l’energia', unitat: '€', que: 'El que costa.' },
    };
    const calcul = Linia.llegeix(['Punta {kwh} ×', '{cost}'], nodes, 'z-0');
    eq(
        'una multiplicació explica el resultat',
        [calcul.nombre, calcul.nom, calcul.que].join(' / '),
        'cost / Cost de l’energia / El que costa.'
    );
    eq('i es dona per bona amb qualsevol dels seus nombres', calcul.ids.join(), 'cost,kwh,cost');
    const taula = Linia.llegeix(['{kwh} kWh', '{kwh}', '{cost}', { nombre: 'cost' }], nodes, 'z-2');
    eq('si hi ha uns quants valors, explica el que se li digui', taula.nom, 'Cost de l’energia');
    const codi = Linia.llegeix(['CUPS', 'ES00', { id: 'cups', que: 'Un codi.', cal: 'no' }], nodes, 'z-1');
    eq(
        'un codi no té cap nombre, però sí nom, id i explicació',
        [codi.nombre, codi.nom, codi.id, codi.que].join(),
        ',CUPS,cups,Un codi.'
    );
    const zona = {
        id: 'z',
        cos: [
            'Un text',
            {
                tipus: 'files',
                files: [
                    ['A', '{cost}'],
                    ['B', 'res'],
                ],
            },
        ],
    };
    eq(
        'sense explicació no és cap línia',
        Linia.deZona(zona, nodes)
            .map(l => l.id)
            .join(),
        'cost'
    );
}

suite('La ronda de preguntes');
{
    const model = Model.crea({ a: { unitat: '€', valor: 10.79 }, b: { unitat: '€', valor: 2 } });
    const ronda = Preguntes.crea([{ toca: ['a'] }, { falta: 'a' }, { tria: ['sí', 'no'] }, { toca: ['b'] }], model);
    eq('bé a la primera, si la línia conté el nombre', ronda.respon(['x', 'a']), 'be');
    ronda.seguent();
    eq('un cèntim de marge', Preguntes.crea([{ falta: 'a' }], model).respon(10.78), 'be');
    eq('dos cèntims, no', ronda.respon(10.77), 'pista');
    eq('bé a la segona', ronda.respon(10.79), 'be');
    ronda.seguent();
    ronda.respon('no');
    eq('dos errors: la solució', ronda.respon('no'), 'solucio');
    ronda.seguent();
    ronda.rendeix();
    ok('«No ho sé»: també queda resolta', ronda.resolta);
    eq('els resultats', ronda.resultats.join(), 'primera,segona,fallada,fallada');
    ronda.seguent();
    ok('acabada', ronda.acabada);
    eq('una opinió sempre val', Preguntes.crea([{ vota: ['a', 'b'] }], model).respon('b'), 'be');
}

suite('Les adreces');
for (const [cerca, coixinet, esperada] of [
    ['', '', { id: '', pantalla: '' }],
    ['', '#prestec', { id: 'prestec', pantalla: '' }],
    ['', '#prestec-practica', { id: 'prestec', pantalla: 'practica' }],
    ['', '#prestec-investiga?nivell=2&pregunta=5', { id: 'prestec', pantalla: 'investiga', nivell: 2, pregunta: 5 }],
    ['?nivell=3', '#llum', { id: 'llum', pantalla: '', nivell: 3 }],
    ['?v=8&nivell=hola', '#llum?pregunta=-1', { id: 'llum', pantalla: '' }],
])
    eq(`${cerca}${coixinet}`, JSON.stringify(Adreca.llegeix(cerca, coixinet)), JSON.stringify(esperada));
for (const adreca of [
    '#prestec',
    '#prestec-prova',
    '#prestec-investiga?nivell=1',
    '#prestec-practica?nivell=3&pregunta=9',
])
    eq(`${adreca}, anada i tornada`, Adreca.escriu(Adreca.llegeix('', adreca)), adreca);
eq(
    'la primera pregunta no s’escriu',
    Adreca.escriu({ id: 'llum', pantalla: 'practica', pregunta: 1 }),
    '#llum-practica'
);
eq(
    'per revisar els textos, només amb ?frases=1',
    ['?frases=1', '?nivell=2&frases=1', '?frases=1&nivell=2', '', '?frases=0', '?frases=10', '?mesfrases=1']
        .map(Adreca.revisa)
        .join(),
    'true,true,true,false,false,false,false'
);

suite('Els nivells');
{
    const llista = [{ vota: [] }, { nivell: 3, vota: [] }, { nivell: 2, vota: [] }, { vota: [] }];
    eq('s’acumulen', [1, 2, 3].map(n => Preguntes.delNivell(llista, n).length).join(), '2,3,4');
    const ronda = Preguntes.crea(llista, null, 3);
    ronda.respon();
    ronda.seguent();
    ronda.respon();
    eq('si es comença a mitges, no compten les d’abans', ronda.resultats.join(), ',,primera,primera');
}

finish('MOTOR');
