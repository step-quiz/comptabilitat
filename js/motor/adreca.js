/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/adreca.js
 * ROL: Les adreces: cada una és una pantalla.
 *        (res)                    el menú
 *        #prestec                 la portada d'un paper
 *        #prestec-investiga       una activitat amb aquest paper
 *        #prestec-enllac          l'enllaç d'aquest paper per passar-lo a una classe
 *      I dos paràmetres, amb el mateix nom que a «operacions»:
 *        ?nivell=2                ESO, Batxillerat o Universitat (1, 2 o 3). Si hi és, és
 *                                 fix: l'alumne no el pot canviar
 *        ?pregunta=4              per quina pregunta es comença
 *      Van després del coixinet (#prestec-investiga?nivell=2), però també valen davant
 *      (/?nivell=2#prestec-investiga), que és com s'escriuen a «operacions».
 *      I un altre, només davant (/?frases=1), per revisar els textos: a cada pantalla hi són
 *      tots, amb una casella a sota per canviar-los (vendor/frases-web.js).
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Adreca = (() => {
    const PARAMETRES = ['nivell', 'pregunta'];

    /** `cerca` i `coixinet`: els de location (search i hash). → { id, pantalla, nivell?, pregunta? } */
    function llegeix(cerca, coixinet) {
        const [cami, ...davant] = coixinet.slice(1).split('?');
        const [id, pantalla = ''] = cami.split('-');
        const parells = [cerca.slice(1), ...davant]
            .join('&')
            .split('&')
            .map(parell => parell.split('='));
        const nombres = parells
            .map(([nom, valor]) => [nom, Number(valor)])
            .filter(([nom, valor]) => PARAMETRES.includes(nom) && Number.isInteger(valor) && valor > 0);
        return { id, pantalla, ...Object.fromEntries(nombres) };
    }

    /** L'invers: el que no hi és, o la primera pregunta, no s'escriu. */
    function escriu({ id, pantalla, ...altres }) {
        const parells = PARAMETRES.filter(nom => altres[nom] > (nom === 'pregunta' ? 1 : 0));
        return `#${[id, pantalla].filter(Boolean).join('-')}${parells
            .map((nom, i) => `${i ? '&' : '?'}${nom}=${altres[nom]}`)
            .join('')}`;
    }

    const revisa = cerca => /[?&]frases=1(&|$)/.test(cerca);

    return { llegeix, escriu, revisa };
})();
