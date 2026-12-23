/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: tests/documents.test.js
 * ROL: Cada document, un per un i sense saber quin és: el graf és correcte, tot el
 *      que es cita existeix i és al full, les preguntes es poden respondre amb el
 *      que es veu, les pistes no diuen la resposta i els reptes es poden fer.
 *      Un document nou només ha d'afegir els seus nombres clau a ESPERAT.
 *      Si té paper de debò (`paper`), la lectura i les preguntes es fan allà, i es
 *      comprova que quadrin fins i tot els nombres que només hi fan soroll.
 * ÚS: node tests/documents.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const { Format, Operacions, Model, Preguntes, Documents, FONTS } = require('./carrega');

/** Els nombres clau, calculats a mà, i una manera de fer cada repte de «I si…?». */
const ESPERAT = {
    llum: {
        valors: { potencia: 14.9, energia: 32.46, impost: 2.46, iva: 10.79, total: 62.15, mitjana: 225 },
        reptes: [
            { kwhPunta: 0, kwhPla: 0, kwhVall: 0 },
            { kwhPunta: 50, kwhVall: 118 },
        ],
    },
    aigua: {
        valors: { consum: 22, fix: 34.16, aigua: 29.98, canon: 14.2, iva: 6.73, total: 85.07, perMes: 42.54 },
        reptes: [{ lecturaAra: 1284 + 44 }, { persones: 5 }],
    },
    prestec: {
        valors: {
            quotaBoira: 117.4,
            quotaParc: 185.95,
            totalBoira: 7194,
            totalParc: 6694.2,
            taeBoira: 7.83,
            taeParc: 7.5,
        },
        reptes: [{ mesosBoira: 36 }, { mesosBoira: 30 }],
    },
};
const MAX_PARAULES = 40;

const cita = text => [...text.matchAll(/\{(\w+)(?::\d)?\}/g)].map(m => m[1]).filter(id => id !== 'resposta');
const paraules = text => text.split(/\s+/).filter(Boolean).length;
/** Tots els textos d'un document, vinguin d'on vinguin. */
function textos(x) {
    if (typeof x === 'string') return [x];
    return x && typeof x === 'object' ? Object.values(x).flatMap(textos) : [];
}

const cap = (nom, dolents) => ok(nom, !dolents.length, dolents.join(', '));

/** El que hi ha a cada paper: els nombres que s'hi veuen i els llocs on es pot anar (`mira`). */
const delFull = full => ({
    nombres: new Set(full.flatMap(b => [...b.files.flatMap(f => f.nombres), ...(b.barres ?? []).map(x => x.id)])),
    llocs: full.map(b => b.id).filter(Boolean),
});
const zonesDe = paper => paper.cares.flatMap(({ franges }) => franges.flat(2));
/** Les etiquetes d'una casella: el que hi ha imprès a l'esquerra, sense els nombres. */
const etiquetes = zona =>
    zona.cos.flatMap(b => (b.tipus === 'files' ? b.files.map(([nom]) => nom.replace(/\{.*?\}/g, '')) : []));
const delPaper = paper => ({
    nombres: new Set(
        zonesDe(paper).flatMap(({ cos }) => [
            ...textos(cos).flatMap(cita),
            ...cos.flatMap(b => (b.barres ?? []).map(x => x.id)),
        ])
    ),
    llocs: [...zonesDe(paper).map(z => z.id), 'tot', 'net'],
});

