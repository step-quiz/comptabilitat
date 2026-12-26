/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/motor/format.js
 * ROL: Els nombres tal com s'escriuen en català (1.234,50 €) i a l'inrevés:
 *      llegir el que escriu l'alumne. També l'arrodoniment decimal.
 * DEPENDÈNCIES: cap.
 * ============================================================================
 */
'use strict';

const Format = (() => {
    const ESPAI_DUR = '\u00a0';

    /** Decimals de cada unitat. Un node els pot canviar amb `decimals`; si la unitat no hi és, 0. */
    const DECIMALS = {
        '€': 2,
        '%': 2,
        'kW': 2,
        '€/kWh': 3,
        '€/kW·dia': 3,
        '€/dia': 4,
        '€/m³': 2,
        '€/mes': 2,
        'kWh/m³': 2,
        'kg': 3,
        '€/kg': 2,
    };
    const SINGULAR = {
        dies: 'dia',
        mesos: 'mes',
        persones: 'persona',
        pagues: 'paga',
        fills: 'fill',
        paquets: 'paquet',
    };

    const decimals = node => node.decimals ?? DECIMALS[node.unitat] ?? 0;

    /** Arrodoneix com a l'escola: 1,005 → 1,01 (Math.round(1.005 * 100) donaria 1,00). */
    const arrodoneix = (x, d) => Number(Math.round(Number(x.toFixed(9) + 'e' + d)) + 'e-' + d);

    /** 1234.5 → «1.234,50», amb el signe menys tipogràfic. */
    function numero(x, node) {
        const [enter, decimal] = Math.abs(arrodoneix(x, decimals(node)))
            .toFixed(decimals(node))
            .split('.');
        const milers = enter.replace(/\B(?=(\d{3})+$)/g, '.');
        return (x < 0 ? '−' : '') + milers + (decimal ? ',' + decimal : '');
    }

    /** 1234.5 → «1.234,50 €»; si no té unitat, el nombre sol */
    function text(x, node) {
        const unitat = (x === 1 && SINGULAR[node.unitat]) || node.unitat;
        return numero(x, node) + (unitat ? ESPAI_DUR + unitat : '');
    }

    /** El que escriu l'alumne → nombre: «8,80», «8.80», «1.234,5 €»… NaN si no n'hi ha cap. */
    function llegeix(escrit) {
        const net = escrit.replace(/[^\d.,]/g, '');
        if (!/\d/.test(net)) return NaN;
        const teMilers = /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(net);
        return Number((teMilers ? net.replace(/\./g, '') : net).replace(',', '.'));
    }

    return { decimals, arrodoneix, numero, text, llegeix };
})();
