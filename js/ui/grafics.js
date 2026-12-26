/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/ui/grafics.js
 * ROL: Els gràfics dels papers, en SVG:
 *        barres    una barra per mes i, si cal, la línia de la mitjana. Les que són
 *                  negatives pengen de la ratlla del zero
 *        esglaons  una tarifa per trams: l'àrea pintada és el que es paga
 *        parts     de què es compon un total (o dos totals, a la mateixa escala)
 *        corbes    com canvien uns quants nombres quan en canvia un altre, amb les mesures d'on
 *                  surten, si n'hi ha
 *      Cada un dona { node, pinta(model) }. Les mides horitzontals van en % i
 *      les verticals en píxels: s'adapten a l'amplada sense tornar a dibuixar.
 * DEPENDÈNCIES: js/ui/dom.js
 * ============================================================================
 */
'use strict';

const Grafics = (() => {
    const { el, svg } = Dom;
    const ALT_BARRES = 120;
    const ALT_ESGLAONS = 110;
    const ALT_LLETRA = 18;
    const ALT_MARCA = 11; // el número de cada ratlla de l'eix
    const ALT_PARTS = 26;
    const ALT_CORBES = 150;
    const AIRE = 1.08; // l'escala arriba una mica més amunt que la barra més alta

    /**
     * `barra(id, escriu)` dona el node de cada barra: `escriu(model)` la posa al dia. Amb `eix`, hi
     * ha una ratlla i un número cada tantes unitats. `ara`: la barra d'ara, que es veu més fosca; si no
     * es diu, és l'última.
     */
    function barres({ barres: llista, mitjana, eix, ara = llista.at(-1).id }, barra) {
        let y = () => 0; // valor → píxels des de dalt; la fixa pinta(), abans que s'escriguin les barres
        const ordre = (a, b) => a - b;
        const linia = svg('line', { x1: 0, x2: '100%' });
        const sobre = (classe, ...fills) => svg('svg', { class: classe, width: '100%', height: ALT_BARRES }, ...fills);
        const quadricula = sobre('quadricula');

        const dibuixa = ({ id, etiqueta }) => {
            const rect = svg('rect', { x: '14%', width: '72%', rx: 2 });
            const node = barra(id, model => {
                const [dalt, baix] = [y(model.valor(id)), y(0)].sort(ordre);
                rect.setAttribute('y', dalt);
                rect.setAttribute('height', baix - dalt);
            });
            node.append(svg('svg', { width: '100%', height: ALT_BARRES }, rect));
            node.dataset.etiqueta = etiqueta; // l'escriu el CSS
            node.classList.toggle('ara', id === ara);
            return node;
        };

        return {
            node: el('div', { class: 'barres' }, quadricula, llista.map(dibuixa), mitjana && sobre('mitjana', linia)),
            pinta(model) {
                const valors = llista.map(({ id }) => model.valor(id));
                const sostre = AIRE * Math.max(1, ...valors);
                const terra = AIRE * Math.min(0, ...valors);
                y = valor => (ALT_BARRES * (sostre - valor)) / (sostre - terra);
                if (mitjana) for (const extrem of ['y1', 'y2']) linia.setAttribute(extrem, y(model.valor(mitjana)));
                const marques = Array.from({ length: eix ? Math.ceil(sostre / eix) : 0 }, (_, i) => i * eix).filter(
                    valor => y(valor) > ALT_MARCA // si no, el número quedaria tallat
                );
                quadricula.replaceChildren(
                    ...marques.flatMap(valor => [
                        svg('line', { x1: 0, x2: '100%', y1: y(valor), y2: y(valor) }),
                        svg('text', { y: y(valor) - 2 }, Format.numero(valor, {})),
                    ])
                );
            },
        };
    }

    /**
     * El preu de cada unitat com a funció esglaonada: cada tram és un rectangle que té per base les
     * unitats i per altura el preu. Pintat fins a `gastat`, l'àrea és l'import. L'eix arriba a `fins`.
     */
    function esglaons({ trams, gastat, fins }) {
        const terra = ALT_LLETRA + ALT_ESGLAONS;
        const dibuix = svg('svg', { width: '100%', height: terra + ALT_LLETRA });
        const x = quantitat => (100 * Math.min(quantitat, fins)) / fins;
        const rectangle = (classe, de, a, alt) =>
            svg('rect', { class: classe, x: `${x(de)}%`, width: `${x(a) - x(de)}%`, y: terra - alt, height: alt });
        const lletra = (text, on, y) => svg('text', { x: `${on}%`, y }, text);

        return {
            // Per al lector de pantalla, tots els nombres són a la taula de sota
            node: el('div', { 'class': 'esglaons', 'aria-hidden': 'true' }, dibuix),
            pinta(model) {
                const talls = [0, ...trams.flatMap(({ limit }) => (limit ? model.valor(limit) : [])), fins];
                const sostre = Math.max(...trams.map(({ preu }) => model.valor(preu)));
                const esglao = ({ preu, limit }, i) => {
                    const [de, a] = [talls[i], talls[i + 1]];
                    const alt = (ALT_ESGLAONS * model.valor(preu)) / sostre;
                    const pagat = Math.min(a, model.valor(gastat));
                    const hiCap = x(a) - x(de) > 7; // un esglaó molt estret no porta lletres
                    return [
                        rectangle('esglao', de, a, alt),
                        pagat > de ? rectangle('esglao pagat', de, pagat, alt) : [],
                        hiCap ? lletra(model.numero(preu), (x(de) + x(a)) / 2, terra - alt - 5) : [],
                        hiCap && limit && a < fins ? lletra(model.numero(limit), x(a), terra + 14) : [],
                    ];
                };
                dibuix.replaceChildren(...trams.flatMap(esglao).flat());
            },
        };
    }

    function parts({ barres: llista }) {
        const files = llista.map(({ nom, parts: ids }) => ({
            nom,
            ids,
            dibuix: svg('svg', { width: '100%', height: ALT_PARTS }),
        }));
        return {
            // Per al lector de pantalla, els nombres ja són a la taula de sota, que fa de llegenda
            node: el(
                'div',
                { 'class': 'parts', 'aria-hidden': 'true' },
                files.map(({ nom, dibuix }) => [nom && el('p', {}, nom), dibuix])
            ),
            pinta(model) {
                const suma = ids => ids.reduce((total, id) => total + model.valor(id), 0);
                const sencer = Math.max(...files.map(({ ids }) => suma(ids)));
                for (const { ids, dibuix } of files) {
                    const tros = (id, i) =>
                        svg('rect', {
                            class: `part-${i + 1}`,
                            x: `${(100 * suma(ids.slice(0, i))) / sencer}%`,
                            width: `${(100 * model.valor(id)) / sencer}%`,
                            height: ALT_PARTS,
                        });
                    dibuix.replaceChildren(...ids.map(tros));
                }
            },
        };
    }

    /**
     * Com canvien uns quants nombres quan en canvia un altre, `x: { id, des?, fins, pas, marques }`: el model
     * es torna a calcular per a cada valor. La ratlla dreta diu on és ara. `corbes`: [{ id, nom, on }]; `on`,
     * a quin valor de `x` va el nom: el de la primera, a sobre, i el de la segona, a sota. `punts`: unes
     * quantes mesures, [[idX, idY]]. `eix`: cada quantes unitats hi ha una ratlla i un número.
     */
    function corbes({ x, corbes: llista, punts: mesures = [], eix }) {
        const dalt = ALT_LLETRA / 2;
        const terra = dalt + ALT_CORBES;
        const dibuix = svg('svg', { width: '100%', height: terra + ALT_LLETRA });
        const { des = 0 } = x;
        const posX = valor => (100 * (valor - des)) / (x.fins - des);
        const lletra = (text, a, y, ancora, classe) =>
            svg('text', { 'class': classe, 'x': a, y, 'text-anchor': ancora }, text);
        const passos = Array.from({ length: Math.round((x.fins - des) / x.pas) + 1 }, (_, i) => des + i * x.pas);

        return {
            // Per al lector de pantalla, els nombres d'ara són a la taula de sota
            node: el('div', { 'class': 'corbes', 'aria-hidden': 'true' }, dibuix),
            pinta(model) {
                const punts = passos.map(valor => model.amb({ [x.id]: valor }));
                const tots = [
                    ...llista.flatMap(({ id }) => punts.map(punt => punt.valor(id))),
                    ...mesures.map(([, id]) => model.valor(id)),
                ].filter(Number.isFinite);
                const baix = eix * Math.floor(Math.min(...tots) / eix);
                const alt = eix * Math.ceil(Math.max(...tots) / eix);
                const y = valor => dalt + (ALT_CORBES * (alt - valor)) / (alt - baix);
                const marques = Array.from({ length: Math.round((alt - baix) / eix) + 1 }, (_, i) => baix + i * eix);
                const ara = model.valor(x.id);
                const esVeu = ara >= des && ara <= x.fins;
                // On no surt cap nombre (un deute que no s'acabaria mai), no hi ha corba
                const corba = ({ id }, i) =>
                    svg('polyline', {
                        'class': `corba-${i + 1}`,
                        'points': punts
                            .map((punt, n) => [posX(passos[n]), y(punt.valor(id))])
                            .filter(([, alt]) => Number.isFinite(alt))
                            .join(' '),
                        'vector-effect': 'non-scaling-stroke',
                    });
                // El nom va cap a la banda on la corba se n'allunya, i així no la tapa
                const nomDe = ({ id, nom, on }, i) => {
                    const [ara, despres] = [on, on + x.pas].map(valor => model.amb({ [x.id]: valor }).valor(id));
                    const ancora = despres > ara === Boolean(i) ? 'start' : 'end';
                    return lletra(nom, `${posX(on)}%`, y(ara) + (i ? 17 : -7), ancora, 'nom');
                };
                const mesura = ([idX, idY]) =>
                    svg('circle', {
                        class: 'mesura',
                        cx: `${posX(model.valor(idX))}%`,
                        cy: y(model.valor(idY)),
                        r: 5,
                    });
                const punt = ({ id }, i) =>
                    esVeu &&
                    Number.isFinite(model.valor(id)) &&
                    svg('circle', { class: `corba-${i + 1}`, cx: `${posX(ara)}%`, cy: y(model.valor(id)), r: 5 });
                dibuix.replaceChildren(
                    ...marques.flatMap(valor => [
                        svg('line', { class: 'ratlla', x1: 0, x2: '100%', y1: y(valor), y2: y(valor) }),
                        lletra(Format.numero(valor, {}), -6, y(valor) + 4, 'end'), // al marge: css/full.css
                    ]),
                    ...x.marques.map(valor =>
                        lletra(Format.numero(valor, {}), `${posX(valor)}%`, terra + 14, 'middle')
                    ),
                    ...(esVeu
                        ? [svg('line', { class: 'ara', x1: `${posX(ara)}%`, x2: `${posX(ara)}%`, y1: dalt, y2: terra })]
                        : []),
                    // Les corbes s'estiren fins a l'ample que hi hagi; els punts, no: serien ous
                    svg(
                        'svg',
                        { viewBox: `0 0 100 ${terra}`, preserveAspectRatio: 'none', width: '100%', height: terra },
                        llista.map(corba)
                    ),
                    ...mesures.map(mesura),
                    ...llista.map(nomDe),
                    ...llista.map(punt).filter(Boolean)
                );
            },
        };
    }

    return { barres, esglaons, parts, corbes };
})();
