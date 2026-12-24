/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/prestec-paper.js
 * ROL: Les dues ofertes de préstec tal com arriben del banc, i què vol dir cada línia:
 *      un full per banc, amb l'anunci, la carta i el formulari obligatori
 *      (js/documents/credits.js). El disseny, els bancs, els codis i els textos són
 *      inventats.
 *      L'estructura d'aquestes dades és a js/ui/paper.js.
 * DEPENDÈNCIES: js/documents/prestec.js, js/documents/credits.js
 * ============================================================================
 */
'use strict';

Documents.prestec.paper = model => {
    const { text } = Impres;
    const euros = x => Format.numero(x, { unitat: '€' });
    const ASSEGURANCA = 6.9; // €/mes

    /** El full d'un banc. `anunci`, `carta` i `extra`: les zones on cada un diu el que vol ({ que, cos }). */
    function oferta({ clau, carta, extra, ...banc }) {
        const caselles = Credits.consum(model, { clau, mesos: [1, 2, 3, 12, 24], ...banc });
        return Credits.full({
            clau,
            ...banc,
            titol: caselles.titol,
            formulari: [caselles.producte, caselles.despeses, caselles.quadre],
            resta: [
                { id: `carta${clau}`, estil: 'carta', nom: 'La carta del banc', cal: 'no', ...carta },
                caselles.prestador,
                caselles.drets,
                caselles.signatura,
                { id: `extra${clau}`, ...extra },
            ],
            asterisc: {
                que: 'L’asterisc de l’anunci porta aquí. Hi ha el que l’anunci no diu en gros: els mesos, la comissió, la TAE i el total.',
                text: caselles.exemple,
            },
        });
    }

    return {
        descripcio:
            'Fotografia de dues ofertes de préstec de costat, damunt d’una taula: cada banc hi ha posat un anunci, una carta i un formulari ple de nombres.',
        cares: [
            oferta({
                clau: 'Boira',
                nom: 'Banc de Boira',
                full: 'el del Banc de Boira',
                marca: 'boira',
                codi: 'BB-2026-004821',
                seu: 'Pl. de la Broma, 3, Vilaexemple',
                telefon: '000 000 200',
                web: 'bancdeboira.example',
                anticipat: 'Sí, amb un 1 % de comissió',
                demora: 'TIN + 2 punts, i 35 € per avís',
                anunci: {
                    que: 'El que el banc vol que vegis primer: una quota petita. No és mentida, però l’asterisc avisa que falta una part.',
                    cos: [
                        { tipus: 'dibuix', nom: 'moto' },
                        text('crit', 'La moto que vols, ara mateix!'),
                        text('xifra', '{quotaBoira}'),
                        'al mes* i ja és teva',
                    ],
                },
                carta: {
                    que: '«Preaprovat» vol dir que el banc te’l vol vendre, no que et convingui. I el casc de regal no fa més barat el préstec.',
                    cos: [
                        'Benvolgut client,',
                        'Bones notícies! El teu préstec per a la moto ja està preaprovat. No cal que t’ho pensis gaire: signa aquesta setmana i estrena-la.',
                        text('regal', 'I de regal, un casc!'),
                        text('petita', 'Fins a exhaurir existències. Model i talla segons disponibilitat.'),
                    ],
                },
                extra: {
                    estil: 'opcio',
                    nom: 'Una assegurança opcional',
                    que: `No és obligatòria, i per això no surt a la TAE. Sembla poca cosa, però en ${model.text('mesosBoira')} serien ${euros(ASSEGURANCA * model.valor('mesosBoira'))} € més.`,
                    cos: [
                        text('casella', '☐ Sí, vull l’assegurança de pagaments!'),
                        `Tranquil·litat total per només ${euros(ASSEGURANCA)} € al mes.`,
                    ],
                },
            }),
            oferta({
                clau: 'Parc',
                nom: 'Banc del Parc',
                full: 'el del Banc del Parc',
                marca: 'parc',
                codi: '26/12/000937',
                seu: 'Pg. dels Plàtans, 8, Vilaexemple',
                telefon: '000 000 300',
                web: 'bancdelparc.example',
                anticipat: 'Sí, sense cap comissió',
                demora: 'TIN + 2 punts',
                inverteix: true,
                anunci: {
                    que: 'El que el banc vol que vegis primer: que no cobra comissió. La quota és més alta, però també hi diu quants anys són.',
                    cos: [
                        { tipus: 'dibuix', nom: 'arbres' },
                        text('crit', 'Zero comissions'),
                        text('xifra', '{quotaParc} al mes*'),
                        text('xifra', 'i en 3 anys has acabat.'),
                    ],
                },
                carta: {
                    que: 'Una carta més tranquil·la que la de l’altre banc. Però el que compta no és el to: són els nombres del formulari.',
                    cos: [
                        'Hola,',
                        'Aquí tens l’oferta que ens vas demanar per a la moto. Llegeix-la amb calma i compara-la amb d’altres.',
                        'Si tens cap dubte, passa per l’oficina i en parlem.',
                        text(
                            'petita',
                            'Pots demanar cita a l’app o per telèfon, de dilluns a divendres, de 8.30 a 14 h.'
                        ),
                    ],
                },
                extra: {
                    estil: 'mobil',
                    nom: 'Un codi per al mòbil',
                    que: 'Serviria per veure l’oferta al mòbil. És de mostra i no porta enlloc.',
                    cal: 'no',
                    cos: [
                        { tipus: 'qr' },
                        'Mira la teva oferta al mòbil, compara-la i, si vols, demana’n una altra amb uns altres mesos.',
                    ],
                },
            }),
        ],
    };
};
