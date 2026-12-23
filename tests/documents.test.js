/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: tests/documents.test.js
 * ROL: Cada document, un per un i sense saber quin és: el graf és correcte, tot el
 *      que es cita existeix i és al full, les preguntes es poden respondre amb el
 *      que es veu, les pistes no diuen la resposta i els reptes es poden fer.
 *      Un document nou només ha d'afegir els seus nombres clau a ESPERAT.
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

const cita = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(id => id !== 'resposta');
const paraules = text => text.split(/\s+/).filter(Boolean).length;
/** Tots els textos d'un document, vinguin d'on vinguin. */
function textos(x) {
    if (typeof x === 'string') return [x];
    return x && typeof x === 'object' ? Object.values(x).flatMap(textos) : [];
}

for (const [id, doc] of Object.entries(Documents)) {
    suite(doc.nom);
    const { nodes, full, lectura, practica, prova, portada } = doc;
    const model = Model.crea(nodes);
    const cap = (nom, dolents) => ok(nom, !dolents.length, dolents.join(', '));
    const blocs = full.map(b => b.id).filter(Boolean);
    const alFull = new Set(full.flatMap(b => [...b.files.flatMap(f => f.nombres), ...(b.barres ?? []).map(x => x.id)]));

    // El graf
    cap(
        'cada node té nom, explicació i unitat',
        Object.keys(nodes).filter(n => !(nodes[n].nom && nodes[n].que && nodes[n].unitat))
    );
    cap(
        'cada node és una dada amb font o una operació coneguda sobre nodes que existeixen',
        Object.keys(nodes).filter(n => {
            const { op, de, valor, font } = nodes[n];
            return op
                ? !(op in Operacions && de.every(d => d in nodes))
                : !(typeof valor === 'number' && font in FONTS);
        })
    );
    for (const [n, x] of Object.entries(ESPERAT[id].valors))
        eq(`${n} = ${Format.text(x, nodes[n])}`, model.valor(n), x);

    // El que es cita existeix, i el que s'ha de tocar o mirar és al full
    const citats = [
        ...textos({ lectura, practica, prova, portada }).flatMap(cita),
        ...lectura.flatMap(p => [...p.groc, ...(p.blau ?? [])]),
        ...practica.flatMap(p => [...(p.toca ?? []), ...(p.falta ? [p.falta] : [])]),
        ...prova.mandos.flatMap(m => [m.id, ...(m.tambe ?? [])]),
        ...prova.resultats.map(r => r.id),
        ...portada.groc,
        ...[...alFull].filter(Boolean),
        ...full.flatMap(b => [b.gastat, b.mitjana, ...(b.trams ?? []).flatMap(t => [t.preu, t.limit])]).filter(Boolean),
    ];
    cap(
        'tots els nombres citats existeixen',
        [...new Set(citats)].filter(n => !(n in nodes))
    );
    cap(
        'la lectura marca nombres que són al full',
        lectura.flatMap(p => p.groc).filter(n => !alFull.has(n))
    );
    cap(
        '«mira» és un bloc o un nombre del full',
        [...lectura, prova].flatMap(p => p.mira ?? []).filter(on => !blocs.includes(on) && !alFull.has(on))
    );
    cap(
        `cap text passa de ${MAX_PARAULES} paraules`,
        textos(doc).filter(t => paraules(t) > MAX_PARAULES)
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
                `${nom}: les respostes són al full`,
                p.toca.filter(n => !alFull.has(n))
            );
        if (p.falta)
            cap(
                `${nom}: es pot calcular amb el que es veu`,
                [p.falta, ...nodes[p.falta].de].filter(n => !alFull.has(n))
            );
        if (tipus !== 'tria') {
            const { valor, node } = p.toca
                ? { valor: model.valor(p.toca[0]), node: nodes[p.toca[0]] }
                : Preguntes.esperat(p, model);
            ok(`${nom}: la pista no diu la resposta`, !p.pista.includes(Format.numero(valor, node)));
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

finish('DOCUMENTS');
