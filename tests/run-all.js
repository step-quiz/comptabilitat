/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/run-all.js
 * ROL: Executa totes les proves i acaba amb error si en falla alguna. És el que
 *      fa GitHub a cada pujada (.github/workflows/tests.yml). Cal Node i Python 3.
 * ÚS: node tests/run-all.js
 * ============================================================================
 */
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');

const ARREL = path.resolve(__dirname, '..');
const PROVES = [
    [process.execPath, 'tests/motor.test.js'],
    [process.execPath, 'tests/documents.test.js'],
    [process.execPath, 'tests/nivells.test.js'],
    [process.execPath, 'tests/repo.test.js'],
    ['python3', 'tools/versio.py', '--comprova'],
];
const fallades = PROVES.filter(([programa, ...args]) => {
    const { status } = spawnSync(programa, args, { cwd: ARREL, stdio: 'inherit' });
    return status !== 0;
}).map(([, fitxer]) => fitxer);
console.log(fallades.length ? `\n✗ Han fallat: ${fallades.join(', ')}` : '\n✓ Tot correcte.');
process.exit(fallades.length ? 1 : 0);
