/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/app.js
 * ROL: Les adreces: cada una és una pantalla.
 *        (res)            el menú
 *        #llum            «Investiga», amb la factura de la llum
 *        #llum-practica   una altra activitat amb el mateix paper
 *      Així el professorat pot enllaçar directament a unes preguntes. Si se'n surt a
 *      mitges i s'hi torna, l'activitat continua on era.
 * DEPENDÈNCIES: tots els altres fitxers de js/ (l'ordre és a index.html).
 * ============================================================================
 */
'use strict';

(() => {
    const pagina = document.getElementById('pagina');
    const sessions = {}; // adreça → el que cada activitat ha de recordar
    let oberta = null; // l'activitat que hi ha a la pantalla

    // Per ordre: en acabar-ne una, es passa a la següent. Es llegeix i es practica amb el paper de
    // debò; per canviar-ne els nombres cal la còpia neta
    const ACTIVITATS = {
        investiga: { nom: 'Investiga', Mode: ModeRonda, Suport: Paper },
        practica: { nom: 'Practica', Mode: ModeRonda, Suport: Paper },
        prova: { Mode: ModeRonda, Suport: Full },
        explica: { nom: 'Què és cada cosa?', Mode: ModeExplica, Suport: Paper },
    };
    const CLAUS = Object.keys(ACTIVITATS);
    const adreca = (id, clau) => (clau === CLAUS[0] ? `#${id}` : `#${id}-${clau}`);
    const nomDe = (id, clau) => ACTIVITATS[clau].nom ?? Documents[id][clau].nom;

    function estatDe({ ronda, comencada, feta } = {}) {
        if (ronda && !ronda.acabada && (comencada || ronda.index))
            return `${ronda.index + 1} de ${ronda.llista.length}`;
        return feta && '✓';
    }

    function obreMenu() {
        oberta = null;
        document.title = 'Comptes clars · Step Quiz';
        pagina.replaceChildren(
            Menu.crea(
                Object.entries(Documents).map(([id, { nom, grup }]) => ({
                    id,
                    nom,
                    grup,
                    activitats: CLAUS.map(clau => ({
                        nom: nomDe(id, clau),
                        adreca: adreca(id, clau),
                        estat: estatDe(sessions[adreca(id, clau)]),
                    })),
                }))
            )
        );
    }

    function obreActivitat(id, clau) {
        const doc = Documents[id];
        const { Mode, Suport } = ACTIVITATS[clau];
        const model = Model.crea(doc.nodes);
        const paper = Suport.crea(doc, model);
        const titol = `${doc.nom}: ${nomDe(id, clau)}`;
        const marc = Marc.crea(titol, paper.node);
        const seguent = CLAUS[CLAUS.indexOf(clau) + 1];
        document.title = `${titol} · Comptes clars`;
        pagina.replaceChildren(marc.node);
        oberta = Mode.crea({
            model,
            paper,
            marc,
            dades: doc[clau],
            sessio: (sessions[adreca(id, clau)] ??= {}),
            seguent:
                seguent in doc
                    ? { nom: nomDe(id, seguent), adreca: adreca(id, seguent) }
                    : { nom: 'Torna al menú', adreca: '#' },
        });
        oberta.entra();
    }

    function navega() {
        const [id, clau = CLAUS[0]] = location.hash.slice(1).split('-');
        scrollTo(0, 0);
        if (Object.hasOwn(Documents, id) && Object.hasOwn(ACTIVITATS, clau)) obreActivitat(id, clau);
        else obreMenu();
    }

    addEventListener('hashchange', navega);
    addEventListener('keydown', ({ key }) => key === 'Escape' && oberta?.allunya?.());
    navega();
})();