for (const [id, doc] of Object.entries(Documents)) {
    suite(doc.nom);
    const { nodes, full, lectura, practica, prova } = doc;
    const model = Model.crea(nodes);
    const paper = doc.paper?.(model);
    const net = delFull(full);
    const { nombres: alPaper, llocs } = paper ? delPaper(paper) : net; // on es llegeix i es practica

    // El graf
    const [textuals, nombres] = [true, false].map(si => Object.keys(nodes).filter(n => 'dada' in nodes[n] === si));
    cap(
        'cada node té nom i explicació, i els nombres, unitat',
        Object.keys(nodes).filter(n => !(nodes[n].nom && nodes[n].que && (nodes[n].unitat || nodes[n].dada)))
    );
    cap(
        'cada nombre és una dada amb font o una operació coneguda sobre nombres que existeixen',
        nombres.filter(n => {
            const { op, de, valor, font } = nodes[n];
            return op
                ? !(op in Operacions && de.every(d => nombres.includes(d)))
                : !(typeof valor === 'number' && font in FONTS);
        })
    );
    cap(
        'les dades que no són nombres es poden trobar al paper',
        textuals.filter(n => !alPaper.has(n))
    );
    for (const [n, x] of Object.entries(ESPERAT[id].valors))
        eq(`${n} = ${Format.text(x, nodes[n])}`, model.valor(n), x);

    // El que es cita existeix, i el que s'ha de tocar o mirar és al full
    const citats = [
        ...textos({ lectura, practica, prova }).flatMap(cita),
        ...lectura.flatMap(p => [...p.groc, ...(p.blau ?? [])]),
        ...lectura.flatMap(p => p.apunts?.files.flatMap(([, ...ids]) => ids) ?? []),
        ...practica.flatMap(p => [...(p.toca ?? []), ...(p.falta ? [p.falta] : [])]),
        ...prova.mandos.flatMap(m => [m.id, ...(m.tambe ?? [])]),
        ...prova.resultats.map(r => r.id),
        ...[...net.nombres, ...alPaper].filter(Boolean),
        ...full.flatMap(b => [b.gastat, b.mitjana, ...(b.trams ?? []).flatMap(t => [t.preu, t.limit])]).filter(Boolean),
    ];
    cap(
        'tots els nombres citats existeixen',
        [...new Set(citats)].filter(n => !(n in nodes))
    );
    cap(
        'la lectura marca nombres que es veuen',
        lectura.flatMap(p => p.groc).filter(n => !alPaper.has(n))
    );
    cap('«mira» és un lloc o un nombre del paper on es fa', [
        ...lectura.flatMap(p => p.mira ?? []).filter(on => !llocs.includes(on) && !alPaper.has(on)),
        ...[prova.mira ?? prova.mandos[0].id].filter(on => !net.llocs.includes(on) && !net.nombres.has(on)),
    ]);
    cap(
        `cap text passa de ${MAX_PARAULES} paraules`,
        textos({ ...doc, paper: paper && zonesDe(paper).map(z => z.que) }).filter(t => paraules(t) > MAX_PARAULES)
    );
    if (paper) {
        const zones = zonesDe(paper);
        cap(
            'cada zona del paper té nom, explicació i un id que no és de cap altra zona ni de cap nombre',
            zones
                .filter(
                    (z, i) =>
                        !(z.que && (z.nom ?? z.titol)) || zones.findIndex(a => a.id === z.id) !== i || z.id in nodes
                )
                .map(z => z.id)
        );
        const bessones = zones.filter(z => z.estil && zones.some(a => a !== z && a.estil === z.estil));
        cap(
            'les mateixes caselles de dues ofertes demanen el mateix, en el mateix ordre',
            bessones
                .filter(z => etiquetes(z).join() !== etiquetes(zones.find(a => a.estil === z.estil)).join())
                .map(z => z.id)
        );
    }

    const opcions = lectura.flatMap(p => p.tria ?? []);
    cap(
        'si es tria a primera vista, un pas posterior en parla, també per a qui no ha triat',
        opcions.length
            ? [...opcions, 'cap'].filter(o => !lectura.some(p => typeof p.text === 'object' && o in p.text))
            : lectura.filter(p => typeof p.text !== 'string').map(p => p.titol)
    );

    // Les preguntes
    practica.forEach((p, i) => {
        const tipus = Preguntes.tipus(p);
        const bona =
            { toca: () => p.toca[0], tria: () => p.tria[0] }[tipus] ?? (() => Preguntes.esperat(p, model).valor);
        const dolenta = { toca: 'cap', tria: 'cap' }[tipus] ?? -1;
        const respon = resposta => Preguntes.crea([p], model).respon(resposta);
        const nom = `pregunta ${i + 1} (${tipus})`;
        ok(`${nom}: la bona és bona i la dolenta, no`, respon(bona()) === 'be' && respon(dolenta) === 'pista');
        ok(`${nom}: té pista i explicació`, Boolean(p.pista && (p.falta || p.perque)));
        if (p.toca)
            cap(
                `${nom}: les respostes es veuen`,
                p.toca.filter(n => !alPaper.has(n))
            );
        if (p.falta)
            cap(
                `${nom}: es pot calcular amb el que es veu`,
                [p.falta, ...nodes[p.falta].de].filter(n => !alPaper.has(n))
            );
        if (tipus !== 'tria') {
            const { valor, node } = p.toca ? {} : Preguntes.esperat(p, model);
            const solucio = p.toca ? model.numero(p.toca[0]) : Format.numero(valor, node);
            ok(`${nom}: la pista no diu la resposta`, !p.pista.includes(solucio));
        }
    });

    // «I si…?»
    for (const { id: m, min, max, pas } of prova.mandos) {
        const passos = (model.valor(m) - min) / pas;
        ok(
            `mando ${m}: comença en un valor del recorregut`,
            model.valor(m) <= max && Math.abs(passos - Math.round(passos)) < 1e-9
        );
    }
    prova.reptes.forEach((repte, i) => {
        ok(
            `repte ${i + 1}: no és fet d'entrada i es pot fer`,
            !repte.fet(model, model) && repte.fet(model.amb(ESPERAT[id].reptes[i]), model)
        );
    });
}

