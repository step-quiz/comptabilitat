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
 *     mou       un mando: { nom, unitat, min, max, pas, inici(m), canvia(x, m) → dades, punt },
 *               amb `fet(m, inicial)`, `fins` (on ha d'arribar) i `resultats` [{ id, nom }].
 *               `punt`: no canvia res, només tria un punt d'una corba, i no hi ha cap «abans»
 *   Les que no són de l'ESO (`nivell`: 2 o 3) no il·luminen on és la resposta: `mira` diu
 *   quins fulls es poden mirar, i qui respon s'hi acosta i se n'allunya. També poden tenir:
 *     mostra    la zona o zones que s'ensenyen quan ja s'ha contestat: on eren les dades
 *     dada      el que es dona amb la pregunta: una fórmula (js/ui/formula.js) o una taula
 *               (js/ui/comptes.js)
 *     formula   la que surt amb l'explicació, o unes quantes
 *     font      la norma d'on surt
 *   `text`, `ajuda`, `pista`, `perque`, `dada` i `formula` també poden ser una funció del model. Als textos,
 *   {id} és el valor d'un nombre; {resposta}, el que s'havia d'escriure, i {abans}, el primer
 *   resultat abans de moure res.
 * DEPENDÈNCIES: js/motor/preguntes.js, js/ui/dom.js, js/ui/comptes.js, js/ui/formula.js,
 *      js/ui/respostes.js, js/ui/explora.js, js/ui/marc.js
 * ============================================================================
 */
'use strict';

const ModeRonda = (() => {
    const { el, boto, enganxa, ambValors } = Dom;

    /**
     * `dades`: { preguntes, final }, amb les preguntes del nivell; `sessio`: el que s'ha de recordar
     * si se'n surt i s'hi torna (`des`: per quina es comença, si no és la primera); `seguent`:
     * { nom, adreca } de l'activitat que ve després; `revisa`: per revisar els textos, cada pregunta
     * surt ja contestada, amb la pista i l'explicació.
     */
    function crea({ model, paper, marc, dades, sessio, seguent, revisa }) {
        const { obre, preguntes, final } = dades; // `obre`: només en té «Investiga»
        if (sessio.ronda?.acabada) sessio.ronda = null;
        const ronda = (sessio.ronda ??= Preguntes.crea(preguntes, model, sessio.des));

        /** Un text amb els valors posats: els del model `m` i els que no hi són, `altres`. */
        const diu = (text, m = model, altres = {}) => ambValors(delModel(text, m), id => altres[id] ?? m.text(id));
        const delModel = (x, m = model) => (typeof x === 'function' ? x(m) : x);
        const donada = dada => (dada.files ? Comptes.apunts(model, dada) : Formula.crea(dada));
        // `data-sense-frases`: el que no s'ha de revisar (vendor/frases-web.js)
        const etiqueta = (color, text) => el('span', { 'class': `tros ${color}`, 'data-sense-frases': '' }, text);
        let allunya = null; // si el paper es mira per lliure, com s'hi torna de lluny

        // ── L'última pantalla ──────────────────────────────────────────────
        function acaba() {
            sessio.feta = true;
            const fetes = ronda.resultats.filter(Boolean); // si s'ha començat a mitges, n'hi ha que no
            const encerts = fetes.filter(resultat => resultat === 'primera').length;
            const comptes = { encerts: String(encerts), total: String(fetes.length) };
            const { titol, text, apunts } = final;
            // Si al començament s'ha votat, hi ha un final per a cada opció
            const finals = typeof text === 'object' ? (revisa ? Object.values(text) : [text[sessio.vot]]) : [text];
            marc.progres();
            marc.posa([
                el('h2', { class: 'gran' }, diu(titol, model, comptes)),
                apunts && Comptes.apunts(model, apunts),
                finals.filter(Boolean).map(frase => el('p', {}, diu(frase))),
                el('a', { class: 'boto principal', href: seguent.adreca }, seguent.nom),
            ]);
            // El paper sencer; si s'ha investigat, només es veu bé el que ha fet falta
            paper.pinta(model);
            paper.marca();
            paper.mira('tot', obre && preguntes.flatMap(({ mira, mostra = mira }) => mostra));
        }

        // ── Una pregunta: primer es contesta i després s'explica ───────────
        function pregunta() {
            const p = ronda.pregunta;
            const tipus = Preguntes.tipus(p);
            const nivell = Preguntes.nivellDe(p);
            // Fora de l'ESO no s'il·lumina on és la resposta: el paper es mira per lliure
            const lliure = nivell > 1 && tipus !== 'mou';
            const titol = el('h2', { tabindex: -1 }, diu(p.text ?? 'Quin nombre falta?'));
            const ajuda = el('p', { class: 'petit' });
            const missatge = el('div', { 'class': 'missatge', 'aria-live': 'polite' });
            const discret = !p.vota && boto('No ho sé', noHoSe, 'discret');

            const resposta = Respostes[tipus]({
                p,
                model,
                paper,
                lliure,
                respon(valor, errada) {
                    if (p.vota) sessio.vot = valor;
                    const resultat = ronda.respon(valor);
                    if (resultat === 'pista') errada();
                    else explica(resultat);
                },
                encaraNo(...que) {
                    titol.classList.add('llegida');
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

            ajuda.textContent = enganxa(
                delModel(p.ajuda) ?? resposta.demana ?? (lliure ? 'Toca el paper per acostar-t’hi.' : '')
            );
            marc.progres(ronda.index + 1, preguntes.length, nivell > 1 && Preguntes.NIVELLS[nivell - 1]);
            marc.posa(
                [titol, ajuda.textContent && ajuda, p.dada && donada(delModel(p.dada)), resposta.controls, missatge],
                [discret]
            );
            enfoca(titol, ajuda, resposta.camp);
            const buit = p.falta && { groc: [p.falta] };
            if (tipus !== 'mou') {
                paper.amaga(p.falta ?? null);
                paper.marca(buit);
            }
            allunya = null;
            if (lliure) {
                allunya = Explora.crea(paper, p.mira, tipus === 'toca', (moure, toc) => {
                    marc.botons([discret, moure && boto(...moure)]);
                    if (toc?.linia) resposta.toca(toc);
                    else paper.marca(buit);
                });
                allunya();
            } else paper.mira(p.mira);
            if (revisa) {
                if (p.vota) ronda.respon(Preguntes.opcions(p, model)[0]);
                else ronda.rendeix();
                explica('solucio');
            }

            /** El que se sol veure abans de contestar o després d'un error; la bona és la primera opció. */
            function revisio(queda) {
                const opcions = (p.tria || p.vota) && Preguntes.opcions(p, model);
                return [
                    p.ajuda && ajuda,
                    p.dada && donada(delModel(p.dada)),
                    opcions &&
                        el(
                            'ul',
                            { class: 'opcions' },
                            opcions.map(text => el('li', {}, text))
                        ),
                    queda,
                    p.pista && el('p', {}, etiqueta('rosa', 'Pista'), ' ', diu(p.pista)),
                ].flat();
            }

            /** `resultat`: 'be' o 'solucio'. */
            function explica(resultat) {
                const encertada = resultat === 'be';
                const color = encertada ? 'verd' : 'groc';
                const { model: ara = model, queda, textos } = resposta.acaba?.() ?? {};
                const continua = boto('Següent', segueix, 'principal');
                titol.classList.add('llegida');
                allunya = null;
                missatge.replaceChildren(
                    el(
                        'p',
                        {},
                        !p.vota && [etiqueta(color, encertada ? (p.mou ? 'Fet!' : 'Sí!') : 'La resposta'), ' '],
                        p.tria && [el('b', { 'data-sense-frases': '' }, Preguntes.opcions(p, model)[0]), '. '],
                        p.perque && diu(p.perque, ara, textos)
                    ),
                    ...[
                        p.falta && !p.formula && Comptes.deNombre(model, p.falta),
                        p.apunts && Comptes.apunts(model, p.apunts),
                        p.formula && Formula.crea(delModel(p.formula, ara)),
                        p.font && el('p', { class: 'petit' }, p.font),
                    ].filter(Boolean)
                );
                marc.posa([titol, ...(revisa ? revisio(queda) : [queda]), missatge].flat(), [continua]);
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
                blau: p.blau ?? (p.falta ? model.origen(p.falta) : []),
            });
            paper.mira(p.mostra ?? (p.toca && paper.esFull(p.mira) ? paper.onEs(bones).id : p.mira));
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
                if (ronda.resolta) segueix();
                else pregunta();
            },
            allunya: () => allunya?.(),
        };
    }

    return { crea };
})();
