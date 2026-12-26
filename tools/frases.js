/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tools/frases.js
 * ROL: On és, al codi, cada frase que s'ha canviat al web amb ?frases=1. A la pantalla els
 *      nombres ja hi són escrits i al codi són {id}: aquí es tornen a escriure tots els textos
 *      dels documents, com a la pantalla, i es busca en quins hi ha la frase.
 * ÚS: node tools/frases.js canvis.json    (el que copia «Copiar les frases»)
 *     node tools/frases.js --totes gas    tots els textos d'un document, un a cada línia
 * ============================================================================
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { ARREL, Format, Model, Linia, Preguntes, Documents } = require('../tests/carrega');

const net = text => text.replace(/\s+/g, ' ').trim();
const omple = (text, model, altres = {}) =>
    net(text.replace(/\{(\w+)(?::\w+)?\}/g, (_, id) => altres[id] ?? model.text(id)));

/** Els textos d'una pregunta: [{ camp, font, text }]. `font`: el que hi ha escrit al document. */
function dePregunta(p, model) {
    const { valor, node } = p.falta || p.escriu ? Preguntes.esperat(p, model) : {};
    const altres = {
        ...(node && { resposta: Format.text(valor, node) }),
        ...(p.mou && { abans: model.text(p.resultats[0].id) }),
    };
    const alFinal = p.mou ? model.amb(p.mou.canvia(p.fins, model)) : model; // amb el mando al seu lloc
    return [
        ...['text', 'ajuda', 'pista', 'perque', 'font'].map(camp => [camp, p[camp], camp === 'perque' ? alFinal : model]),
        ...(p.tria || p.vota ? Preguntes.opcions(p, model).map((text, i) => [`opció ${i + 1}`, text, model]) : []),
        ...(p.mou ? [['mou.nom', p.mou.nom, model]] : []),
        ...(p.resultats ?? []).map(({ nom }, i) => [`resultats[${i}].nom`, nom, model]),
    ]
        .filter(([, font]) => font)
        .map(([camp, font, m]) => ({ camp, font, text: omple(typeof font === 'function' ? font(m) : font, m, altres) }));
}

/** Tots els textos de la pissarra d'un document: [{ on, font, text }]. */
function textosDe(id) {
    const doc = Documents[id];
    const model = Model.crea(doc.nodes);
    const activitats = ['investiga', 'practica', 'prova'].flatMap(clau => {
        const { obre, preguntes, final } = doc[clau];
        const finals = typeof final.text === 'object' ? Object.values(final.text) : [final.text];
        return [
            ...Object.entries(obre ?? {}).map(([camp, font]) => ({ camp: `obre.${camp}`, font })),
            ...[final.titol, ...finals].filter(Boolean).map((font, i) => ({ camp: `final[${i}]`, font })),
        ]
            .map(x => ({ ...x, text: omple(x.font, model, { encerts: '…', total: '…', nombres: '…', passos: '…' }) }))
            .concat(
                preguntes.flatMap((p, i) =>
                    dePregunta(p, model).map(x => ({ ...x, camp: `pregunta ${i + 1}, ${x.camp}` }))
                )
            )
            .map(({ camp, ...x }) => ({ on: `${id}, ${clau}, ${camp}`, ...x }));
    });
    const linies = doc
        .paper(model)
        .cares.flatMap(({ franges }) => franges.flat(2))
        .flatMap(zona => [
            { on: `${id}, zona ${zona.id}`, font: zona.que },
            ...Linia.deZona(zona, doc.nodes).map(({ id: linia, que }) => ({
                on: `${id}, zona ${zona.id}, línia ${linia}`,
                font: que,
            })),
        ])
        .filter(({ font }) => font)
        .map(x => ({ ...x, text: omple(x.font, model) }));
    return [...activitats, ...linies];
}

/** Els fitxers que porten un text tal com està escrit, i a quina línia. */
const FITXERS = ['js/documents', 'js/ui', 'js/motor'].flatMap(carpeta =>
    fs.readdirSync(path.join(ARREL, carpeta)).map(nom => {
        const fitxer = `${carpeta}/${nom}`;
        return { fitxer, linies: fs.readFileSync(path.join(ARREL, fitxer), 'utf8').split('\n') };
    })
);
const llocs = text =>
    FITXERS.flatMap(({ fitxer, linies }) =>
        linies.flatMap((linia, i) => (linia.includes(text) ? [`${fitxer}:${i + 1}`] : []))
    );

const [que, quin] = process.argv.slice(2);
if (que === '--totes')
    for (const id of quin ? [quin] : Object.keys(Documents))
        for (const { on, text } of textosDe(id)) console.log(`${on}\t${text}`);
else {
    const tots = Object.keys(Documents).flatMap(textosDe);
    for (const { original, nou } of JSON.parse(fs.readFileSync(que, 'utf8')).canvis) {
        console.log(`\n− ${original}\n+ ${nou || '(es treu)'}`);
        const surt = tots.filter(({ text }) => text.includes(net(original)));
        for (const { on, font } of surt)
            console.log(`    ${on}: ${typeof font === 'string' ? `${llocs(font).join(', ')}\n        ${font}` : 'és una funció'}`);
        if (!surt.length) console.log(`    A la pantalla: ${llocs(original).join(', ') || 'no es troba'}`);
    }
}
