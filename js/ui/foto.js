/**
 * ============================================================================
 * PROJECTE: factures (Step Quiz, vanilla JS)
 * FITXER: js/ui/foto.js
 * ROL: La fotografia: una taula amb fulls al damunt, i una càmera que s'hi acosta.
 *        sencera(cara)   un full sencer (o tots, si hi caben) i una mica de taula
 *        aProp(trossos)  un tros d'un full, dret i prou gran per llegir-lo; si n'hi ha
 *                        més (de fulls diferents), tots de cop si es poden llegir
 *      També es pot arrossegar amb el dit o amb el ratolí.
 * ARQUITECTURA: La càmera és { x, y, gir, k }: el punt de l'escena que queda al
 *      mig, quant s'ha girat i l'escala. Es mou amb Element.animate(), que no
 *      escriu cap atribut style. Les mides de l'escena i el lloc de cada full són
 *      a css/foto.css; el `padding` de .foto és la part que altres peces tapen.
 * DEPENDÈNCIES: js/ui/dom.js, img/taula.webp
 * ============================================================================
 */
'use strict';

const Foto = (() => {
    const { el } = Dom;
    const MES_A_PROP = 1.9; // més a prop, la lletra ja no guanya res
    const LLEGIBLE = 1; // per encabir un bloc alt no s'allunya més que això: la lletra seria massa petita
    const LLEGIBLE_JUNTS = 0.75; // per veure dos trossos de costat val la pena allunyar-se una mica més
    const MARGE_FULL = 46;
    const MARGE_TROS = 12;
    const UN_PAS_ENRERE = 0.75; // el que val la pena allunyar-se per veure tots els fulls de cop
    const DURADA = 900;
    const PASSOS = 16; // fotogrames clau de cada moviment
    const LLUNY = 0.8; // finestres de distància
    const ES_ARROSSEGAR = 6; // píxels: menys que això és un toc

    const entre = (x, min, max) => (min > max ? (min + max) / 2 : Math.min(Math.max(x, min), max));

    function crea(cares) {
        const escena = el(
            'div',
            { class: 'escena' },
            el('img', { src: 'img/taula.webp', alt: '', draggable: 'false' }),
            cares
        );
        const node = el('div', { class: 'foto' }, escena);
        let enquadra = null; // () => càmera: l'última cosa que s'ha demanat mirar
        let moviment = null; // l'última animació
        let finestra = ''; // la mida amb què s'ha calculat la càmera

        // ── On és cada cosa ────────────────────────────────────────────────
        /** La part de la finestra que no tapa ningú, i el seu centre respecte del de la finestra. */
        function vista() {
            const { clientWidth: w, clientHeight: h } = node;
            const px = nom => parseFloat(getComputedStyle(node)[nom]);
            const [dalt, dreta, baix, esquerra] = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(
                px
            );
            return {
                w,
                h,
                lliure: { w: w - esquerra - dreta, h: h - dalt - baix },
                dx: (esquerra - dreta) / 2,
                dy: (dalt - baix) / 2,
            };
        }

        const girDe = cara => (parseFloat(getComputedStyle(cara).rotate) * Math.PI) / 180;

        /** Un punt de la cara, en coordenades de l'escena. Cada full va una mica girat, com a la foto. */
        function aEscena(cara, x, y, gir) {
            const [mx, my] = [cara.offsetWidth / 2, cara.offsetHeight / 2];
            const [c, s] = [Math.cos(gir), Math.sin(gir)];
            return {
                x: cara.offsetLeft + mx + (x - mx) * c - (y - my) * s,
                y: cara.offsetTop + my + (x - mx) * s + (y - my) * c,
            };
        }

        /** Una càmera que mai no ensenya res de fora de la foto. */
        function dins({ x, y, gir, k }) {
            const v = vista();
            const [c, s] = [Math.abs(Math.cos(gir)), Math.abs(Math.sin(gir))];
            const [W, H] = [escena.offsetWidth, escena.offsetHeight];
            const escala = Math.max(k, (v.w * c + v.h * s) / W, (v.w * s + v.h * c) / H);
            // El que es mira queda al mig de la part lliure, no de tota la finestra
            const [cos, sin] = [Math.cos(gir), Math.sin(gir)];
            const mx = x - (v.dx * cos - v.dy * sin) / escala;
            const my = y - (v.dx * sin + v.dy * cos) / escala;
            const mitjaW = (v.w * c + v.h * s) / 2 / escala;
            const mitjaH = (v.w * s + v.h * c) / 2 / escala;
            return { x: entre(mx, mitjaW, W - mitjaW), y: entre(my, mitjaH, H - mitjaH), gir, k: escala };
        }

        // ── La càmera ──────────────────────────────────────────────────────
        const mida = () => `${node.clientWidth} × ${node.clientHeight}`;
        const transforma = ({ x, y, gir, k }) => ({
            transform:
                `translate(${node.clientWidth / 2}px, ${node.clientHeight / 2}px) ` +
                `rotate(${-gir}rad) scale(${k}) translate(${-x}px, ${-y}px)`,
        });

        /** On és ara mateix, també a mig camí d'un moviment: transforma() a l'inrevés. */
        function ara() {
            const { a, b, e, f } = new DOMMatrixReadOnly(getComputedStyle(escena).transform);
            const [k, gir] = [Math.hypot(a, b), -Math.atan2(b, a)];
            const [px, py] = [(node.clientWidth / 2 - e) / k, (node.clientHeight / 2 - f) / k];
            const [c, s] = [Math.cos(gir), Math.sin(gir)];
            return { x: px * c - py * s, y: px * s + py * c, gir, k };
        }

        /** El camí d'una càmera a una altra. Si és llarg, s'aixeca una mica pel mig: així es veu on va. */
        function cami(inici, final) {
            const k = Math.min(inici.k, final.k);
            const finestres = (Math.hypot(final.x - inici.x, final.y - inici.y) * k) / node.clientWidth;
            const arc = finestres > LLUNY ? finestres / 2 : 0;
            return Array.from({ length: PASSOS + 1 }, (_, i) => {
                const t = i / PASSOS;
                const entremig = clau => inici[clau] + (final[clau] - inici[clau]) * t;
                const alcada = 1 + arc * Math.sin(Math.PI * t) ** 2;
                return dins({ x: entremig('x'), y: entremig('y'), gir: entremig('gir'), k: entremig('k') / alcada });
            });
        }

        function mou(final, animat) {
            const quiet = !animat || matchMedia('(prefers-reduced-motion: reduce)').matches;
            const nou = escena.animate((quiet ? [final, final] : cami(ara(), final)).map(transforma), {
                duration: quiet ? 0 : DURADA,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'forwards',
            });
            moviment?.cancel();
            moviment = nou;
            finestra = mida();
        }

        /** Mira una cosa nova. Si la foto encara no és a la pàgina, ja ho farà quan hi sigui. */
        function demana(nou) {
            const abans = enquadra ?? nou;
            enquadra = nou;
            if (!node.clientWidth) return;
            if (!moviment) mou(abans()); // tot just ha entrat a la pàgina: comença on li havien dit
            mou(enquadra(), true);
        }
        new ResizeObserver(() => {
            if (node.clientWidth && enquadra && mida() !== finestra) mou(enquadra());
        }).observe(node);

        /** Tots els fulls de cop, si val la pena; si no, el que toca. La classe ho diu al CSS. */
        function tria(tots, un, hiCaben) {
            node.classList.toggle('hi-caben-tots', hiCaben);
            return hiCaben ? tots : un;
        }

        function sencera(cara) {
            const [primera, ultima] = [cares[0], cares.at(-1)];
            demana(() => {
                const { lliure } = vista();
                const mig = aEscena(cara, cara.offsetWidth / 2, cara.offsetHeight / 2, 0);
                const k = Math.min(
                    lliure.w / (cara.offsetWidth + 2 * MARGE_FULL),
                    lliure.h / (cara.offsetHeight + 2 * MARGE_FULL)
                );
                const un = dins({ ...mig, gir: 0, k });
                const [esquerra, dreta] = [primera.offsetLeft, ultima.offsetLeft + ultima.offsetWidth];
                const kTots = Math.min(k, lliure.w / (dreta - esquerra + 2 * MARGE_FULL));
                const tots = dins({ x: (esquerra + dreta) / 2, y: mig.y, gir: 0, k: kTots });
                return tria(tots, un, tots.k === kTots && kTots > un.k * UN_PAS_ENRERE);
            });
        }

        /** Un tros sol, ben dret. Si no hi cap d'alt, queda al mig `fila`: { y, h }. */
        function dret({ cara, lloc, fila = lloc }) {
            const { lliure } = vista();
            const gir = girDe(cara);
            const k = Math.min(
                MES_A_PROP,
                lliure.w / (lloc.w + 2 * MARGE_TROS),
                Math.max(LLEGIBLE, lliure.h / (lloc.h + 2 * MARGE_TROS))
            );
            const mig = lliure.h / k / 2 - MARGE_TROS;
            const y = entre(fila.y + fila.h / 2, lloc.y + mig, lloc.y + lloc.h - mig);
            return dins({ ...aEscena(cara, lloc.x + lloc.w / 2, y, gir), gir, k });
        }

        /** Uns quants trossos de cop, sense girar res: cada full té el seu gir. */
        function junts(trossos) {
            const { lliure } = vista();
            const cantons = trossos.flatMap(({ cara, lloc: { x, y, w, h } }) =>
                [x, x + w].flatMap(cx => [y, y + h].map(cy => aEscena(cara, cx, cy, girDe(cara))))
            );
            const [xs, ys] = [cantons.map(p => p.x), cantons.map(p => p.y)];
            const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            const k = Math.min(
                MES_A_PROP,
                lliure.w / (x1 - x0 + 2 * MARGE_TROS),
                lliure.h / (y1 - y0 + 2 * MARGE_TROS)
            );
            return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, gir: 0, k };
        }

        /** `trossos`: [{ cara, lloc: { x, y, w, h }, fila? }], amb les mides en píxels de la cara. */
        function aProp(trossos) {
            demana(() => {
                const tots = junts(trossos);
                return tria(dins(tots), dret(trossos[0]), trossos.length > 1 && tots.k >= LLEGIBLE_JUNTS);
            });
        }

        // ── Arrossegar ─────────────────────────────────────────────────────
        let agafada = null;
        node.addEventListener('pointerdown', e => {
            if (e.button === 0 && !escena.inert) agafada = { x: e.clientX, y: e.clientY, camera: ara(), mogut: false };
        });
        node.addEventListener('pointermove', e => {
            if (!agafada) return;
            const [dx, dy] = [e.clientX - agafada.x, e.clientY - agafada.y];
            if (!agafada.mogut && Math.hypot(dx, dy) < ES_ARROSSEGAR) return;
            if (!agafada.mogut) node.setPointerCapture(e.pointerId);
            agafada.mogut = true;
            const { x, y, gir, k } = agafada.camera;
            const [c, s] = [Math.cos(gir) / k, Math.sin(gir) / k];
            const { dx: vx, dy: vy } = vista(); // dins() torna a comptar el que tapen les altres peces
            const [px, py] = [vx - dx, vy - dy];
            const punt = { x: x + px * c - py * s, y: y + px * s + py * c, gir, k };
            enquadra = () => dins(punt);
            mou(enquadra());
        });
        const deixa = () => setTimeout(() => (agafada = null)); // després del clic que ve tot seguit
        node.addEventListener('pointerup', deixa);
        node.addEventListener('pointercancel', deixa);
        node.addEventListener('click', e => agafada?.mogut && e.stopPropagation(), true);

        /** Només per mirar: per al lector de pantalla és una imatge. */
        function fixa(descripcio) {
            escena.inert = true;
            node.setAttribute('role', 'img');
            node.setAttribute('aria-label', descripcio);
        }

        return { node, sencera, aProp, fixa };
    }

    return { crea };
})();