// Un paper de debò quadra tot: també els nombres que aquí només fan soroll
/** Per mirar un paper zona per zona: zona(id), el seu bloc d'un tipus i el nombre que hi ha escrit en un text. */
function obre(doc) {
    const model = Model.crea(doc.nodes);
    const zones = zonesDe(doc.paper(model));
    const zona = id => zones.find(z => z.id === id);
    return {
        model,
        zona,
        blocDe: (id, tipus) => zona(id).cos.find(b => b.tipus === tipus),
        nombre: text => (cita(text).length ? model.valor(cita(text)[0]) : Format.llegeix(text)),
    };
}

suite('El soroll de la factura de la llum');
{
    const { model, zona, blocDe, nombre } = obre(Documents.llum);
    cap(
        'lectura actual − lectura anterior = consum',
        blocDe('lectures', 'taula')
            .files.slice(1)
            .filter(([, abans, ara, consum]) => nombre(ara) - nombre(abans) !== nombre(consum))
    );
    const parts = blocDe('desti', 'files').files.map(([, part]) => nombre(part));
    eq(
        'la destinació de l’import suma 100 %',
        Format.arrodoneix(
            parts.reduce((a, b) => a + b),
            1
        ),
        100
    );
    eq('i la tira de colors té les mateixes parts', blocDe('desti', 'tires').parts.join(), parts.join());
    const [peatges, carrecs] = [1, 2].map(i => Format.arrodoneix((model.valor('total') * parts[i]) / 100, 2));
    const peu = zona('detall').cos.at(-1).text;
    ok(
        `els peatges (${peatges}) i els càrrecs (${carrecs}) del detall són aquests tants per cent`,
        [peatges, carrecs].every(x => peu.includes(Format.numero(x, { unitat: '€' })))
    );
}

suite('El soroll de la factura de l’aigua');
{
    const { model, blocDe, nombre } = obre(Documents.aigua);
    const dies = (Date.UTC(2026, 10, 30) - Date.UTC(2026, 8, 30)) / 864e5; // entre les dues lectures
    const [, , , perDia, perPersona] = blocDe('comparacio', 'files').files.map(([, valor]) => nombre(valor));
    eq('litres de cada dia', perDia, Math.round((1000 * model.valor('consum')) / dies));
    eq('litres per persona i dia', perPersona, Math.round((1000 * model.valor('consum')) / dies / 3));
    const parts = blocDe('desti', 'tires').parts;
    eq(
        'la tira de colors suma 100 %',
        Format.arrodoneix(
            parts.reduce((a, b) => a + b),
            1
        ),
        100
    );
}

suite('El soroll de les ofertes de préstec');
for (const clau of ['Boira', 'Parc']) {
    const { model, blocDe, nombre } = obre(Documents.prestec);
    const [capital, quota] = [model.valor('capital'), model.valor(`quota${clau}`)];
    const i = model.valor(`tin${clau}`) / 1200;
    // El que queda per pagar al cap de n mesos, amb la fórmula: el quadre ho fa mes a mes i arrodonint
    const queda = n => capital * (1 + i) ** n - (quota * ((1 + i) ** n - 1)) / i;
    const files = blocDe(`quadre${clau}`, 'taula').files.slice(1);
    cap(
        `${clau}: a cada fila del quadre, interessos + capital = quota`,
        files.filter(([, a, b]) => Format.arrodoneix(nombre(a) + nombre(b), 2) !== quota).map(([mes]) => mes)
    );
    cap(
        `${clau}: el que queda és el que diu la fórmula`,
        files.filter(([mes, , , q]) => Math.abs(nombre(q) - queda(Number(mes.slice(4)))) > 0.1).map(([mes]) => mes)
    );
}

finish('DOCUMENTS');
