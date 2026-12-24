/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/carrega.js
 * ROL: Executa en Node els scripts sense pantalla (js/motor i js/documents), en
 *      l'ordre d'index.html, i en dona els mòduls. Són scripts clàssics: cada un
 *      deixa una constant global, i aquí es recullen del mateix context.
 * ============================================================================
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ARREL = path.resolve(__dirname, '..');
const llegeix = fitxer => fs.readFileSync(path.join(ARREL, fitxer), 'utf8');
const scripts = [...llegeix('index.html').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);

const context = vm.createContext({});
for (const fitxer of scripts.filter(f => !f.startsWith('js/ui/')))
    vm.runInContext(llegeix(fitxer), context, { filename: fitxer });

module.exports = {
    ARREL,
    llegeix,
    scripts,
    ...vm.runInContext('({ Format, Operacions, Model, Linia, Preguntes, Adreca, Documents })', context),
};
