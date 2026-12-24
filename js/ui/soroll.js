/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/soroll.js
 * ROL: Els dibuixos que omplen un paper de debò i que aquí no diuen res: el codi de
 *      barres i el QR (inventats: no porten enlloc), la tira de colors de «on van els
 *      diners», les etiquetes de la A a la G, les ones de la companyia de l'aigua i
 *      els dibuixos dels anuncis. Són blocs de js/ui/paper.js.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Soroll = (() => {
    const { el, svg, icona } = Dom;
    const LLETRES = [...'ABCDEFG'];
    const COSTAT_QR = 25;

    /** L'amplada de cada barra i de cada buit surt de les xifres. */
    function codi({ xifres }) {
        let x = 0;
        const barres = [...xifres].flatMap(xifra =>
            [1 + (xifra % 3), 1 + (xifra % 2)].map(amplada => {
                x += amplada + 1 + ((xifra * 7) % 3);
                return svg('rect', { x: x - amplada, width: amplada, height: 10 });
            })
        );
        return svg('svg', { class: 'codi', viewBox: `0 0 ${x} 10`, preserveAspectRatio: 'none' }, barres);
    }

    /** Tres quadres a les cantonades i, a la resta, quadrets sense ordre aparent però sempre iguals. */
    function qr() {
        const desDeLaVora = i => Math.min(i, COSTAT_QR - 1 - i);
        const fosc = (i, j) => {
            const [a, b] = [desDeLaVora(i), desDeLaVora(j)];
            if (a < 8 && b < 8 && !(i > 8 && j > 8)) {
                const anell = Math.max(Math.abs(a - 3), Math.abs(b - 3));
                return anell < 4 && anell !== 2;
            }
            const barreja = Math.imul(i + 3, 73856093) ^ Math.imul(j + 5, 19349663);
            return Math.imul(barreja ^ (barreja >>> 13), 1274126177) & 65536;
        };
        const quadrets = Array.from({ length: COSTAT_QR ** 2 }, (_, n) => [n % COSTAT_QR, Math.floor(n / COSTAT_QR)]);
        return svg(
            'svg',
            { class: 'qr', viewBox: `0 0 ${COSTAT_QR} ${COSTAT_QR}` },
            quadrets.filter(([i, j]) => fosc(i, j)).map(([x, y]) => svg('rect', { x, y, width: 1.03, height: 1.03 }))
        );
    }

    /** `parts`: tants per cent que sumen 100. */
    function tires({ parts }) {
        const abans = i => parts.slice(0, i).reduce((a, b) => a + b, 0);
        const tira = (part, i) =>
            svg('rect', { class: `tira-${i + 1}`, x: `${abans(i)}%`, width: `${part}%`, height: '100%' });
        return el('div', { class: 'tires' }, svg('svg', { width: '100%', height: 14 }, parts.map(tira)));
    }

    /** `escales`: [{ nom, lletra }]; la lletra és la nota que s'hi marca. */
    function escales({ escales: llista }) {
        const escala = ({ nom, lletra }) =>
            el(
                'div',
                { class: 'escala' },
                el('p', {}, nom),
                LLETRES.map(l => el('span', { class: `lletra-${l} ${l === lletra ? 'marcada' : ''}` }, l))
            );
        return el('div', { class: 'escales' }, llista.map(escala));
    }

    /** Tres ones, una a sota de l'altra. */
    function ones() {
        const mitjaOna = 'q5 -5 10 0 t10 0';
        const ona = y => svg('path', { d: `M-10 ${y}` + ` ${mitjaOna}`.repeat(12) });
        return svg('svg', { class: 'ones', viewBox: '0 0 200 24', preserveAspectRatio: 'none' }, [6, 12, 18].map(ona));
    }

    /** `nom`: un dels símbols d'index.html. */
    const dibuix = ({ nom }) => el('div', { class: 'dibuix' }, icona(nom));

    return { codi, qr, tires, escales, ones, dibuix };
})();
