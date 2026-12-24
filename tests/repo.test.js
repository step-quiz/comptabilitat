/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/repo.test.js
 * ROL: Les regles de la casa, sense navegador: tot el que cita index.html existeix,
 *      cap petició a internet, res que la CSP no deixi passar, cap atzar i cada
 *      fitxer amb la seva capçalera. També fan que funcioni amb doble clic.
 * ÚS: node tests/repo.test.js
 * ============================================================================
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { suite, ok, finish } = require('./harness');
const { ARREL, llegeix, scripts, Documents } = require('./carrega');

const llista = carpeta =>
    fs
        .readdirSync(path.join(ARREL, carpeta), { withFileTypes: true })
        .filter(f => f.name !== '__pycache__')
        .flatMap(f => (f.isDirectory() ? llista(`${carpeta}/${f.name}`) : `${carpeta}/${f.name}`));
const senseComentaris = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const cap = (nom, dolents) => ok(nom, !dolents.length, dolents.join(', '));

const html = llegeix('index.html');
const js = llista('js');
const css = llista('css');

suite('index.html');
const citats = [...html.matchAll(/\b(?:src|href)="([^"#:]+)"/g)].map(m => m[1].split('?')[0]);
cap(
    'tots els fitxers citats existeixen',
    citats.filter(f => !fs.existsSync(path.join(ARREL, f)))
);
cap(
    'hi són tots els JS i CSS',
    [...js, ...css].filter(f => !citats.includes(f))
);
cap(
    'totes les imatges que demanen el CSS i el JS existeixen',
    [
        ...css.flatMap(f => [...llegeix(f).matchAll(/url\('\.\.\/([^']+)'\)/g)].map(m => m[1])),
        ...js.flatMap(f => [...senseComentaris(llegeix(f)).matchAll(/'(img\/[^']+)'/g)].map(m => m[1])),
        ...Object.keys(Documents).map(id => `img/${id}.webp`), // les del menú
    ].filter(f => !fs.existsSync(path.join(ARREL, f)))
);
ok('cap script ni estil a dins, ni cap atribut style', !/<style|<script(?![^>]*\bsrc=)|\sstyle="/.test(html));
ok('scripts clàssics: els mòduls no s’obren amb doble clic', !/type="module"/.test(html));
ok(
    'el motor, abans dels documents, i els documents, abans de la pantalla',
    scripts.join() === [...scripts].sort((a, b) => ordre(a) - ordre(b)).join()
);
function ordre(f) {
    return ['js/motor/', 'js/documents/', 'js/ui/'].findIndex(carpeta => f.startsWith(carpeta));
}

suite('El codi');
const PROHIBIT = {
    'cap petició a internet': /\bfetch\s*\(|XMLHttpRequest|new\s+Worker|^\s*import\s|['"`]https?:\/\//m,
    'cap atribut style ni innerHTML': /['"`]style['"`]|\.style\b|innerHTML|insertAdjacentHTML/,
    'cap eval': /\beval\s*\(|new\s+Function\s*\(/,
    'cap Math.random': /Math\.random/,
};
for (const [nom, patro] of Object.entries(PROHIBIT))
    cap(
        nom,
        js.filter(f => patro.test(senseComentaris(llegeix(f))))
    );
cap(
    'cada fitxer porta la capçalera amb el seu camí',
    [...js, ...css, ...llista('tests'), ...llista('tools')].filter(f => !llegeix(f).includes(`FITXER: ${f}`))
);
cap(
    'els colors només són a css/tokens.css',
    css.filter(f => f !== 'css/tokens.css' && /#[0-9a-f]{3,8}\b|rgb\(/i.test(senseComentaris(llegeix(f))))
);

suite('La foto');
{
    // La tinta (css/foto.css, en píxels) ha de caure damunt dels fulls de la imatge (geometria.py, en mm)
    const PX = 96 / 25.4;
    const fulls = [...llegeix('tools/foto/geometria.py').matchAll(/dict\(x=(\d+), y=(\d+), gir=([-\d.]+)/g)];
    const cares = [
        ...llegeix('css/foto.css').matchAll(/left: ([\d.]+)px;\s+top: ([\d.]+)px;[^}]*?rotate: ([-\d.]+)deg/g),
    ];
    fulls.forEach(([, x, y, gir], i) => {
        const [esquerra, dalt] = [x * PX - (210 * PX) / 2, y * PX - (297 * PX) / 2];
        const [, l, t, r] = cares[i].map(Number);
        ok(
            `full ${i + 1}: la tinta és al lloc del paper`,
            Math.abs(l - esquerra) < 0.5 && Math.abs(t - dalt) < 0.5 && r === Number(gir)
        );
    });
}

suite('Les capçaleres');
ok("_headers: la CSP diu connect-src 'none'", /connect-src 'none'/.test(llegeix('_headers')));

finish('REPOSITORI');
