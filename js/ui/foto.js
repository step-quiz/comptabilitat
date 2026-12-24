/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/foto.js
 * ROL: La fotografia: una taula amb fulls al damunt, i una càmera que s'hi acosta.
 *        sencers(fulls)   un full sencer, o uns quants, i una mica de taula
 *        aProp(tros)      un tros d'un full, dret i prou gran per llegir-lo
 *      La càmera només va on li diuen: no es pot arrossegar, i així ningú no s'hi perd.
 *      Amb la roda del ratolí, o amb dos dits, s'avisa (`quanGest`) que algú es vol
 *      allunyar ('lluny') o acostar ('prop'); què ha de passar ho decideix paper.js.
 * ARQUITECTURA: La càmera és { x, y, gir, k }: el punt de l'escena que queda al
 *      mig, quant s'ha girat i l'escala. Es mou amb Element.animate(), que no
 *      escriu cap atribut style. Les mides de l'escena i el lloc de cada full són
 *      a css/foto.css. Hi ha dues fotos: 'taula', amb dos fulls que han arribat en un
 *      sobre, i 'compra', amb un tiquet i un fullet d'ofertes.
 * DEPENDÈNCIES: js/ui/dom.js, img/taula.webp, img/compra.webp
 * ============================================================================
 */
'use strict';

const Foto = (() => {
    const { el } = Dom;
    const MES_A_PROP = 1.9; // més a prop, la lletra ja no guanya res
    const LLEGIBLE = 0.9; // si un tros no hi cap a aquesta escala, no s'allunya més: es miren les línies marcades
    const MARGE_FULL = 46;
    const MARGE_TROS = 12;
    const UN_PAS_ENRERE = 0.75; // el que val la pena allunyar-se per veure tots els fulls de cop
    const DURADA = 900;
    const PASSOS = 16; // fotogrames clau de cada moviment
    const LLUNY = 0.8; // finestres de distància
    const PESSIC = 1.25; // quant s'han d'ajuntar o de separar els dos dits

    const entre = (x, min, max) => (min > max ? (min + max) / 2 : Math.min(Math.max(x, min), max));

    function crea(cares, quanGest, quina = 'taula') {
        const escena = el(
            'div',
            { class: `escena foto-${quina}` },
            el('img', { src: `img/${quina}.webp`, alt: '', draggable: 'false' }),
            cares
        );
        const node = el('div', { class: 'foto', tabindex: -1 }, escena);
        let enquadra = null; // () => càmera: l'última cosa que s'ha demanat mirar
        let moviment = null; // l'última animació
        let finestra = ''; // la mida amb què s'ha calculat la càmera

        // ── On és cada cosa ────────────────────────────────────────────────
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
            const { clientWidth: w, clientHeight: h } = node;
            const [c, s] = [Math.abs(Math.cos(gir)), Math.abs(Math.sin(gir))];
            const [W, H] = [escena.offsetWidth, escena.offsetHeight];
            const escala = Math.max(k, (w * c + h * s) / W, (w * s + h * c) / H);
            const mitjaW = (w * c + h * s) / 2 / escala;
            const mitjaH = (w * s + h * c) / 2 / escala;
            return { x: entre(x, mitjaW, W - mitjaW), y: entre(y, mitjaH, H - mitjaH), gir, k: escala };
        }

        /** L'escala per veure uns fulls sencers. */
        function escalaDe(fulls) {
            const [x0, x1] = [fulls[0].offsetLeft, fulls.at(-1).offsetLeft + fulls.at(-1).offsetWidth];
            return Math.min(
                node.clientWidth / (x1 - x0 + 2 * MARGE_FULL),
                node.clientHeight / (fulls[0].offsetHeight + 2 * MARGE_FULL)
            );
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

        /** Mira una cosa nova. La primera vegada hi és d'entrada; després, hi va. */
        function demana(nou) {
            enquadra = nou;
            if (node.clientWidth) mou(enquadra(), Boolean(moviment));
        }
        new ResizeObserver(() => {
            if (node.clientWidth && enquadra && mida() !== finestra) mou(enquadra());
        }).observe(node);

        /** `fulls`: els que s'han de veure sencers, d'esquerra a dreta. */
        function sencers(fulls) {
            demana(() => {
                const [primer, ultim] = [fulls[0], fulls.at(-1)];
                const x = (primer.offsetLeft + ultim.offsetLeft + ultim.offsetWidth) / 2;
                const y = (primer.offsetTop + ultim.offsetTop + primer.offsetHeight) / 2;
                return dins({ x, y, gir: 0, k: escalaDe(fulls) });
            });
        }

        /** Un tros d'un full, ben dret. `lloc` i `fila` són { x, y, w, h }, en píxels de la cara. */
        function aProp({ cara, lloc, fila = lloc }) {
            demana(() => {
                const { clientWidth: w, clientHeight: h } = node;
                const gir = girDe(cara);
                const k = Math.min(
                    MES_A_PROP,
                    w / (lloc.w + 2 * MARGE_TROS),
                    Math.max(LLEGIBLE, h / (lloc.h + 2 * MARGE_TROS))
                );
                // Si no hi cap d'alt, queda al mig `fila`: les línies marcades
                const mig = h / k / 2 - MARGE_TROS;
                const y = entre(fila.y + fila.h / 2, lloc.y + mig, lloc.y + lloc.h - mig);
                return dins({ ...aEscena(cara, lloc.x + lloc.w / 2, y, gir), gir, k });
            });
        }

        // ── Els gestos per allunyar-se i per acostar-se ────────────────────
        node.addEventListener(
            'wheel',
            e => {
                e.preventDefault();
                if (Math.abs(e.deltaY) > 3) quanGest(e.deltaY > 0 ? 'lluny' : 'prop', e.target);
            },
            { passive: false }
        );
        const entreDits = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        let separacio = 0; // la dels dos dits, quan han tocat la foto
        node.addEventListener('touchstart', ({ touches }) => (separacio = touches[1] ? entreDits(touches) : 0));
        node.addEventListener('touchmove', ({ touches, target }) => {
            if (!separacio || !touches[1]) return;
            const rao = entreDits(touches) / separacio;
            if (rao < PESSIC && rao > 1 / PESSIC) return;
            separacio = 0;
            quanGest(rao < 1 ? 'lluny' : 'prop', target);
        });

        return {
            node,
            escena,
            sencers,
            aProp,
            /** Si tots els fulls es poden mirar de cop sense allunyar-se gaire. */
            hiCabenTots: () => escalaDe(cares) > UN_PAS_ENRERE * escalaDe(cares.slice(0, 1)),
        };
    }

    return { crea };
})();
