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
                que: 'L’asterisc de l’anunci et porta fins aquí. Aquí hi ha tot el que l’anunci no diu amb lletres grosses: els mesos, la comissió, la TAE i el total.',
                text: caselles.exemple,
            },
        });
    }

    return {
        descripcio:
            'Fotografia de dues ofertes de préstec de costat, damunt d’una taula: cada banc hi ha posat un anunci, una carta i un formulari ple de nombres.',
        cares: [
            oferta({
                clau: 'Mestral',
                nom: 'Banc Mestral',
                full: 'el del Banc Mestral',
                marca: 'mestral',
                codi: 'BM-2026-004821',
                seu: 'C. Major, 3, Vilaexemple',
                telefon: '000 000 200',
                web: 'bancmestral.example',
                anticipat: 'Sí, amb un {pctAnticipat} de comissió',
                demora: 'TIN + 2 punts, i 35 € per avís',
                anunci: {
                    que: 'És el que el banc vol que miris primer: una quota petita. No és mentida, però l’asterisc t’avisa que falta una part de la informació.',
                    cos: [
                        { tipus: 'dibuix', nom: 'moto' },
                        text('crit', 'La moto que vols, ara mateix!'),
                        text('xifra', '{quotaMestral}'),
                        'al mes* i ja és teva',
                    ],
                },
                carta: {
                    que: '«Preaprovat» vol dir que el banc et vol vendre el préstec, i no que aquest préstec et convingui. A més, el casc de regal no fa que el préstec sigui més barat.',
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
                    que: 'Aquesta assegurança no és obligatòria, i per això la TAE no la compta. Sembla que costa poc, però en {mesosMestral} pagaries {asseguranca} més.',
                    cos: [
                        text('casella', '☐ Sí, vull l’assegurança de pagaments!'),
                        'Tranquil·litat total per només {assegurancaMes} al mes.',
                    ],
                },
            }),
            oferta({
                clau: 'Garbi',
                nom: 'Banc Garbí',
                full: 'el del Banc Garbí',
                marca: 'garbi',
                codi: '26/12/000937',
                seu: 'Av. de Catalunya, 8, Vilaexemple',
                telefon: '000 000 300',
                web: 'bancgarbi.example',
                anticipat: 'Sí, sense cap comissió',
                demora: 'TIN + 2 punts',
                inverteix: true,
                anunci: {
                    que: 'És el que el banc vol que miris primer: que no et cobra cap comissió. La quota és més alta, però l’anunci també diu quants anys hauràs de pagar.',
                    cos: [
                        { tipus: 'dibuix', nom: 'calendari' },
                        text('crit', 'Zero comissions'),
                        text('xifra', '{quotaGarbi} al mes*'),
                        text('xifra', 'i en 3 anys has acabat.'),
                    ],
                },
                carta: {
                    que: 'Aquesta carta és més tranquil·la que la carta de l’altre banc. Però, per decidir, no has de mirar el to de la carta, sinó els nombres del formulari.',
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
                    que: 'En una oferta de veritat, aquest codi serviria per veure l’oferta al mòbil. Aquest codi és de mostra, i no et porta enlloc.',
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
