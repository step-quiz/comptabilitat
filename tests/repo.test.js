/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: tests/repo.test.js
 * ROL: Les regles de la casa, sense navegador: tot el que cita index.html existeix,
 *      cap petició a internet, res que la CSP no deixi passar, cap atzar i cada
 *      fitxer amb la seva capçalera. També fan que funcioni amb doble clic i que, a les
 *      fotos, la tinta caigui damunt del paper.
 * ÚS: node tests/repo.test.js
 * ============================================================================
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { suite, ok, finish } = require('./harness');
const { ARREL, llegeix, scripts, Documents, Model } = require('./carrega');

const llista = carpeta =>
    fs
        .readdirSync(path.join(ARREL, carpeta), { withFileTypes: true })
        .filter(f => f.name !== '__pycache__')
        .flatMap(f => (f.isDirectory() ? llista(`${carpeta}/${f.name}`) : `${carpeta}/${f.name}`));
const senseComentaris = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const cap = (nom, dolents) => ok(nom, !dolents.length, dolents.join(', '));

/** Les fotos que hi ha a tools/foto/geometria.py, i els fulls de cada una (x, y, gir, w, h), en mil·límetres. */
const geometria = llegeix('tools/foto/geometria.py');
const FULLS = [...geometria.matchAll(/^    '(\w+)': \[\n([\s\S]*?)^    \],/gm)].map(([, foto, fulls]) => [
    foto,
    [...fulls.matchAll(/dict\(x=(\d+), y=(\d+), gir=([-\d.]+), (?:\*\*A4|w=(\d+), h=(\d+))/g)].map(
        ([, x, y, gir, w = 210, h = 297]) => [x, y, gir, w, h].map(Number)
    ),
]);
const FOTOS = FULLS.map(([foto]) => foto);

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
    'tots els fitxers que demanen el CSS i el JS existeixen',
    [
        ...css.flatMap(f => [...llegeix(f).matchAll(/url\('\.\.\/([^']+)'\)/g)].map(m => m[1])),
        ...js.flatMap(f => [...senseComentaris(llegeix(f)).matchAll(/'((?:img|vendor)\/[^']+)'/g)].map(m => m[1])),
        ...FOTOS.map(foto => `img/${foto}.webp`),
    ].filter(f => !fs.existsSync(path.join(ARREL, f)))
);
ok('cap script ni estil a dins, ni cap atribut style', !/<style|<script(?![^>]*\bsrc=)|\sstyle="/.test(html));
ok('scripts clàssics: els mòduls no s’obren amb doble clic', !/type="module"/.test(html));
ok('hi ha l’adreça del web, per fer els enllaços', /<link rel="canonical" href="https:\/\/[^"]+\/">/.test(html));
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

suite('Les fotos');
{
    // La tinta (css/foto.css, en píxels) ha de caure damunt dels fulls de cada imatge (geometria.py, en mm)
    const PX = 96 / 25.4;
    const a = (x, y) => Math.abs(x - y) < 0.5;
    const estils = llegeix('css/foto.css').split('@media print')[0];
    const cares = [...estils.matchAll(/^([^{}\n]*\.cara) \{([^}]*)\}/gm)].map(([, selector, regles]) => ({
        foto: /foto-(\w+)/.exec(selector)?.[1] ?? 'taula',
        ...Object.fromEntries(
            [...regles.matchAll(/(\w+): ([-\d.]+)(?:px|deg);/g)].map(([, que, n]) => [que, Number(n)])
        ),
    }));
    for (const [foto, fulls] of FULLS)
        fulls.forEach(([x, y, gir, w, h], i) => {
            // El que un full no diu és com al primer de tots
            const cara = { ...cares[0], ...cares.filter(c => c.foto === foto)[i] };
            ok(
                `${foto}, full ${i + 1}: la tinta és al lloc del paper`,
                a(cara.left, (x - w / 2) * PX) &&
                    a(cara.top, (y - h / 2) * PX) &&
                    a(cara.width, w * PX) &&
                    a(cara.height, h * PX) &&
                    cara.rotate === gir
            );
        });
    cap(
        'cada document fa servir una foto que existeix',
        Object.entries(Documents)
            .filter(([, { nodes, paper }]) => !FOTOS.includes(paper(Model.crea(nodes)).foto ?? 'taula'))
            .map(([id]) => id)
    );
}

suite('Les capçaleres');
ok("_headers: la CSP diu connect-src 'none'", /connect-src 'none'/.test(llegeix('_headers')));
ok(
    '_headers: només step-quiz.net (el tour) pot mostrar el web dins d’un marc',
    /frame-ancestors 'self' https:\/\/step-quiz\.net$/m.test(llegeix('_headers'))
);

finish('REPOSITORI');
