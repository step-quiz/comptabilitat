/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/app.js
 * ROL: Quina pantalla toca a cada adreça (js/motor/adreca.js): el menú; la portada d'un
 *      paper; una de les seves activitats, o l'enllaç per a la classe. Si se'n surt a
 *      mitges i s'hi torna, l'activitat continua on era.
 * DEPENDÈNCIES: tots els altres fitxers de js/ (l'ordre és a index.html).
 * ============================================================================
 */
'use strict';

(() => {
    const pagina = document.getElementById('pagina');
    const sessions = {}; // activitat i nivell → el que ha de recordar
    let oberta = null; // la pantalla que hi ha
    let darrer = null; // l'últim paper que s'ha mirat
    let nivellTriat = 1; // el de la portada; si l'adreça en porta un, mana el de l'adreça

    // Per ordre: en acabar-ne una, es passa a la següent. Es llegeix i es practica amb el paper de
    // debò; per canviar-ne els nombres cal la còpia neta
    const ACTIVITATS = {
        investiga: { nom: 'Investiga', Mode: ModeRonda, Suport: Paper },
        practica: { nom: 'Practica', Mode: ModeRonda, Suport: Paper },
        prova: { Mode: ModeRonda, Suport: Full },
        explica: { nom: 'Què és cada cosa?', Mode: ModeExplica, Suport: Paper },
    };
    const CLAUS = Object.keys(ACTIVITATS);
    const ENLLAC = { pantalla: 'enllac', nom: 'Enllaç per a la classe' };
    const MENU = { nom: 'Menú', adreca: '#' };

    // Per revisar els textos: les caselles les posa un altre fitxer, que l'alumnat no baixa mai
    const revisa = Adreca.revisa(location.search);
    if (revisa) {
        document.documentElement.classList.add('revisa');
        document.head.append(Dom.el('script', { 'src': 'vendor/frases-web.js', 'data-auto': '.cos' }));
    }

    function estatDe({ ronda, feta } = {}) {
        if (ronda && !ronda.acabada && (ronda.index || ronda.resolta))
            return { comencada: true, estat: `${ronda.index + 1} de ${ronda.llista.length}` };
        return { estat: feta && '✓' };
    }

    function menu() {
        document.title = 'Comptes clars · Step Quiz';
        const papers = Object.entries(Documents).map(([id, { nom, grup }]) => ({
            id,
            nom,
            grup,
            adreca: Adreca.escriu({ id }),
        }));
        const pantalla = Menu.crea(papers, darrer, id => {
            const paper = Paper.crea(Documents[id], Model.crea(Documents[id].nodes));
            paper.mira('tot');
            return paper.node;
        });
        pagina.replaceChildren(pantalla.node);
        return pantalla;
    }

    /** Qualsevol pantalla d'un paper. `fixat`: el nivell que porta l'adreça, si en porta. */
    function obrePaper({ id, pantalla, nivell: fixat, pregunta }) {
        const doc = Documents[id];
        const nivells = Preguntes.nivellsDe(doc);
        const nivell = nivells.findLast(n => n <= (fixat ?? nivellTriat)); // el que té, sense passar-se
        const adreca = clau => Adreca.escriu({ id, pantalla: clau, nivell: fixat });
        const nomDe = clau => ACTIVITATS[clau].nom ?? doc[clau].nom;
        const preguntesDe = (clau, n) => doc[clau] && Preguntes.delNivell(doc[clau].preguntes, n);
        const sessioDe = (clau, n) => (sessions[`${id}-${clau}-${n}`] ??= {});

        const { nom = ENLLAC.nom, Mode, Suport = Paper } = ACTIVITATS[pantalla] ?? {};
        const portada = !pantalla;
        const titol = portada ? doc.nom : `${doc.nom}: ${Mode ? nomDe(pantalla) : nom}`;
        const model = Model.crea(doc.nodes);
        const paper = Suport.crea(doc, model, nivell);
        const marc = Marc.crea(titol, paper.node, portada ? MENU : { nom: doc.nom, adreca: adreca() });
        document.title = `${titol} · Comptes clars`;
        pagina.replaceChildren(marc.node);
        darrer = id;

        if (Mode) {
            const seguent = CLAUS[CLAUS.indexOf(pantalla) + 1];
            const sessio = sessioDe(pantalla, nivell);
            // Si l'adreça diu per quina pregunta es comença, s'hi va, encara que ja se n'haguessin fet d'altres
            if (pregunta && pregunta !== sessio.des) Object.assign(sessio, { ronda: null, des: pregunta });
            return Mode.crea({
                model,
                paper,
                marc,
                dades: { ...doc[pantalla], preguntes: preguntesDe(pantalla, nivell) },
                sessio,
                revisa,
                seguent:
                    seguent in doc
                        ? { nom: nomDe(seguent), adreca: adreca(seguent) }
                        : { ...MENU, nom: 'Torna al menú' },
            });
        }
        if (!portada)
            return ModeEnllac.crea({
                id,
                paper,
                marc,
                nivells,
                activitats: CLAUS.map(clau => ({
                    pantalla: clau,
                    nom: nomDe(clau),
                    preguntes: doc[clau] && (n => preguntesDe(clau, n).map(p => Preguntes.titolDe(p, model))),
                })),
            });
        return Portada.crea({
            doc,
            model,
            paper,
            marc,
            activitats: (n = nivell) =>
                CLAUS.map(clau => ({
                    nom: nomDe(clau),
                    adreca: adreca(clau),
                    passos: preguntesDe(clau, n)?.length,
                    ...estatDe(sessioDe(clau, n)),
                })),
            nivells: !fixat && nivells.length > 1 && { llista: nivells, ara: nivell, tria: n => (nivellTriat = n) },
            enllac: !fixat && { nom: ENLLAC.nom, adreca: adreca(ENLLAC.pantalla) },
        });
    }

    function navega() {
        const on = Adreca.llegeix(location.search, location.hash);
        const { id, pantalla } = on;
        const existeix =
            Object.hasOwn(Documents, id) &&
            (!pantalla || pantalla === ENLLAC.pantalla || Object.hasOwn(ACTIVITATS, pantalla));
        scrollTo(0, 0);
        oberta = existeix ? obrePaper(on) : menu();
        oberta.entra();
    }

    addEventListener('hashchange', navega);
    addEventListener('keydown', ({ key }) => key === 'Escape' && oberta.allunya?.());
    navega();
})();
