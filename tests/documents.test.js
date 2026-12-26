/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/documents.test.js
 * ROL: Cada document, un per un i sense saber quin és: el graf és correcte, totes les
 *      línies del paper tenen explicació, les preguntes es poden respondre amb el que es
 *      veu a la pantalla en aquell moment, les pistes no diuen la resposta i els reptes es
 *      poden fer. I el paper quadra: també els nombres que només hi fan soroll.
 *      Un document nou només ha d'afegir els seus nombres clau a ESPERAT.
 * ÚS: node tests/documents.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const { Format, Operacions, Model, Linia, Preguntes, Documents } = require('./carrega');

/** Els nombres clau, calculats a mà. */
const ESPERAT = {
    tiquet: {
        platans: 1.68,
        suma: 57.94,
        rebaixat: 6.6,
        total: 51.34,
        baseC: 12.11,
        quotaC: 2.54,
        iva: 4.84,
        dteCafe: 1.95,
        lotCafe: 5.85,
        kgCafe: 11.7,
        kgPetit: 5.6,
        kgGran: 5.9,
        pctMacarrons: 33,
        pctDetergent: 35,
        pctCafe: 25,
        cadaTots: 1.68,
        pctIvaSou: 3.14,
        valCalaix: 100,
    },
    llum: {
        potencia: 14.9,
        energia: 32.46,
        impost: 2.46,
        iva: 10.79,
        total: 62.15,
        mitjana: 225,
        noDecideix: 48.6,
        impostosJunts: 27.19,
        kwhMes: 0.26,
        preuMitja: 0.141,
        pctPujada: 6.6,
        baixadaIva: 9.1,
        totalUnic: 61.52,
        estalviVall: 2.8,
        boSocialAny: 9.02,
    },
    aigua: {
        consum: 22,
        fix: 34.16,
        aigua: 29.98,
        canon: 14.2,
        iva: 6.73,
        total: 85.07,
        perMes: 42.54,
        preuMitja: 3.87,
        perTrams: 44.18,
        ambPreuUnic: 44.22,
    },
    gas: {
        m3: 84,
        kwh: 987,
        consum: 87.84,
        fixos: 37.96,
        impost: 2.31,
        iva: 26.9,
        total: 155.01,
        mitjana: 1133,
        kwhRecta: 1343,
        anyContracte: 889.27,
        anyTur: 552.45,
        estalviCaldera: 135.28,
        anysCaldera: 16.3,
    },
    nomina: {
        paga: 1500,
        base: 1750,
        cotitzacions: 113.76,
        pctIrpfSou: 10.49,
        irpf: 157.35,
        deduir: 271.11,
        liquid: 1228.89,
        aportacio: 565.26,
        costEmpresa: 2065.26,
        netAny: 17432,
        netAra: 17432,
        netReal: 16859,
        pctMitja: 22.7,
        estalviMes: 122.89,
        estalviat: 16295,
    },
    rapid: {
        interessos: 99,
        tornar: 399,
        taeRapid: 3112.64,
        unAny: 9637.92,
        ambProrroga: 498,
        avui: 104.5,
        totalTerminis: 304.5,
        taeTerminis: 20,
        pctMes: 33,
        acumulat: 300,
        ambProva: 1605,
        guany: 99,
    },
    targeta: {
        tinMes: 1.66,
        interessos: 19.92,
        compres: 120.08,
        deute: 1300,
        disponible: 700,
        tae: 21.84,
        mesos: 48,
        aPagar: 1884.05,
        mesos100: 20,
        aPagar100: 1527.61,
        quotaAny: 120.38,
        deuteMes: 1300,
        interessosProxims: 21.58,
        deuteUnAny: 2637,
        interessosNou: 584.05,
    },
    prestec: {
        quotaMestral: 117.4,
        quotaGarbi: 185.95,
        totalMestral: 7194,
        totalGarbi: 6694.2,
        taeMestral: 7.83,
        taeGarbi: 7.5,
        partInteressos: 27.7,
        mesosPetita: 46,
        quotaLlarga: 144.37,
        totalMes: 235.56,
        mesosMenys: 8,
        estalviAvanc: 160.07,
        cancella: 3868.58,
        interessosFalten: 396.12,
        totalAssegurat: 7608,
        taeAssegurada: 10.47,
        interesReal: 4.37,
    },
    hipoteca: {
        capital: 160000,
        quotaLlevant: 775.49,
        totalLlevant: 239627,
        taeLlevant: 3.54,
        quotaPrimer: 670.4,
        quotaDespres: 830.53,
        quotaMax: 1015.79,
        totalTramuntana: 254217.44,
        taeTramuntana: 4.07,
        interessosMes: 426.67,
        capitalMes: 348.82,
        deuteLlevant: 155752.18,
        mesosMenys: 0,
    },
    refinancament: {
        quotaAra: 526.28,
        faltaMobles: 2885.4,
        faltaAra: 14779.08,
        capital: 13200,
        quotaNou: 196.82,
        totalNou: 19290.72,
        taeNou: 10.88,
        diferencia: 4511.64,
        tinMitja: 9.33,
        pagatAra: 0,
        pagatNou: 396,
        valorAra: 14222,
        valorNou: 17202,
    },
};
const MAX_PARAULES = 40;
const CAL = [undefined, '', 'sempre', 'gestions', 'no'];
const GRUPS = ['casa', 'banc', 'deutes']; // de js/ui/menu.js
const MARQUES_PROPIES = ['nombres', 'passos', 'resposta', 'abans', 'encerts', 'total']; // de js/ui/ronda.js

