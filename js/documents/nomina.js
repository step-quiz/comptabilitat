/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/nomina.js
 * ROL: La nòmina d'algú que treballa en un forn i cobra 21.000 € bruts l'any en 14 pagues:
 *      el que ha guanyat aquest mes, el que se n'ha tret, el que li ha arribat al banc i el
 *      que ha costat a l'empresa. L'empresa i la persona són inventades; els tipus de
 *      cotització i l'IRPF són els de debò del 2026 (contracte indefinit, comerç de pa).
 *      La base de cotització té un màxim de 5.101,20 € al mes: aquí no s'hi arriba.
 *      A Batxillerat, un impost per trams i els tants per cent que s'encadenen; a la
 *      universitat, qui decideix què es paga, a què dona dret i què val un sou d'aquí a uns anys.
 * DEPENDÈNCIES: js/motor/irpf.js, js/documents/documents.js
 * ============================================================================
 */
'use strict';

Documents.nomina = (() => {
    const ALTRA_PAGA = 1600; // la d'una altra feina, en 12 pagues
    const euros = x => Format.text(x, { unitat: '€', decimals: 0 });

    // El que es paga a la Seguretat Social, en tant per cent de la base: [clau, nom, tipus, què és]
    const TEVES = [
        [
            'Comunes',
            'Contingències comunes',
            4.7,
            'Amb aquests diners es paguen les baixes llargues per malaltia, els permisos per naixement i les jubilacions de la gent que ja no treballa.',
        ],
        [
            'Mei',
            'MEI',
            0.15,
            'Vol dir «mecanisme d’equitat intergeneracional». Són uns diners que es guarden per pagar les jubilacions dels pròxims anys, i surten a totes les nòmines des del 2023.',
        ],
        [
            'Atur',
            'Desocupació',
            1.55,
            'Serveix per pagar l’atur, que són els diners que cobraries durant uns mesos si et quedessis sense feina. Per cobrar-los, has d’haver cotitzat 360 dies en els últims sis anys, com a mínim.',
        ],
        ['Formacio', 'Formació professional', 0.1, 'Amb aquests diners es paguen cursos per a la gent que treballa.'],
    ];
    const DE_L_EMPRESA = [
        [
            'Comunes',
            'Contingències comunes',
            23.6,
            'És la part que paga l’empresa. Per cada euro que pagues tu, l’empresa en paga una mica més de cinc.',
        ],
        [
            'Mei',
            'MEI',
            0.75,
            'És la part que paga l’empresa. El seu tant per cent és exactament cinc vegades més gran que el teu.',
        ],
        [
            'Accidents',
            'Accidents de treball',
            1.65,
            'Si et fas mal treballant, amb aquests diners es paguen el metge i el teu sou. Només ho paga l’empresa, i és més car a les feines més perilloses.',
        ],
        [
            'Atur',
            'Desocupació',
            5.5,
            'És la part que paga l’empresa per a l’atur. Si el teu contracte fos temporal, l’empresa hauria de pagar més.',
        ],
        ['Formacio', 'Formació professional', 0.6, 'És la part que paga l’empresa per als cursos.'],
        [
            'Fogasa',
            'FOGASA',
            0.2,
            'És el Fons de Garantia Salarial. Si l’empresa fa fallida i no et pot pagar el sou, aquest fons et paga una part dels diners que et deu.',
        ],
    ];
    const cotitza = (qui, llista) =>
        perCada(llista, ([clau, nom, tipus, que]) => ({
            [`${qui}Pct${clau}`]: { nom: `${nom}, en tant per cent`, unitat: '%', valor: tipus },
            [`${qui}${clau}`]: { nom, unitat: '€', op: 'percentatge', de: [`${qui}Pct${clau}`, 'base'], que },
        }));
    const ids = (prefix, llista) => llista.map(([clau]) => prefix + clau);

    /** On va el que l'empresa paga aquest mes. */
    const PARTS = [
        { id: 'liquid', pct: 'pctLiquid', nom: 'T’arriba a tu' },
        { id: 'irpf', pct: 'pctIrpf', nom: 'IRPF' },
        { id: 'seguretatSocial', pct: 'pctSeguretatSocial', nom: 'Seguretat Social' },
    ];

    const nodes = {
        // El contracte
        brutAny: {
            nom: 'Sou brut de tot l’any',
            unitat: '€',
            decimals: 0,
            valor: 21000,
            que: 'És el que guanyes en un any, abans que et treguin les cotitzacions i els impostos. És el nombre que has de mirar per comparar dues feines.',
        },
        pagues: {
            nom: 'Pagues en un any',
            unitat: 'pagues',
            valor: 14,
            que: 'Cobres una paga cada mes, i dues pagues extres. Hi ha empreses que reparteixen el sou en 12 pagues: cada mes cobres més, però no tens pagues extres.',
        },
        paga: {
            nom: 'Import de cada paga',
            unitat: '€',
            op: 'quocient',
            de: ['brutAny', 'pagues'],
            que: 'És el sou de tot l’any, dividit entre les pagues. Encara és un sou brut: d’aquests diners encara t’han de treure les deduccions.',
        },
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        extres: { nom: 'Pagues extres', unitat: 'pagues', op: 'resta', de: ['pagues', 'mesosAny'] },

        // El que has guanyat aquest mes
        plus: {
            nom: 'Plus de conveni',
            unitat: '€',
            valor: 160,
            que: 'És un complement que el conveni afegeix al salari base. També hi ha altres complements: per treballar de nit, per treballar en dies festius…',
        },
        salariBase: {
            nom: 'Salari base',
            unitat: '€',
            op: 'resta',
            de: ['paga', 'plus'],
            que: 'És el sou que el conveni fixa per a la teva feina. L’empresa et pot pagar un sou més alt, però no et pot pagar un sou més baix.',
        },
        meritat: {
            nom: 'Total meritat',
            unitat: '€',
            op: 'suma',
            de: ['salariBase', 'plus'],
            que: 'És el sou brut d’aquest mes: tot el que has guanyat, abans que et treguin les deduccions.',
        },

        // Les bases
        totesExtres: { nom: 'Les pagues extres, juntes', unitat: '€', op: 'producte', de: ['extres', 'paga'] },
        prorrata: {
            nom: 'Prorrata de les pagues extres',
            unitat: '€',
            op: 'quocient',
            de: ['totesExtres', 'mesosAny'],
            que: 'És una part de les pagues extres: les dues pagues extres juntes, dividides entre 12 mesos. Ara no cobres aquests diners, però ja en pagues les cotitzacions.',
        },
        base: {
            nom: 'Base de cotització',
            unitat: '€',
            op: 'suma',
            de: ['meritat', 'prorrata'],
            que: 'És el nombre que serveix per calcular les cotitzacions. D’aquest nombre també depèn el que cobraries si et quedessis sense feina, o si estiguessis de baixa.',
        },

        // Les deduccions
        ...cotitza('tu', TEVES),
        cotitzacions: {
            nom: 'Total de les aportacions',
            unitat: '€',
            op: 'suma',
            de: ids('tu', TEVES),
            que: 'És la suma de les quatre cotitzacions. L’empresa et treu aquests diners del sou, i els envia a la Seguretat Social.',
        },
        tuPct: { nom: 'Tant per cent que cotitzes', unitat: '%', op: 'suma', de: ids('tuPct', TEVES) },
        cotitzatAny: {
            nom: 'Cotitzacions de tot l’any',
            unitat: '€',
            op: 'percentatge',
            de: ['tuPct', 'brutAny'],
        },
        fills: {
            nom: 'Fills',
            unitat: 'fills',
            valor: 0,
            que: 'És el nombre de fills que tens. Si tens fills, digues-ho a l’empresa amb un full que es diu «model 145», perquè et trauran menys IRPF.',
        },
        pctIrpfSou: {
            nom: 'Tant per cent d’IRPF',
            unitat: '%',
            op: 'retencio',
            de: ['brutAny', 'cotitzatAny', 'fills'],
        },
        irpf: {
            nom: 'IRPF',
            unitat: '€',
            op: 'percentatge',
            de: ['pctIrpfSou', 'meritat'],
            que: 'És l’impost sobre els diners que guanyes. L’empresa l’avança a Hisenda en nom teu. Després, quan facis la declaració de la renda, es mirarà si has pagat massa o massa poc.',
        },
        deduir: {
            nom: 'Total a deduir',
            unitat: '€',
            op: 'suma',
            de: ['cotitzacions', 'irpf'],
            que: 'És tot el que et treuen del sou brut: les cotitzacions i l’IRPF.',
        },
        liquid: {
            nom: 'Líquid total a percebre',
            unitat: '€',
            op: 'resta',
            de: ['meritat', 'deduir'],
            que: 'És el sou net: els diners que t’arriben al banc.',
        },

        // El que hi posa l'empresa
        ...cotitza('empresa', DE_L_EMPRESA),
        aportacio: {
            nom: 'Total de l’aportació de l’empresa',
            unitat: '€',
            op: 'suma',
            de: ids('empresa', DE_L_EMPRESA),
            que: 'És tot el que l’empresa paga per tu a la Seguretat Social. Aquests diners no surten del teu sou: l’empresa els paga a part.',
        },
        costEmpresa: {
            nom: 'Cost total per a l’empresa',
            unitat: '€',
            op: 'suma',
            de: ['meritat', 'aportacio'],
            que: 'És tot el que l’empresa ha pagat aquest mes per la teva feina: el teu sou brut, i les cotitzacions que paga l’empresa.',
        },
        seguretatSocial: { nom: 'Seguretat Social', unitat: '€', op: 'suma', de: ['cotitzacions', 'aportacio'] },
        ...PartsDelTotal.nodes(PARTS, 'costEmpresa'),

        // Tot l'any: de les pagues extres només se'n treu l'IRPF
        extraNeta: { nom: 'El que arriba de cada paga extra', unitat: '€', op: 'resta', de: ['paga', 'irpf'] },
        netMesos: { nom: 'Nets dels 12 mesos', unitat: '€', op: 'producte', de: ['mesosAny', 'liquid'] },
        netExtres: { nom: 'Nets de les pagues extres', unitat: '€', op: 'producte', de: ['extres', 'extraNeta'] },
        netAny: { nom: 'Sou net de tot l’any', unitat: '€', decimals: 0, op: 'suma', de: ['netMesos', 'netExtres'] },

        // ── L'escala de l'IRPF: el que paga cada tram, i el que paga tot ───
        baseIrpf: { nom: 'Base de l’IRPF, en un any', unitat: '€', decimals: 0, valor: 25000 },
        quotaIrpf: opera('Impost de tota la base', '€', 'escala', ['baseIrpf']),
        pctMitja: opera('El que paga tota la base', '%', 'proporcio', ['quotaIrpf', 'baseIrpf'], { decimals: 1 }),
        pctUltim: opera('El que paga l’últim euro', '%', 'ultimEuro', ['baseIrpf'], { decimals: 0 }),

        // ── El net, amb els preus d'ara ────────────────────────────────────
        inflacio: { nom: 'El que pugen els preus', unitat: '%', decimals: 1, valor: 3.4 },
        netReal: opera('Net de l’any, amb els preus d’ara', '€', 'descompta', ['netAny', 'inflacio'], { decimals: 0 }),
        netAra: { nom: 'Net de l’any, ara', unitat: '€', decimals: 0, valor: 17432 },

        // ── Guardar una part de cada mes ───────────────────────────────────
        pctEstalvi: { nom: 'Part del sou net que guardes', unitat: '%', decimals: 0, valor: 10 },
        estalviMes: opera('El que guardes cada mes', '€', 'percentatge', ['pctEstalvi', 'liquid']),
        rendiment: { nom: 'El que dona el banc cada any', unitat: '%', decimals: 0, valor: 2 },
        anysEstalvi: { nom: 'Anys que hi guardes diners', unitat: 'anys', valor: 10 },
        estalviat: opera('El que tindràs', '€', 'estalviat', ['estalviMes', 'rendiment', 'anysEstalvi'], {
            decimals: 0,
        }),
        entrada: { nom: 'Entrada d’un pis', unitat: '€', decimals: 0, valor: 40000 },
    };

    // ── L'escala de l'IRPF, que el paper no porta ──────────────────────────
    const dec = (x, decimals = 2) => Format.numero(x, { decimals });
    const TRAMS_IRPF = {
        files: [
            ['Els primers 12.450 €', '19 %'],
            ['De 12.450 a 20.200 €', '24 %'],
            ['De 20.200 a 35.200 €', '30 %'],
            ['De 35.200 a 60.000 €', '37 %'],
        ],
    };
    const TEUS_PCT = ids('tuPct', TEVES); // els quatre tants per cent que cotitzes
    const PLUS = 100; // € bruts que et paguen de més un mes
    const totesDeduccions = m => (m.valor('tuPct') + m.valor('pctIrpfSou')) / 100;
    const [PUJA_SOU, PUGEN_PREUS] = [3, 3.4]; // %
    const perdut = 1 - (100 + PUJA_SOU) / (100 + PUGEN_PREUS);
    const [ANYS_FEINA, CADA_ANY] = [40, 2]; // tota la vida, amb un 2 % més cada any
    const totaLaVida = m => (m.valor('brutAny') * ((1 + CADA_ANY / 100) ** ANYS_FEINA - 1)) / (CADA_ANY / 100);
    const MINIM = { abans: 735.9, ara: 1221, anys: 8 }; // el salari mínim de 2018 i el de 2026, al mes
    const pujaMinim = (MINIM.ara / MINIM.abans) ** (1 / MINIM.anys) - 1;
    const costAny = m => m.valor('brutAny') + 12 * m.valor('aportacio');
    const LLOGUER = 800; // € al mes
    const ATUR = { dies: 120, pct: 70 }; // amb 14 mesos cotitzats
    const cobresAtur = m => ((ATUR.dies / 30) * ATUR.pct * m.valor('base')) / 100;

    /** De l'empresa al teu banc, a la pissarra. */
    const apunts = {
        columnes: ['Aquest mes'],
        files: [
            ['Has costat a l’empresa', 'costEmpresa'],
            ['Has guanyat (brut)', 'meritat'],
            ['T’ha arribat (net)', 'liquid'],
        ],
    };
    const CONSELL =
        'Quan et diguin quin és el sou d’una feina, pregunta si és brut o net, i en quantes pagues te’l paguen.';

    const investiga = {
        obre: {
            titol: 'Ha arribat la nòmina',
            text: 'Treballes en un forn i el contracte diu que reps {brutAny} bruts l’any. Hi ha un munt de nombres als papers. No et preocupis, perquè seguint uns quants passos et mostrarem on van a parar aquests diners.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'Mira el contracte. Quants diners creus que t’arriben al banc cada mes?',
                vota: ['Uns 1.750 €', 'Uns 1.500 €', 'Uns 1.250 €'],
                mira: 'retribucio',
                perque: 'Al final sabràs si ho has encertat. Abans, però, et mostrarem on van a parar tots aquests diners.',
            },
            {
                text: 'Guanyes {brutAny} bruts l’any, però no te’ls paguen tots de cop. En quantes pagues els cobres?',
                toca: ['pagues'],
                mira: 'retribucio',
                pista: 'Un any té 12 mesos, però al contracte no hi ha 12 pagues. Llegeix el nom de cada línia.',
                perque: 'Cobres {pagues} de {paga}: una paga cada mes, i dues pagues extres, al juny i al desembre.',
                blau: ['brutAny', 'paga'],
            },
            {
                text: 'Ara mira la nòmina d’aquest mes. Quants diners t’han arribat al banc?',
                toca: ['liquid'],
                mira: 'resum',
                pista: 'Al banc t’arriba el que has guanyat, menys les deduccions. Busca la línia on es fa aquesta resta.',
                perque: 'T’han arribat {liquid}, que és el sou net. En canvi, el sou brut és de {meritat}. La diferència, {deduir}, l’empresa la paga en nom teu a la Seguretat Social i a Hisenda.',
                blau: ['meritat', 'deduir'],
            },
            {
                text: 'On van a parar els altres diners? Una part serveix per pagar les baixes per malaltia i les jubilacions. Quina línia és?',
                toca: ['tuComunes'],
                mira: 'deduccions',
                pista: 'Mira les quatre primeres línies, que són les cotitzacions. Busca la línia on pagues més diners.',
                perque: 'És la línia de les «contingències comunes», {tuComunes}. Amb els diners de tota la gent que treballa, es paguen les baixes llargues, els permisos per naixement i les jubilacions.',
            },
            {
                text: 'Una altra part dels diners serveix per pagar un impost. Quina línia és?',
                toca: ['irpf'],
                mira: 'deduccions',
                pista: 'No és cap de les quatre cotitzacions. Busca un nom de quatre lletres.',
                perque: 'L’impost és l’IRPF, {irpf}, i és un avançament. Quan facis la declaració de la renda, si has pagat massa, et tornaran diners. En canvi, si has pagat massa poc, hauràs de pagar el que falta.',
                blau: ['pctIrpfSou', 'meritat'],
            },
            {
                text: 'Una companya de feina té el mateix sou que tu, però li treuen menys IRPF. Per quin motiu pot ser?',
                tria: ['Perquè té fills', 'Perquè fa més anys que hi treballa', 'Perquè és més jove'],
                mira: 'deduccions',
                pista: 'L’IRPF depèn de dues coses: dels diners que guanyes en tot l’any, i de la teva família.',
                perque: 'Si tens fills, et treuen un tant per cent més baix. En canvi, si tens un sou més alt, et treuen un tant per cent més alt.',
                groc: ['pctIrpfSou'],
            },
            {
                text: 'A més del sou, l’empresa també paga cotitzacions per tu. Quants euros paga en total?',
                toca: ['aportacio'],
                mira: 'aportacio',
                pista: 'L’empresa paga sis cotitzacions, una a cada línia. Busca la línia on hi ha la suma de totes sis.',
                perque: 'L’empresa paga {aportacio} de cotitzacions. Si hi sumes el teu sou brut, aquest mes l’empresa ha pagat {costEmpresa} per la teva feina.',
                blau: ['costEmpresa'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Com més diners guanyes, més IRPF pagues. Quina forma té la gràfica de l’IRPF, segons els diners que guanyes?',
                ajuda: 'L’IRPF va per trams. Cada part dels diners que guanyes en un any paga un tant per cent diferent:',
                dada: TRAMS_IRPF,
                tria: ['Una línia trencada, sense cap salt', 'Una escala, amb un salt a cada tram', 'Una recta'],
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Imagina’t dues persones: la primera guanya 20.200 €, i la segona guanya un euro més. Calcula quant paga de més la segona persona.',
                perque: 'Si passes al tram següent per un euro, només aquell euro paga el tant per cent nou. Per tant, la gràfica no fa cap salt, i ningú no perd diners quan li apugen el sou.',
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 2,
                text: 'Si la teva base és de {baseIrpf}, l’últim euro paga un 30 % d’IRPF, però els primers euros paguen menys. Quin tant per cent pagues de tota la base?',
                ajuda: 'La base són els diners que guanyes en un any, menys les cotitzacions i algunes reduccions. Cada part de la base paga un tant per cent diferent:',
                dada: TRAMS_IRPF,
                escriu: m => m.valor('pctMitja'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Mira quants euros de la base cauen a cada tram, i calcula quant paga cada part. Després, suma-ho tot i divideix el resultat entre la base.',
                perque: 'Pagues un {resposta}. El 30 % només el paguen els 4.800 € que passen de 20.200 €. Si algú et diu que paga un 30 %, pregunta-li si el paga de tot, o només de l’últim euro.',
                formula: ['12.450 · 0,19 + 7.750 · 0,24 + 4.800 · 0,30 = 5.665,50', '{5.665,50}/{25.000} = 0,227'],
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 2,
                text: `Aquest mes, l’empresa et paga un plus de ${PLUS} € bruts. Quants euros d’aquest plus t’arribaran al banc?`,
                escriu: m => PLUS * (1 - totesDeduccions(m)),
                unitat: '€',
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Mira totes les deduccions de la nòmina, i suma els tants per cent que et treuen del sou. Després, treu aquest tant per cent del plus.',
                perque: 'T’arribaran {resposta}. Pots sumar els cinc tants per cent, perquè tots es calculen sobre el mateix nombre. En canvi, si es calculessin un darrere l’altre, no els podries sumar.',
                formula: m =>
                    `${PLUS} · (1 − ${tantPerU(m.valor('tuPct'), 3)} − ${tantPerU(m.valor('pctIrpfSou'), 4)}) = ${dec(PLUS * (1 - totesDeduccions(m)))}`,
                blau: [...TEUS_PCT, 'pctIrpfSou'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Qui decideix quants diners et treuen d’IRPF cada mes?',
                tria: [
                    'La llei diu com es calcula, i l’empresa fa el compte',
                    'L’empresa, segons el que li va bé',
                    'El conveni, segons el grup professional',
                ],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'Els diners de l’IRPF van a parar a Hisenda, i no a l’empresa. Pensa qui pot decidir les normes d’un impost.',
                perque: 'L’empresa fa el càlcul amb el sou de tot l’any, i amb el que has dit de la teva família al «model 145». Pots demanar que et treguin més IRPF, però no que te’n treguin menys.',
                font: 'Reial decret 439/2007, el reglament de l’IRPF, articles 80 a 88.',
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 3,
                text: 'En un any, de cada 100 € que l’empresa paga per la teva feina, quants euros t’arriben al banc?',
                ajuda: 'De les pagues extres, només et treuen l’IRPF. Pots fer servir un full de càlcul.',
                escriu: m => (100 * m.valor('netAny')) / costAny(m),
                unitat: '€',
                mira: 'tot',
                mostra: 'aportacio',
                pista: 'L’empresa paga el sou de tot l’any, i dotze vegades les cotitzacions. A tu t’arriben dotze mesos i dues pagues extres. Divideix el que t’arriba entre el que paga l’empresa.',
                perque: 'T’arriben {resposta}. La resta són cotitzacions i impostos, que serveixen per pagar jubilacions, hospitals, escoles… Quan a les notícies parlen del «cost laboral», no parlen del teu sou, sinó de tot el que paga l’empresa.',
                formula: m =>
                    `{${m.numero('netAny')}}/{${m.numero('brutAny')} + 12 · ${m.numero('aportacio')}} = ${dec(m.valor('netAny') / costAny(m), 4)}`,
                blau: ['aportacio'],
            },
            {
                nivell: 3,
                text: 'Imagina’t que no has cotitzat mai. Quina d’aquestes tres coses tindries igualment?',
                tria: ['Que t’atengui un metge', 'La prestació d’atur', 'La pensió de jubilació'],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'A la nòmina hi ha una cotització per a l’atur, i les contingències comunes serveixen per pagar les jubilacions. Pensa d’on surten els diners dels hospitals.',
                perque: 'La sanitat pública es paga amb els impostos, i hi té dret tota la gent que viu aquí. En canvi, per cobrar l’atur has d’haver cotitzat 360 dies, i per cobrar la pensió, 15 anys.',
                font: 'Llei 16/2003, de cohesió i qualitat del sistema nacional de salut, article 3.',
                blau: ['tuComunes', 'tuAtur', 'irpf'],
            },
        ],
        final: {
            titol: 'Ja saps on va a parar el teu sou',
            text: {
                'Uns 1.750 €': `Has dividit {brutAny} entre 12, però cobres {pagues}, i també et treuen les deduccions. ${CONSELL}`,
                'Uns 1.500 €': `Els 1.500 € són el sou brut de cada paga, i d’aquests diners encara t’han de treure les deduccions. ${CONSELL}`,
                'Uns 1.250 €': `Ho has encertat: t’han arribat {liquid}, que són uns 1.250 €. ${CONSELL}`,
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'liquid',
                mira: 'resum',
                pista: 'El sou net és el que has guanyat, menys el que et treuen. Per tant, resta el total a deduir del total meritat.',
            },
            {
                text: 'Segons el contracte, quants dies de vacances tens cada any?',
                toca: ['vacances'],
                mira: 'full2',
                pista: 'Busca al contracte la part que parla de les vacances i dels permisos.',
                perque: 'Tens 30 dies naturals. «Naturals» vol dir que també compten els dissabtes i els diumenges. Per tant, són una mica més de quatre setmanes.',
            },
            {
                falta: 'irpf',
                mira: 'deduccions',
                pista: m =>
                    `L’IRPF és un ${m.text('pctIrpfSou')} del sou brut. Per calcular-lo, divideix ${m.numero('meritat')} entre 100, i multiplica el resultat per ${m.numero('pctIrpfSou')}.`,
            },
            {
                text: `T’ofereixen una altra feina: ${euros(ALTRA_PAGA)} bruts cada mes, en 12 pagues. En quina feina guanyaries més diners en un any?`,
                tria: ['Al forn', 'A l’altra feina', 'El mateix a les dues feines'],
                mira: 'retribucio',
                pista: 'No comparis el sou d’un mes, perquè el nombre de pagues és diferent. Calcula quants diners guanyaries en tot un any a l’altra feina.',
                perque: `A l’altra feina guanyaries 12 · ${euros(ALTRA_PAGA)} = ${euros(12 * ALTRA_PAGA)}. En canvi, al forn guanyes {brutAny}. Per comparar dos sous, mira sempre el sou brut de tot l’any.`,
                groc: ['brutAny'],
                blau: ['pagues', 'paga'],
            },
            {
                text: 'El contracte té un període de prova. Quant de temps dura?',
                toca: ['prova'],
                mira: 'full2',
                pista: 'Busca al contracte la part que parla de la durada.',
                perque: 'El període de prova dura dos mesos. Durant aquest temps, tu o l’empresa podeu acabar el contracte qualsevol dia, sense dir per quin motiu.',
            },
            {
                falta: 'base',
                mira: 'bases',
                pista: 'La base de cotització és la suma de les dues línies que hi ha just a sobre. Suma aquests dos nombres.',
                perque: 'Cada mes ja pagues les cotitzacions d’una part de les pagues extres. Per això, quan arriba una paga extra, només te’n treuen l’IRPF.',
            },
            {
                text: 'Has trobat una altra feina, i vols marxar del forn. Quants dies abans has d’avisar l’empresa?',
                toca: ['preavis'],
                mira: 'full2',
                pista: 'Busca al contracte la part que es diu «Extinció», que vol dir «final». Si ets tu qui vol marxar, es diu «baixa voluntària».',
                perque: 'Has d’avisar 15 dies abans. Si marxes sense avisar, l’empresa et pot descomptar del sou els dies que falten.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `T’apugen el sou un ${PUJA_SOU} %, però els preus pugen un ${dec(PUGEN_PREUS, 1)} %. Per tant, podràs comprar menys coses que ara. Quin tant per cent menys?`,
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: () => 100 * perdut,
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: 'retribucio',
                pista: 'El que pots comprar és el sou dividit entre els preus. Busca per quin nombre es multiplica el sou, i per quin nombre es multipliquen els preus.',
                perque: m =>
                    `Podràs comprar un {resposta} menys. Per poder comprar el mateix, el sou hauria de pujar tant com els preus. Amb un sou de {brutAny}, la diferència són uns ${Format.numero((m.valor('brutAny') * (PUGEN_PREUS - PUJA_SOU)) / 100, {})} € bruts cada any.`,
                formula: `1 − {${dec(1 + PUJA_SOU / 100)}}/{${dec(1 + PUGEN_PREUS / 100, 3)}} = ${dec(perdut, 3)}`,
                blau: ['brutAny'],
            },
            {
                nivell: 2,
                text: `Imagina’t que treballes ${ANYS_FEINA} anys, i que cada any t’apugen el sou un ${CADA_ANY} %. Quants diners bruts guanyaràs en total?`,
                escriu: totaLaVida,
                unitat: '€',
                decimals: 0,
                marge: 100,
                mira: 'full2',
                mostra: 'retribucio',
                pista: `Cada any, el sou es multiplica pel mateix nombre. Per tant, els sous formen una progressió geomètrica. Suma’n els ${ANYS_FEINA} primers termes.`,
                perque: m =>
                    `Guanyaràs {resposta}, més d’un milió! Però si els preus també pugen un ${CADA_ANY} % cada any, amb tots aquests diners només podràs comprar les coses que avui valen ${Format.numero(ANYS_FEINA * m.valor('brutAny'), {})} €.`,
                formula: m => `${m.numero('brutAny')} · {1,02^{40} − 1}/{0,02}`,
                blau: ['brutAny'],
            },
            {
                nivell: 2,
                text: `El salari mínim era de ${dec(MINIM.abans)} € al mes el 2018, i de ${Format.numero(MINIM.ara, {})} € el 2026. Quin tant per cent s’ha apujat cada any, de mitjana?`,
                ajuda: 'Escriu un decimal. Pots tocar el paper per acostar-t’hi.',
                escriu: () => 100 * pujaMinim,
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'meritacions',
                pista: 'Imagina’t que cada any el salari es multiplica pel mateix nombre. Del 2018 al 2026, s’hi multiplica vuit vegades. Per tant, has de fer una arrel vuitena.',
                perque: `S’ha apujat un {resposta} cada any, que en ${MINIM.anys} anys és un ${dec(100 * (MINIM.ara / MINIM.abans - 1), 1)} %. El teu salari base és de {salariBase}, només una mica més alt que el salari mínim.`,
                formula: `({${Format.numero(MINIM.ara, {})}}/{${dec(MINIM.abans)}})^{1/${MINIM.anys}} − 1 = ${dec(pujaMinim, 3)}`,
                blau: ['salariBase'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una amiga teva només ha treballat dos mesos, a l’estiu. Ha guanyat 3.000 €, i li han tret un 2 % d’IRPF. Com pot recuperar els diners de l’IRPF?',
                tria: [
                    'Ha de presentar la declaració de la renda',
                    'Els ha de demanar a l’empresa',
                    'No els pot recuperar',
                ],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'L’IRPF que et treuen del sou és un avançament. Pensa en quin moment es mira si has pagat massa o massa poc.',
                perque: 'Amb 3.000 € l’any no és obligatori presentar-la. Però si no la presenta, Hisenda no li tornarà els 60 €. En els contractes de menys d’un any, sempre et treuen un 2 %, com a mínim.',
                font: 'Llei 35/2006, de l’IRPF, articles 96 i 103.',
                blau: ['irpf'],
            },
            {
                nivell: 3,
                text: `Vols llogar un pis que val ${LLOGUER} € al mes. Quin tant per cent del teu sou net de tot l’any hauries de pagar pel lloguer?`,
                ajuda: 'De les pagues extres, només et treuen l’IRPF. Pots fer servir un full de càlcul.',
                escriu: m => (100 * 12 * LLOGUER) / m.valor('netAny'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: ['meritacions', 'resum'],
                pista: 'Calcula quants diners t’arriben en un any: dotze mesos i dues pagues extres. Després, divideix el lloguer de dotze mesos entre aquests diners.',
                perque: 'Hauries de pagar un {resposta}. La llei de l’habitatge diu que una zona pot ser «tensionada» si la gent paga, de mitjana, més del 30 % dels ingressos pel lloguer o la hipoteca, la llum, l’aigua i el gas.',
                formula: m =>
                    `{12 · ${LLOGUER}}/{12 · ${m.numero('liquid')} + 2 · ${m.numero('extraNeta')}} = ${dec((12 * LLOGUER) / m.valor('netAny'), 3)}`,
                font: 'Llei 12/2023, pel dret a l’habitatge, article 18.',
                blau: ['meritat', 'liquid'],
            },
            {
                nivell: 3,
                text: 'Fa 14 mesos que treballes al forn, i l’empresa tanca. Quants diners cobraràs d’atur, en total?',
                ajuda: `Cada mes cobres el ${ATUR.pct} % de la base de cotització. El nombre de dies que cobres depèn dels dies que has cotitzat:`,
                dada: {
                    columnes: ['Atur'],
                    files: [
                        ['De 360 a 539 dies cotitzats', '120 dies'],
                        ['De 540 a 719', '180 dies'],
                        ['De 720 a 899', '240 dies'],
                    ],
                },
                escriu: cobresAtur,
                unitat: '€',
                decimals: 0,
                mira: 'tot',
                mostra: 'bases',
                pista: 'Catorze mesos són uns 420 dies: busca’ls a la taula. La base de cotització la trobaràs a la nòmina, i no és el mateix que el sou.',
                perque: m =>
                    `Cobraràs {resposta}: quatre mesos, a ${Format.numero((ATUR.pct * m.valor('base')) / 100, {})} € cada mes. Has de demanar l’atur durant els 15 dies feiners després de quedar-te sense feina. Si el demanes més tard, perdràs dies.`,
                formula: m => `4 · ${dec(ATUR.pct / 100)} · ${m.numero('base')}`,
                font: 'Reial decret legislatiu 8/2015, la llei general de la Seguretat Social, articles 268 a 270.',
                blau: ['base'],
            },
        ],
        final: {
            titol: 'Ja saps llegir una nòmina i un contracte',
            text: 'Quan tinguis una nòmina, compara el total meritat amb el que diu el contracte. I guarda totes les nòmines, perquè si et falten diners, tens un any per reclamar-los.',
        },
    };

    // ── «I si…?»: es mou un nombre i la còpia neta es torna a calcular ─────
    const mouSou = {
        nom: 'Sou brut de tot l’any',
        unitat: '€',
        decimals: 0,
        min: 17500,
        max: 35000,
        pas: 500,
        inici: m => m.valor('brutAny'),
        canvia: brutAny => ({ brutAny }),
    };
    const netMes = { id: 'liquid', nom: 'Net al mes' };
    const HORES = 40; // per setmana, les del contracte
    const CAL_NET = 1100; // €
    const prova = {
        nom: 'I si cobres més?',
        capcalera: {
            logo: 'forn',
            emissor: 'El Pa de Cada Dia',
            titol: 'La nòmina, passada a net',
            detall: 'Novembre de 2026',
        },
        full: [
            {
                tipus: 'taula',
                id: 'cadaMes',
                titol: 'Cada mes',
                files: [
                    { nom: 'Sou brut', nombres: ['meritat'] },
                    { nom: 'Cotitzacions', nombres: ['cotitzacions'] },
                    { nom: 'IRPF', nombres: ['irpf'] },
                    { nom: 'Sou net', nombres: ['liquid'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                id: 'perAny',
                titol: 'Tot l’any',
                files: [
                    { nom: 'Sou brut', nombres: ['brutAny'] },
                    { nom: 'Pagues', nombres: ['pagues'] },
                    { nom: 'Sou net', nombres: ['netAny'], destaca: true },
                ],
            },
            {
                tipus: 'taula',
                id: 'perIrpf',
                titol: 'L’IRPF',
                files: [
                    { nom: 'Fills', nombres: ['fills'] },
                    { nom: 'Tant per cent', nombres: ['pctIrpfSou'] },
                ],
            },
            PartsDelTotal.bloc(PARTS, 'On va el que paga l’empresa cada mes'),
            {
                tipus: 'taula',
                titol: 'Les cotitzacions, cada mes',
                columnes: ['Tu, €', 'Empresa, €'],
                files: [
                    ...DE_L_EMPRESA.map(([clau, nom]) => ({
                        nom,
                        nombres: [ids('', TEVES).includes(clau) ? `tu${clau}` : null, `empresa${clau}`],
                    })),
                    { nom: 'Total', nombres: ['cotitzacions', 'aportacio'], suma: true },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaIrpf',
                titol: 'El tant per cent d’IRPF, segons la base',
                x: { id: 'baseIrpf', des: 10000, fins: 60000, pas: 500, marques: [10000, 20000, 35000, 60000] },
                eix: 10,
                corbes: [
                    { id: 'pctUltim', nom: 'De l’últim euro', on: 42000 },
                    { id: 'pctMitja', nom: 'De tota la base', on: 44000 },
                ],
                files: [
                    { nom: 'Base de tot l’any', nombres: ['baseIrpf'] },
                    { nom: 'De l’últim euro', nombres: ['pctUltim'], corba: 1 },
                    { nom: 'De tota la base', nombres: ['pctMitja'], corba: 2 },
                ],
            },
            {
                nivell: 2,
                tipus: 'corbes',
                id: 'corbaNet',
                titol: 'El sou de cada mes, segons el brut de l’any',
                x: { id: 'brutAny', des: 10000, fins: 22000, pas: 250, marques: [10000, 14000, 18000, 22000] },
                eix: 500,
                corbes: [
                    { id: 'meritat', nom: 'Brut', on: 20000 },
                    { id: 'liquid', nom: 'Net', on: 14000 },
                ],
                files: [
                    { nom: 'Brut de tot l’any', nombres: ['brutAny'] },
                    { nom: 'Brut de cada mes', nombres: ['meritat'], corba: 1 },
                    { nom: 'Net de cada mes', nombres: ['liquid'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaReal',
                titol: 'El que pots comprar amb el net de l’any',
                x: {
                    id: 'brutAny',
                    des: 20000,
                    fins: 25000,
                    pas: 100,
                    marques: [20000, 21000, 22000, 23000, 24000, 25000],
                },
                eix: 500,
                corbes: [
                    { id: 'netAra', nom: 'El d’ara', on: 20100 },
                    { id: 'netReal', nom: 'Amb els preus nous', on: 23300 },
                ],
                files: [
                    { nom: 'Brut de tot l’any', nombres: ['brutAny'] },
                    { nom: 'El net d’ara', nombres: ['netAra'], corba: 1 },
                    { nom: 'Amb els preus nous', nombres: ['netReal'], corba: 2 },
                ],
            },
            {
                nivell: 3,
                tipus: 'corbes',
                id: 'corbaEstalvi',
                titol: 'El que tindràs en 10 anys',
                x: { id: 'pctEstalvi', des: 5, fins: 50, pas: 5, marques: [10, 20, 30, 40, 50] },
                eix: 20000,
                corbes: [
                    { id: 'entrada', nom: 'L’entrada del pis', on: 36 },
                    { id: 'estalviat', nom: 'El que tindràs', on: 12 },
                ],
                files: [
                    { nom: 'Part del sou que guardes', nombres: ['pctEstalvi'] },
                    { nom: 'L’entrada del pis', nombres: ['entrada'], corba: 1 },
                    { nom: 'El que tindràs', nombres: ['estalviat'], corba: 2 },
                ],
            },
        ],
        preguntes: [
            {
                text: 'T’apugen el sou a 22.000 €. Un amic et diu que cobraràs menys diners, per culpa de l’IRPF. Apuja el sou, i mira si té raó.',
                ajuda: 'Aquesta és la mateixa nòmina, passada a net. Aquí pots canviar els nombres, i veuràs com canvia el sou net.',
                mou: mouSou,
                fet: m => m.valor('brutAny') >= 22000,
                fins: 22000,
                resultats: [netMes],
                mira: 'cadaMes',
                perque: 'El teu amic no té raó: ara t’arriben {liquid}, en lloc de {abans}. L’IRPF també puja, però només s’emporta una part de l’augment de sou.',
            },
            {
                text: 'Vols que t’arribin 1.500 € nets cada mes. Quin sou brut has de tenir, en tot un any?',
                mou: mouSou,
                fet: m => m.valor('liquid') >= 1500,
                fins: 27500,
                resultats: [netMes],
                mira: 'cadaMes',
                perque: 'Has de tenir un sou d’uns {brutAny} bruts l’any. Com més diners guanyes, més alt és el tant per cent d’IRPF, que ara és d’un {pctIrpfSou}.',
            },
            {
                text: 'La teva companya té el mateix sou brut que tu, però té un fill. Quants diners li arriben cada mes?',
                mou: {
                    nom: 'Fills que té',
                    unitat: 'fills',
                    min: 0,
                    max: 2,
                    pas: 1,
                    inici: m => m.valor('fills'),
                    canvia: fills => ({ fills }),
                },
                fet: m => m.valor('fills') === 1,
                fins: 1,
                resultats: [netMes],
                mira: 'perIrpf',
                perque: 'Li arriben {liquid}. En canvi, a tu t’arriben {abans}, perquè el seu IRPF és més baix, d’un {pctIrpfSou}. Si algun dia tens un fill, digues-ho a l’empresa.',
            },
            {
                text: 'L’empresa et proposa el mateix sou, però repartit en 12 pagues. Posa-hi 12 pagues, i mira si guanyaries més diners.',
                mou: {
                    nom: 'Repartit en',
                    unitat: 'pagues',
                    min: 12,
                    max: 16,
                    pas: 1,
                    inici: m => m.valor('pagues'),
                    canvia: pagues => ({ pagues }),
                },
                fet: m => m.valor('pagues') === 12,
                fins: 12,
                resultats: [netMes, { id: 'netAny', nom: 'Net a l’any' }],
                mira: 'perAny',
                perque: 'Cada mes t’arribarien {liquid}, en lloc de {abans}, però no tindries pagues extres. Per tant, en un any guanyaries els mateixos diners.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Si la teva base és de {baseIrpf}, has de pagar un {pctMitja} d’IRPF. Amb quina base arribaries a pagar un 25 %, una quarta part?',
                mou: {
                    nom: 'Base de tot l’any',
                    unitat: '€',
                    decimals: 0,
                    min: 10000,
                    max: 60000,
                    pas: 1000,
                    inici: m => m.valor('baseIrpf'),
                    canvia: baseIrpf => ({ baseIrpf }),
                },
                fet: primerCop('baseIrpf', -1000, m => m.valor('pctMitja') >= 25),
                fins: 36000,
                resultats: [
                    { id: 'pctMitja', nom: 'De tota la base' },
                    { id: 'pctUltim', nom: 'De l’últim euro' },
                ],
                mira: 'corbaIrpf',
                perque: 'Amb una base de {baseIrpf}. L’últim euro ja paga un {pctUltim}, però els primers euros continuen pagant un 19 %. Per això, el tant per cent de tota la base és més baix que el de l’últim euro.',
            },
            {
                nivell: 2,
                text: `Vols treballar menys hores, perquè també vols estudiar, però necessites ${Format.numero(CAL_NET, {})} € nets cada mes. Quantes hores has de treballar cada setmana, com a mínim?`,
                mou: {
                    nom: 'Hores per setmana',
                    unitat: 'hores',
                    min: 20,
                    max: HORES,
                    pas: 1,
                    inici: () => HORES,
                    canvia: (hores, inicial) => ({ brutAny: (inicial.valor('brutAny') * hores) / HORES }),
                },
                fet: (m, inicial) =>
                    primerCop('brutAny', -inicial.valor('brutAny') / HORES, x => x.valor('liquid') >= CAL_NET)(m),
                fins: 34,
                resultats: [netMes],
                mira: 'corbaNet',
                perque: 'Si treballes 34 hores, t’arriben {liquid} cada mes. Treballes un 15 % menys, però el sou net només baixa un 9 %, perquè l’IRPF també baixa: ara és d’un {pctIrpfSou}.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Els preus pujaran un {inflacio}. Quin sou brut has de tenir perquè, amb el sou net, puguis comprar les mateixes coses que ara?',
                mou: { ...mouSou, min: 20000, max: 24000, pas: 100 },
                fet: primerCop('brutAny', -100, m => m.valor('netReal') >= m.valor('netAra')),
                fins: 22200,
                resultats: [{ id: 'netReal', nom: 'Podràs comprar' }],
                mira: 'corbaReal',
                perque: 'Necessites un sou de {brutAny}, un 5,7 % més que ara, perquè amb un sou més alt també puja el tant per cent d’IRPF. Si els trams no s’actualitzen, la inflació et fa pagar més impostos.',
            },
            {
                nivell: 3,
                text: 'Vols estalviar {entrada} en 10 anys, per pagar l’entrada d’un pis. El banc et dona un {rendiment} cada any. Quin tant per cent del sou net has de guardar cada mes?',
                mou: {
                    nom: 'Part del sou que guardes',
                    unitat: '%',
                    decimals: 0,
                    min: 5,
                    max: 50,
                    pas: 1,
                    inici: m => m.valor('pctEstalvi'),
                    canvia: pctEstalvi => ({ pctEstalvi }),
                },
                fet: primerCop('pctEstalvi', -1, m => m.valor('estalviat') >= m.valor('entrada')),
                fins: 25,
                resultats: [
                    { id: 'estalviMes', nom: 'Cada mes' },
                    { id: 'estalviat', nom: 'En 10 anys' },
                ],
                mira: 'corbaEstalvi',
                perque: 'Has de guardar un {pctEstalvi}, que són {estalviMes} cada mes. El banc t’ajuda poc: els interessos no arriben a una desena part del total. Si també has de pagar un lloguer, és molt difícil.',
            },
        ],
        final: {
            titol: 'Ja saps què fa canviar el sou net',
            text: 'El sou net de tot l’any depèn del sou brut i dels fills que tens. En canvi, el nombre de pagues només fa canviar quan et paguen.',
        },
    };

    return { nom: 'La nòmina', grup: 'banc', nodes, investiga, practica, prova };
})();
