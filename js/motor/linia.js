/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/linia.js
 * ROL: Què diu una línia d'un paper, sense dibuixar-la: quins nombres hi ha, quin és el
 *      que explica i què vol dir. Als documents, una línia és
 *        [etiqueta, valor, { id?, nom?, que?, cal?, classe?, nombre? }]
 *      i en una taula hi pot haver uns quants valors. Si no diu `que`, és el del nombre
 *      que hi ha escrit; si n'hi ha uns quants, `nombre` diu quin és el que s'explica. Sense
 *      cap `que` no és cap línia: no es toca sola, sinó tota la zona.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Linia = (() => {
    /** «Punta {kwhPunta} × {preuPunta:6}» → ['kwhPunta', 'preuPunta'] */
    const cita = text => [...text.matchAll(/\{(\w+)/g)].map(([, id]) => id);
    const senseNombres = text => text.replace(/\s*\{[^}]*\}(\s*[×,]|\s+de)?/g, '');

    /**
     * `reserva`: l'id de les que no en tenen cap. Torna:
     *   id, nom, que, cal, classe, etiqueta, valors
     *   nombre    el nombre que explica: el que digui la línia o, si n'hi ha un de sol, aquell
     *   ids       tots els que hi surten: qualsevol la fa bona, si és el que es buscava
     *   marques   el que es ressalta quan es parla d'aquesta línia
     */
    function llegeix(fila, nodes, reserva) {
        const opcions = typeof fila.at(-1) === 'object' ? fila.at(-1) : {};
        const [etiqueta, ...valors] = fila.filter(tros => tros !== opcions);
        const citats = valors.flatMap(cita);
        const nombre = opcions.nombre ?? (citats.length === 1 ? citats[0] : undefined);
        const id = opcions.id ?? nombre ?? reserva;
        return {
            ...opcions,
            id,
            etiqueta,
            valors,
            nombre,
            nom: opcions.nom ?? (opcions.que ? senseNombres(etiqueta) : nodes[nombre]?.nom),
            que: opcions.que ?? nodes[nombre]?.que,
            ids: [id, ...cita(etiqueta), ...citats],
            marques: [id, ...citats],
        };
    }

    /** Una barra d'un gràfic també és una línia: la d'un sol nombre. */
    const deNombre = (id, nodes) => ({
        id,
        nombre: id,
        nom: nodes[id].nom,
        que: nodes[id].que,
        ids: [id],
        marques: [id],
    });

    /** Totes les línies d'una zona que es poden tocar. */
    const deZona = ({ id, cos }, nodes) =>
        cos
            .flatMap(({ tipus, files = [], barres = [] }) => [
                ...barres.map(barra => deNombre(barra.id, nodes)),
                ...(tipus === 'taula' ? files.slice(1) : files).map((fila, i) => llegeix(fila, nodes, `${id}-${i}`)),
            ])
            .filter(({ que }) => que);

    return { cita, llegeix, deNombre, deZona };
})();