const paraules = text => text.split(/\s+/).filter(Boolean).length;
const cap = (nom, dolents) => ok(nom, !dolents.length, dolents.join(', '));
const repetits = llista => llista.filter((x, i) => llista.indexOf(x) !== i);
/** Tots els textos que hi ha dins d'unes dades; els que són funció, amb el model. */
function textos(x, model) {
    if (typeof x === 'string') return [x];
    if (typeof x === 'function') return x.length === 1 ? textos(x(model)) : [];
    return x && typeof x === 'object' ? Object.values(x).flatMap(y => textos(y, model)) : [];
}
const zonesDe = paper =>
    paper.cares.flatMap(({ franges }, i) => franges.flat(2).map(z => ({ ...z, full: `full${i + 1}` })));
/** Una fórmula ben escrita (js/ui/formula.js): cada clau és d'un exponent, d'un subíndex o d'una fracció. */
function formulaBona(text) {
    const peca = /[\^_]\{[^{}]+\}|\{[^{}]+\}\/\{[^{}]+\}/g;
    const reduida = text.replace(peca, 'x');
    return reduida === text ? !/[{}^_]/.test(text) : formulaBona(reduida);
}
/** Els nombres que hi ha impresos en una zona, també a la lletra petita i als gràfics. */
const nombresDe = ({ cos }) => [
    ...textos(cos).flatMap(Linia.cita),
    ...cos.flatMap(({ barres = [] }) => barres.map(({ id }) => id)),
];

