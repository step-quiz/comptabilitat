/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/ronda.js
 * ROL: Les activitats que són una pregunta darrere l'altra: «Investiga», «Practica» i
 *      «I si…?». A cada pantalla hi ha una sola cosa a fer: contestar o, quan ja s'ha
 *      contestat, passar a la següent.
 *   Cada pregunta (js/motor/preguntes.js en diu els tipus) té, a més:
 *     text      la pregunta; amb `falta`, no cal
 *     mira      on va el paper. Amb `toca` i tot un full ('full2'), primer s'hi ha de
 *               trobar la zona, i després la línia
 *     ajuda     què s'ha de fer, si no n'hi ha prou amb el que es diu sempre
 *     pista     el que es diu després del primer error
 *     perque    l'explicació, quan ja s'ha contestat
 *     groc, blau  el que s'hi ressalta: el nombre de què es parla i d'on surt
 *     apunts    el que ja s'ha trobat als dos papers (js/ui/comptes.js)
 *     mou       un mando: { nom, unitat, min, max, pas, inici(m), canvia(x, m) → dades },
 *               amb `fet(m, inicial)`, `fins` (on ha d'arribar) i `resultats` [{ id, nom }]
 *   `pista` i `perque` també poden ser una funció del model. Als textos, {id} és el valor
 *   d'un nombre; {resposta}, el que s'havia d'escriure, i {abans}, el primer resultat
 *   abans de moure res.
 * DEPENDÈNCIES: js/motor/preguntes.js, js/ui/dom.js, js/ui/comptes.js,
 *      js/ui/respostes.js, js/ui/marc.js
 * ============================================================================
 */
'use strict';

const ModeRonda = (() => {
    const { el, boto, ambValors } = Dom;

    /**
     * `dades`: { obre?, preguntes, final }; `sessio`: el que s'ha de recordar si se'n surt i s'hi
     * torna; `seguent`: { nom, adreca } de l'activitat que ve després.
     */
    function crea({ model, paper, marc, dades, sessio, seguent }) {
        const { obre, preguntes, final } = dades;
        if (sessio.ronda?.acabada) Object.assign(sessio, { ronda: null, comencada: false });
        const ronda = (sessio.ronda ??= Preguntes.crea(preguntes, model));

        /** Un text amb els valors posats: els del model `m` i els que no hi són, `altres`. */
        const diu = (text, m = model, altres = {}) =>
            ambValors(typeof text === 'function' ? text(m) : text, id => altres[id] ?? m.text(id));
        const etiqueta = (color, text) => el('span', { class: `tros ${color}` }, text);

        // ── La primera pantalla i l'última ─────────────────────────────────
        function obertura() {
            const quants = { nombres: Math.floor(paper.quants() / 10) * 10, passos: preguntes.length };
            marc.posa([
                el('h2', { class: 'gran' }, obre.titol),
                el('p', {}, diu(obre.text, model, quants)),
                boto(obre.accio, comenca, 'principal'),
            ]);
            paper.mira('tot');
            paper.node.addEventListener('click', comenca); // tocar la foto també és començar
        }
        function comenca() {
            paper.node.removeEventListener('click', comenca);
            sessio.comencada = true;
            pregunta();
        }

        function acaba() {
            sessio.feta = true;
            const encerts = ronda.resultats.filter(resultat => resultat === 'primera').length;
            const comptes = { encerts: String(encerts), total: String(preguntes.length) };
            const { titol, text, apunts } = final;
            marc.progres();
            marc.posa([
                el('h2', { class: 'gran' }, diu(titol, model, comptes)),
                apunts && Comptes.apunts(model, apunts),
                el('p', {}, diu(typeof text === 'object' ? text[sessio.vot] : text)),
                el('a', { class: 'boto principal', href: seguent.adreca }, seguent.nom),
            ]);
            // El paper sencer; si s'ha investigat, només es veu bé el que ha fet falta
            paper.pinta(model);
            paper.marca();
            paper.mira('tot', obre && preguntes.flatMap(({ mira }) => mira));
        }

        // ── Una pregunta: primer es contesta i després s'explica ───────────
        function pregunta() {
            const p = ronda.pregunta;
            const tipus = Preguntes.tipus(p);
            const titol = el('h2', { tabindex: -1 }, diu(p.text ?? 'Quin nombre falta?'));
            const ajuda = el('p', { class: 'petit' });
            const missatge = el('div', { 'class': 'missatge', 'aria-live': 'polite' });

            const resposta = Respostes[tipus]({
                p,
                model,
                paper,
                respon(valor, errada) {
                    if (p.vota) sessio.vot = valor;
                    const resultat = ronda.respon(valor);
                    if (resultat === 'pista') errada();
                    else explica(resultat);
                },
                encaraNo(...que) {
                    missatge.replaceChildren(
                        el('p', {}, etiqueta('rosa', 'Encara no'), ' ', ...que, ' ', ...diu(p.pista))
                    );
                    missatge.scrollIntoView({ block: 'nearest' }); // en una pantalla molt petita, queda a sota
                },
                demana(text) {
                    ajuda.textContent = text;
                    missatge.replaceChildren();
                },
            });
            function noHoSe() {
                ronda.rendeix();
                explica('solucio');
            }

            ajuda.textContent = p.ajuda ?? resposta.demana ?? '';
            marc.progres(ronda.index + 1, preguntes.length);
            marc.posa(
                [titol, ajuda.textContent && ajuda, resposta.controls, missatge],
                [!p.vota && boto('No ho sé', noHoSe, 'discret')]
            );
            enfoca(titol, ajuda, resposta.camp);
            if (tipus !== 'mou') {
                paper.amaga(p.falta ?? null);
                paper.marca(p.falta && { groc: [p.falta] });
            }
            paper.mira(p.mira);

            /** `resultat`: 'be' o 'solucio'. */
            function explica(resultat) {
                const encertada = resultat === 'be';
                const color = encertada ? 'verd' : 'groc';
                const { model: ara = model, queda, textos } = resposta.acaba?.() ?? {};
                const continua = boto('Següent', segueix, 'principal');
                missatge.replaceChildren(
                    el(
                        'p',
                        {},
                        !p.vota && [etiqueta(color, encertada ? (p.mou ? 'Fet!' : 'Sí!') : 'La resposta'), ' '],
                        p.tria && [el('b', {}, Preguntes.opcions(p, model)[0]), '. '],
                        p.perque && diu(p.perque, ara, textos)
                    ),
                    ...[
                        p.falta && Comptes.deNombre(model, p.falta),
                        p.apunts && Comptes.apunts(model, p.apunts),
                    ].filter(Boolean)
                );
                marc.posa([titol, queda, missatge], [continua]);
                continua.focus({ preventScroll: true });
                if (tipus !== 'mou') ensenya(p, color);
                else paper.mira(p.mira); // la pissarra ha crescut: que no tapi els últims nombres
            }
        }

        /** Al paper, la resposta i d'on surt. */
        function ensenya(p, color) {
            const bones = p.toca ?? (p.falta ? [p.falta] : []);
            paper.escolta(null);
            paper.amaga(null);
            paper.marca({
                [color]: bones,
                groc: [...(color === 'groc' ? bones : []), ...(p.groc ?? [])],
                blau: p.falta ? model.origen(p.falta) : (p.blau ?? []),
            });
            paper.mira(p.toca && paper.esFull(p.mira) ? paper.onEs(bones).id : p.mira);
        }

        /** El focus va a la pregunta, perquè es llegeixi; si s'ha d'escriure i no surt cap teclat, al camp. */
        function enfoca(titol, ajuda, camp) {
            camp?.setAttribute('aria-label', `${titol.textContent} ${ajuda.textContent}`);
            const on = camp && matchMedia('(pointer: fine)').matches ? camp : titol;
            on.focus({ preventScroll: true });
        }

        function segueix() {
            ronda.seguent();
            if (ronda.acabada) acaba();
            else pregunta();
        }

        return {
            entra() {
                if (obre && !sessio.comencada) obertura();
                else if (ronda.resolta) segueix();
                else pregunta();
            },
        };
    }

    return { crea };
})();