for (const [id, doc] of Object.entries(Documents)) {
    suite(doc.nom);
    const { nodes, investiga, practica, prova } = doc;
    const model = Model.crea(nodes);
    const zones = zonesDe(doc.paper(model));
    const linies = Object.fromEntries(zones.map(z => [z.id, Linia.deZona(z, nodes)]));

    ok('surt al menú', GRUPS.includes(doc.grup));

    // ── El graf ────────────────────────────────────────────────────────────
    cap(
        'cada nombre té nom i unitat, i és una dada o una operació coneguda sobre nombres que existeixen',
        Object.entries(nodes)
            .filter(([, { nom, unitat, valor, op, de }]) => {
                const be = op ? op in Operacions && de.every(d => d in nodes) : typeof valor === 'number';
                return !(nom && unitat && be);
            })
            .map(([n]) => n)
    );
    for (const [n, x] of Object.entries(ESPERAT[id])) eq(`${n} = ${Format.text(x, nodes[n])}`, model.valor(n), x);

    // ── El paper ───────────────────────────────────────────────────────────
    const { cares } = doc.paper(model);
    ok(
        `«Mira ${cares[0].nom}», «Mira ${cares[1].nom}»`,
        cares.length === 2 && cares.every(({ nom }) => /^(el|la) \S/.test(nom)) && cares[0].nom !== cares[1].nom
    );
    cap('cap zona no es diu igual que una altra', repetits(zones.map(z => z.id)));
    cap(
        'cada zona té nom i explicació, i diu bé si cal mirar-la',
        zones.filter(z => !((z.nom ?? z.titol) && z.que && CAL.includes(z.cal))).map(z => z.id)
    );
    cap(
        'a cada zona es poden tocar totes les línies, o cap: les que no tenen explicació no despisten',
        zones
            .filter(z => {
                const files = z.cos.flatMap(b => (b.tipus === 'taula' ? b.files.slice(1) : (b.files ?? [])));
                const barres = z.cos.flatMap(b => b.barres ?? []);
                return ![0, files.length + barres.length].includes(linies[z.id].length);
            })
            .map(z => z.id)
    );
    cap(
        'cada línia té nom, sense restes de cap nombre, i diu bé si cal mirar-la',
        Object.values(linies)
            .flat()
            .filter(l => !(/^[^{]*[^\s,;:×+{]$/.test(l.nom) && CAL.includes(l.cal)))
            .map(l => l.id)
    );
    {
        // Si dos fulls són el mateix formulari de dues empreses, demanen el mateix i en el mateix ordre
        const etiquetes = z => z.cos.flatMap(b => (b.files ?? []).map(([nom]) => String(nom).replace(/\{.*?\}/g, '')));
        const bessona = z => zones.find(a => a.estil && a.estil === z.estil && a.full !== z.full);
        cap(
            'les mateixes caselles de dues ofertes demanen el mateix, en el mateix ordre',
            zones.filter(z => bessona(z) && etiquetes(z).join() !== etiquetes(bessona(z)).join()).map(z => z.id)
        );
    }

    // ── Els textos ─────────────────────────────────────────────────────────
    const preguntes = [investiga, practica, prova].flatMap(activitat => activitat.preguntes);
    const escrits = [
        ...textos({ ...investiga, preguntes: [] }),
        ...textos([practica.final, prova.final]),
        ...preguntes.flatMap(({ text, ajuda, pista, perque, tria, vota }) =>
            textos([text, ajuda, pista, perque, tria, vota], model)
        ),
        ...Object.values(nodes).flatMap(({ que }) => que ?? []),
        ...zones.flatMap(z => [z.que, ...linies[z.id].map(l => l.que)]),
    ];
    cap(
        `cap text no passa de ${MAX_PARAULES} paraules`,
        escrits.filter(t => paraules(t) > MAX_PARAULES)
    );
    cap(
        'tots els nombres que surten als textos i al paper existeixen',
        [...escrits.flatMap(Linia.cita), ...zones.flatMap(nombresDe)].filter(
            n => !(n in nodes) && !MARQUES_PROPIES.includes(n)
        )
    );
    ok(
        'les preguntes van per nivells: primer les de l’ESO',
        [investiga, practica, prova].every(({ preguntes: llista }) =>
            llista.map(Preguntes.nivellDe).every((n, i, tots) => !i || tots[i - 1] <= n)
        )
    );
    ok(
        'si es demana una opinió, al final se’n parla, trïi el que trïi',
        investiga.preguntes.every(p => !p.vota || p.vota.every(opcio => opcio in investiga.final.text))
    );

    // ── Les preguntes sobre el paper ───────────────────────────────────────
    const nomActivitat = p => (investiga.preguntes.includes(p) ? 'investiga' : 'practica');
    [...investiga.preguntes, ...practica.preguntes].forEach(p => {
        const tipus = Preguntes.tipus(p);
        const nom = `${nomActivitat(p)}, «${Preguntes.titolDe(p, model).slice(0, 40)}…»`;
        const respon = (...respostes) => {
            const ronda = Preguntes.crea([p], model);
            return respostes.map(ronda.respon).at(-1);
        };
        const sencer = on => ['tot', 'full1', 'full2'].includes(on);
        const zonesDeMira = on => zones.filter(z => on === 'tot' || z.full === on || [on].flat().includes(z.id));
        const unSolFull = on => on === 'tot' || new Set(zonesDeMira(on).map(z => z.full)).size === 1;
        /** El que s'hi pot ressaltar: els nombres i les línies. */
        const esVeu = on => zonesDeMira(on).flatMap(z => [...nombresDe(z), ...linies[z.id].map(l => l.id)]);
        const mirades = zonesDeMira(p.mira);
        const visibles = esVeu(p.mira);
        const tocables = mirades.flatMap(z => linies[z.id]);
        ok(`${nom}: el paper va a un lloc que existeix, d’un sol full`, unSolFull(p.mira));
        if (Preguntes.nivellDe(p) > 1) {
            ok(`${nom}: s’ha de buscar al paper i, després, s’ensenya on era`, sencer(p.mira) && p.mostra);
            ok(
                `${nom}: el que s’ensenya és en un sol full, i s’hi podia arribar`,
                unSolFull(p.mostra) && zonesDeMira(p.mostra).every(z => mirades.includes(z))
            );
        } else ok(`${nom}: a l’ESO s’il·lumina el lloc on s’ha de mirar`, !p.mostra && !p.dada && !p.formula);
        cap(
            `${nom}: les fórmules estan ben escrites`,
            textos([p.dada, p.formula], model).filter(f => !formulaBona(f))
        );
        ok(`${nom}: té explicació i, si es pot fallar, pista`, (p.perque || p.falta) && (p.pista || p.vota));
        cap(
            `${nom}: el que s’hi ressalta es veu`,
            [p.groc, p.blau].flatMap(ids => ids ?? []).filter(n => !esVeu(p.mostra ?? p.mira).includes(n))
        );

        if (tipus === 'toca') {
            const bones = tocables.filter(l => l.ids.some(i => p.toca.includes(i)));
            const dolentes = tocables.filter(l => !bones.includes(l));
            ok(`${nom}: hi ha una línia bona`, bones.length > 0 && bones.every(l => respon(l.ids) === 'be'));
            ok(`${nom}: i de dolentes`, dolentes.length > 0 && dolentes.every(l => respon(l.ids) === 'pista'));
            cap(
                `${nom}: tot el que es dona per bo és a la vista`,
                p.toca.filter(i => !tocables.some(l => l.ids.includes(i)))
            );
            if (/^full/.test(p.mira))
                eq(
                    `${nom}: és en una sola zona`,
                    mirades.filter(z => linies[z.id].some(l => bones.includes(l))).length,
                    1
                );
        }
        if (tipus === 'falta' || tipus === 'escriu') {
            const { valor, node } = Preguntes.esperat(p, model);
            ok(
                `${nom}: el nombre bo és bo i un altre, no`,
                respon(valor) === 'be' && respon(valor + 1 + 2 * (p.marge ?? 0)) === 'pista'
            );
            const calen = p.blau ?? [p.falta, ...model.origen(p.falta)];
            cap(
                `${nom}: tots els nombres que calen per fer el compte són a la vista`,
                calen.filter(n => !visibles.includes(n))
            );
            if (p.escriu) {
                const [explicacio] = textos(p.perque, model);
                const valorDe = n => (n === 'resposta' ? Format.text(valor, node) : model.text(n));
                const diu = explicacio.replace(/\{(\w+)\}/g, (_, n) => valorDe(n));
                ok(
                    `${nom}: qui no ho sap, ho llegeix a l’explicació`,
                    [node, {}].some(com => diu.includes(Format.numero(valor, com))) // «3,00» o «3»
                );
            }
            ok(`${nom}: la pista no diu la resposta`, !textos(p.pista, model)[0].includes(Format.numero(valor, node)));
        }
        if (tipus === 'tria') {
            const opcions = Preguntes.opcions(p, model);
            ok(`${nom}: tres opcions diferents`, opcions.length === 3 && !repetits(opcions).length);
            ok(`${nom}: la primera és la bona`, respon(opcions[0]) === 'be' && respon(opcions[1]) === 'pista');
        }
        if (tipus !== 'vota') eq(`${nom}: al segon error es dona la solució`, respon([], []), 'solucio');
    });

    // ── «I si…?» ───────────────────────────────────────────────────────────
    const delFull = prova.full.flatMap(b => [
        ...b.files.flatMap(f => f.nombres),
        ...(b.barres ?? []).flatMap(({ id: i, parts }) => parts ?? [i]),
        ...(b.trams ?? []).flatMap(t => [t.preu, t.limit]),
        ...(b.corbes ?? []).map(({ id: i }) => i),
        b.x?.id,
        b.gastat,
        b.mitjana,
    ]);
    cap(
        'tots els nombres de la còpia neta existeixen',
        delFull.filter(n => n && !(n in nodes))
    );
    prova.preguntes.forEach((p, i) => {
        const { min, max, pas, inici, canvia } = p.mou;
        const posa = x => model.amb(canvia(x, model));
        const blocs = Preguntes.delNivell(prova.full, Preguntes.nivellDe(p)).map(b => b.id);
        const enUnPas = x => x >= min && x <= max && Math.abs((x - min) / pas - Math.round((x - min) / pas)) < 1e-9;
        const nom = `repte ${i + 1}`;
        ok(
            `${nom}: el mando comença on és la factura`,
            enUnPas(inici(model)) && Object.keys(nodes).every(n => posa(inici(model)).valor(n) === model.valor(n))
        );
        const posicions = Array.from({ length: Math.round((max - min) / pas) + 1 }, (_, n) => min + n * pas);
        const esVeuen = [...delFull.filter(Boolean), ...p.resultats.map(r => r.id)];
        cap(
            `${nom}: a cap posició del mando no es veu un nombre impossible`,
            posicions.filter(x => !esVeuen.every(n => Number.isFinite(posa(x).valor(n))))
        );
        ok(
            `${nom}: no és fet d’entrada i es pot fer`,
            !p.fet(model, model) && enUnPas(p.fins) && p.fet(posa(p.fins), model)
        );
        ok(
            `${nom}: va a un bloc de la còpia neta que ja hi és en aquest nivell, i els resultats existeixen`,
            blocs.includes(p.mira) && [...p.resultats.map(r => r.id), ...(p.groc ?? [])].every(n => n in nodes)
        );
    });
}

// Un paper de debò quadra tot: també els nombres que aquí només fan soroll
/** Per mirar un paper zona per zona: les files d'una zona, un bloc d'un tipus i el nombre que hi ha en un text. */
function obre(doc) {
    const model = Model.crea(doc.nodes);
    const zones = zonesDe(doc.paper(model));
    const zona = id => zones.find(z => z.id === id);
    const senseOpcions = fila => fila.filter(tros => typeof tros === 'string');
    const blocDe = (id, tipus) => zona(id).cos.find(b => b.tipus === tipus);
    return {
        model,
        zona,
        blocDe,
        filesDe: (id, tipus) => blocDe(id, tipus).files.map(senseOpcions),
        nombre: text => (Linia.cita(text).length ? model.valor(Linia.cita(text)[0]) : Format.llegeix(text)),
    };
}
const suma = llista =>
    Format.arrodoneix(
        llista.reduce((a, b) => a + b),
        1
    );

suite('El soroll del tiquet del súper');
{
    const { model, filesDe, nombre } = obre(Documents.tiquet);
    const cent = x => Format.arrodoneix(x, 2);
    const total = llista => cent(llista.reduce((a, b) => a + b, 0));
    const compra = ['A', 'B', 'C'].map(lletra => filesDe(`compra${lletra}`, 'taula').slice(1));
    /** Quants n'hi ha: el nombre de davant o, si es ven a pes, els quilos. */
    const quants = producte => nombre(producte.match(/^(\d+|\{\w+:sol\}) /)?.[1] ?? producte.match(/\{\w+\}/)[0]);
    cap(
        'a cada línia, quants × preu = import',
        compra
            .flat()
            .filter(([producte, preu, valor]) => preu && cent(quants(producte) * nombre(preu)) !== nombre(valor))
            .map(([producte]) => producte)
    );
    eq('tots els imports fan la suma', total(compra.flat().map(([, , valor]) => nombre(valor))), model.valor('suma'));
    const articles = compra.flat().reduce((n, [producte]) => n + (/^[\d{]/.test(producte) ? quants(producte) : 1), 0);
    eq('hi ha els articles que diu', articles, nombre(filesDe('total', 'files').find(([n]) => n === 'Articles')[1]));
    eq(
        'les rebaixes aplicades són les que es resten',
        total(filesDe('ofertes', 'files').map(([, valor]) => nombre(valor))),
        model.valor('rebaixat')
    );
    const iva = filesDe('iva', 'taula')
        .slice(1)
        .map(([, ...valors]) => valors.map(nombre));
    ok(
        'IVA: a cada fila, base + quota = total',
        iva.every(([base, quota, tot]) => total([base, quota]) === tot)
    );
    ok(
        'IVA: i cada columna suma l’última fila',
        [0, 1, 2].every(i => total(iva.slice(0, -1).map(fila => fila[i])) === iva.at(-1)[i])
    );
    const [, avui, tots] = filesDe('client', 'files').map(([, valor]) => nombre(valor));
    ok('un punt per euro, i els d’avui ja hi són comptats', avui === 51 && tots > avui);

    // El que diuen els textos
    const v = id => model.valor(id);
    ok(
        'la C és la lletra amb què menys s’ha gastat, i paga més de la meitat de l’IVA',
        v('totalC') < Math.min(v('totalA'), v('totalB')) && v('quotaC') > v('iva') / 2
    );
    ok('a la C, dividir per 1,21 dona la base', v('factorC') === 1.21 && cent(v('totalC') / 1.21) === v('baseC'));
    eq('el canvi, comptat de cap: 66 cèntims i 8 euros', cent(60 - v('total')), 8.66);
    const rebaixes = Documents.tiquet.investiga.final.apunts.files.map(([, id]) => v(id));
    eq('les tres ofertes, de la que rebaixa més a la que menys', rebaixes.join(), '35,33,25');
    const [unitats, segon, menys] = Documents.tiquet.prova.preguntes;
    const compleixen = ({ mou, fet }, posicions) =>
        posicions.filter(x => fet(model.amb(mou.canvia(x, model)), model)).join();
    const de = (min, max, pas) => Array.from({ length: (max - min) / pas + 1 }, (_, i) => min + i * pas);
    eq('el 3 × 2 només guanya de tres en tres', compleixen(unitats, de(1, 12, 1)), '3,6,9,12');
    eq('un 30 % de tots dos és un 60 % del segon, i prou', compleixen(segon, de(50, 100, 5)), '60');
    eq('una cinquena part menys és una quarta part més car', compleixen(menys, de(400, 500, 10)), String(500 * 0.8));
}

suite('El soroll de la factura de la llum');
{
    const { model, zona, blocDe, filesDe, nombre } = obre(Documents.llum);
    cap(
        'lectura actual − lectura anterior = consum',
        filesDe('lectures', 'taula')
            .slice(1)
            .filter(([, abans, ara, consum]) => nombre(ara) - nombre(abans) !== nombre(consum))
    );
    const parts = filesDe('desti', 'files').map(([, part]) => nombre(part));
    eq('la destinació de l’import suma 100 %', suma(parts), 100);
    eq('i la tira de colors té les mateixes parts', blocDe('desti', 'tires').parts.join(), parts.join());
    const [peatges, carrecs] = [1, 2].map(i => Format.arrodoneix((model.valor('total') * parts[i]) / 100, 2));
    const lletraPetita = zona('detallTotal').cos.at(-1).text;
    ok(
        `els peatges (${peatges}) i els càrrecs (${carrecs}) del detall són aquests tants per cent`,
        [peatges, carrecs].every(x => lletraPetita.includes(Format.numero(x, { unitat: '€' })))
    );
    const maxima = filesDe('maximes', 'taula')[1][1].split(' ')[0];
    ok(
        `la potència màxima (${maxima} kW) és la mateixa a les tres bandes on surt`,
        filesDe('consum', 'files').some(([nom, x]) => nom === 'Potència màxima, punta' && x === `${maxima} kW`) &&
            Documents.llum.prova.preguntes.some(({ perque }) => perque.includes(`${maxima} kW`))
    );
}

suite('El soroll de la factura de l’aigua');
{
    const { model, blocDe, filesDe, nombre } = obre(Documents.aigua);
    const dies = (Date.UTC(2026, 10, 30) - Date.UTC(2026, 8, 30)) / 864e5; // entre les dues lectures
    const [, , , perDia, perPersona] = filesDe('comparacio', 'files').map(([, valor]) => nombre(valor));
    eq('litres de cada dia', perDia, Math.round((1000 * model.valor('consum')) / dies));
    eq('litres per persona i dia', perPersona, Math.round((1000 * model.valor('consum')) / dies / 3));
    eq('la tira de colors suma 100 %', suma(blocDe('desti', 'tires').parts), 100);
}

suite('El soroll de la factura del gas');
{
    const { model, blocDe, filesDe, nombre } = obre(Documents.gas);
    const perDia = nombre(filesDe('comparacio', 'files').at(-1)[1]);
    eq('cost de cada dia, amb els dies que té la factura', perDia, Format.arrodoneix(model.valor('total') / 61, 2));
    eq('la tira de colors suma 100 %', suma(blocDe('desti', 'tires').parts), 100);
    // El que sumen els blocs del detall és el total, i les parts de «On van els teus diners», també
    for (const parts of [
        ['gas', 'serveis', 'impostos'],
        ['consum', 'fixos', 'impostos'],
    ])
        eq(
            `${parts.join(' + ')} = total`,
            Format.arrodoneix(
                parts.reduce((s, id) => s + model.valor(id), 0),
                2
            ),
            model.valor('total')
        );
    ok(
        'el consum d’un any és el del grup RL.2: de 5.000 a 15.000 kWh',
        model.valor('kwhAny') > 5000 && model.valor('kwhAny') <= 15000
    );
}

suite('El soroll de la nòmina');
{
    const { model, filesDe, nombre } = obre(Documents.nomina);
    const imports = id => filesDe(id, 'files').map(([, valor]) => nombre(valor));
    const total = llista =>
        Format.arrodoneix(
            llista.reduce((a, b) => a + b),
            2
        );
    const guanyat = imports('meritacions');
    eq('les meritacions sumen el total', total(guanyat.slice(0, -1)), guanyat.at(-1));
    const [comunes, mei, atur, formacio, cotitzat, ...altres] = imports('deduccions');
    eq('les quatre cotitzacions sumen el seu total', total([comunes, mei, atur, formacio]), cotitzat);
    eq('i amb la resta, el total a deduir', total([cotitzat, ...altres.slice(0, -1)]), altres.at(-1));
    const empresa = imports('aportacio');
    eq('el que hi posa l’empresa suma el seu total', total(empresa.slice(0, -2)), empresa.at(-2));
    eq('la nòmina paga el que diu el contracte', model.valor('meritat'), model.valor('paga'));

    // Amb qualsevol dels sous que es poden posar a «I si…?»
    const { min, max } = Documents.nomina.prova.preguntes[0].mou;
    ok('cap sou no és més baix que el mínim: 17.094 € l’any el 2026', min >= 17094);
    ok(
        'cap base no passa de la màxima: 5.101,20 € al mes el 2026',
        model.amb({ brutAny: max }).valor('base') <= 5101.2
    );
    const enUnAny = pagues => model.amb({ pagues }).valor('netAny');
    eq(
        'en 12, en 14 o en 16 pagues, en un any arriba el mateix',
        [12, 16].map(enUnAny).join(),
        [14, 14].map(enUnAny).join()
    );
}

/**
 * El quadre d'amortització ho fa mes a mes i arrodonint; aquí, amb la fórmula. `trams`: el TIN i la quota de
 * cada època i, si no és l'última, fins a quin mes; `capital`, el que es deu al principi.
 */
function comprovaQuadre(doc, clau, trams, capital = 'capital') {
    const { model, filesDe, nombre } = obre(doc);
    const tramDe = mes => trams.find(({ fins = Infinity }) => mes <= fins);
    const queda = mes => {
        const { tin, quota } = tramDe(mes);
        const abans = trams[trams.indexOf(tramDe(mes)) - 1]?.fins ?? 0;
        const deute = abans ? queda(abans) : model.valor(capital);
        return Operacions.queda.calcula(deute, model.valor(tin), model.valor(quota), mes - abans);
    };
    const files = filesDe(`quadre${clau}`, 'taula')
        .slice(1)
        .map(([mes, ...valors]) => [Number(mes.slice(4)), ...valors.map(nombre)]);
    cap(
        `${clau}: a cada fila del quadre, interessos + capital = quota`,
        files
            .filter(([mes, a, b]) => Format.arrodoneix(a + b, 2) !== model.valor(tramDe(mes).quota))
            .map(([mes]) => mes)
    );
    cap(
        `${clau}: el que queda és el que diu la fórmula`,
        files.filter(([mes, , , q]) => Math.abs(q - queda(mes)) > 0.02 * Math.sqrt(mes) + 0.1).map(([mes]) => mes)
    );
}

suite('Els gràfics de corbes, amb cada mando als dos extrems');
for (const [id, doc] of Object.entries(Documents)) {
    const model = Model.crea(doc.nodes);
    const grafics = doc.prova.full.filter(({ tipus }) => tipus === 'corbes');
    const llocs = doc.prova.preguntes.flatMap(({ mou }) =>
        mou ? [mou.min, mou.max].map(valor => model.amb(mou.canvia(valor, model))) : []
    );
    // On no surt cap nombre (un deute que no s'acabaria mai) no hi ha corba, però el nom sempre hi ha de ser
    cap(
        `${id}: el nom de cada corba és sempre en un lloc on n’hi ha, i se’n veu més de la meitat`,
        grafics.flatMap(({ id: grafic, x, corbes }) => {
            const { des = 0, fins, pas } = x;
            const passos = Array.from({ length: Math.round((fins - des) / pas) + 1 }, (_, i) => des + i * pas);
            return corbes
                .filter(({ id: corba, on }) =>
                    llocs.some(lloc => {
                        const hiEs = valor => Number.isFinite(lloc.amb({ [x.id]: valor }).valor(corba));
                        return !hiEs(on) || !hiEs(on + pas) || 2 * passos.filter(hiEs).length <= passos.length;
                    })
                )
                .map(({ nom }) => `${grafic}: ${nom}`);
        })
    );
}

suite('El soroll de les ofertes de préstec');
for (const clau of ['Mestral', 'Garbi'])
    comprovaQuadre(Documents.prestec, clau, [{ tin: `tin${clau}`, quota: `quota${clau}` }]);
{
    const { model, filesDe, nombre } = obre(Documents.prestec);
    cap(
        'el deute de les preguntes és el del quadre d’amortització',
        ['Mestral', 'Garbi'].flatMap(clau =>
            filesDe(`quadre${clau}`, 'taula')
                .slice(1)
                .filter(([mes, , , queda]) => {
                    const mesos = Number(mes.slice(4));
                    return model.amb({ mes: mesos }).valor(`deute${clau}`) !== nombre(queda);
                })
                .map(([mes]) => `${clau}, ${mes}`)
        )
    );
}

suite('El soroll de les ofertes d’hipoteca');
comprovaQuadre(Documents.hipoteca, 'Llevant', [{ tin: 'tinLlevant', quota: 'quotaLlevant' }]);
comprovaQuadre(Documents.hipoteca, 'Tramuntana', [
    { tin: 'tinPrimer', quota: 'quotaPrimer', fins: 12 },
    { tin: 'tinDespres', quota: 'quotaDespres' },
]);

suite('El soroll de l’oferta de refinançament');
comprovaQuadre(Documents.refinancament, 'Nou', [{ tin: 'tinNou', quota: 'quotaNou' }]);

suite('El soroll del préstec ràpid i dels terminis');
{
    const { model, filesDe, nombre } = obre(Documents.rapid);
    const data = text => {
        const [dia, mes, any] = text.split('/').map(Number);
        return Date.UTC(any, mes - 1, dia) / 864e5;
    };
    const [[, avui, primer], [, dia2, segon], [, dia3, tercer], [, , total]] = filesDe('calendari', 'taula').slice(1);
    eq('els tres pagaments sumen el total', suma([primer, segon, tercer].map(nombre)), nombre(total));
    eq('els altres dos són al cap de 30 i de 60 dies', [dia2, dia3].map(d => data(d) - data(avui)).join(), '30,60');
    const dia = filesDe('producteRapid', 'files').find(([nom]) => nom === 'Pagaments')[1];
    eq('el préstec es torna el dia que toca', data(dia.split(' ').at(-1)) - data(avui), model.valor('dies'));

    const [dies, ...preus] = filesDe('preus', 'taula');
    cap(
        'taula de preus: el que es torna és el que es demana i els interessos de cada dia',
        preus.flatMap(([demana, ...torna]) =>
            torna.filter((x, i) => {
                const interessos = (nombre(demana) * model.valor('interesDia') * nombre(dies[i])) / 100;
                return Math.abs(nombre(x) - nombre(demana) - interessos) > 0.005;
            })
        )
    );
    eq('i l’última casella és el préstec del paper', nombre(preus.at(-1).at(-1)), model.valor('tornar'));
    ok(
        'l’1 % de cada dia de retard són 3 €',
        filesDe('costosRapid', 'files').at(-1)[1].endsWith('un 1 % cada dia') && model.valor('capital') === 300
    );
    const recarrec = nombre(filesDe('costosTerminis', 'files').at(-1)[1]);
    ok(
        `el recàrrec d’un termini (${recarrec} €) és més del triple que les despeses`,
        recarrec > 3 * model.valor('gestio')
    );
    const { files } = Documents.rapid.prova.final.apunts;
    const deMes = files.map(([, id]) => model.valor(id));
    ok('de les cinc maneres, de la més barata a la més cara', deMes.join() === [...deMes].sort((a, b) => a - b).join());
    const [prestec, targeta] = [Documents.prestec, Documents.targeta].map(doc => Model.crea(doc.nodes));
    ok(
        'el banc i la targeta són els dels altres papers',
        model.valor('tinBanc') === prestec.valor('tinGarbi') &&
            ['tin', 'quota'].every(id => model.valor(`${id}Targeta`) === targeta.valor(id))
    );
    ok('un 33 % en 30 dies', model.valor('dies') === 30 && model.valor('interessos') === 0.33 * model.valor('capital'));
}

suite('El soroll de l’extracte de la targeta');
{
    const { model, filesDe, nombre } = obre(Documents.targeta);
    const moviments = filesDe('moviments', 'taula').slice(1);
    eq(
        'les compres sumen el total',
        Format.arrodoneix(
            moviments.slice(0, -1).reduce((total, [, , valor]) => total + nombre(valor), 0),
            2
        ),
        nombre(moviments.at(-1)[2])
    );
    const [mes, tots, valen] = filesDe('punts', 'files').map(([, valor]) => nombre(valor));
    eq('un punt per cada euro gastat', mes, Math.floor(model.valor('compres')));
    eq('1.000 punts són 2 €', valen, (2 * tots) / 1000);
    const acaba = new Date(Date.UTC(2026, 10 + model.valor('mesos')));
    eq(
        'la primera quota és al desembre de 2026 i l’última, al novembre de 2030',
        acaba.toISOString().slice(0, 7),
        '2030-11'
    );
    // El que diuen els textos
    const interessos = model.valor('interessos') / model.valor('pagada');
    ok('gairebé la meitat de la quota són interessos', interessos > 0.45 && interessos < 0.5);
    eq('si no hi hagués interessos, menys de 3 anys', Math.ceil(model.valor('deute') / model.valor('quota')), 33);
    const poc = model.amb({ quota: 25 });
    ok('amb 25 € són 10 anys…', Math.round(poc.valor('mesos') / 12) === 10);
    ok('…i es paga més del doble del que es deu', poc.valor('aPagar') > 2 * poc.valor('deute'));
    ok(
        'amb 21 € o amb 19 € no s’acaba mai',
        [21, 19].every(
            quota => Operacions.mesosFinsAcabar.calcula(model.valor('deute'), model.valor('tin'), quota) === Infinity
        )
    );
    const ambPatinet = model.amb({ compres: model.valor('compres') + 400 });
    ok('un patinet de 400 € en costa més de 1.000', ambPatinet.valor('aPagar') - model.valor('aPagar') > 1000);
    comprovaQuadre(Documents.targeta, 'Targeta', [{ tin: 'tin', quota: 'quota' }], 'deute');
}

finish('DOCUMENTS');
