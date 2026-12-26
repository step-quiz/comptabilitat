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
            'Paguen les baixes llargues per malaltia, els permisos per naixement i les jubilacions d’ara.',
        ],
        [
            'Mei',
            'MEI',
            0.15,
            'Vol dir «mecanisme d’equitat intergeneracional»: uns diners que es guarden per a les jubilacions dels pròxims anys. És a totes les nòmines des del 2023.',
        ],
        [
            'Atur',
            'Desocupació',
            1.55,
            'És per a l’atur: el que cobraries durant uns mesos si et quedessis sense feina. Has d’haver cotitzat 360 dies en els últims sis anys.',
        ],
        ['Formacio', 'Formació professional', 0.1, 'Paga cursos per a la gent que treballa.'],
    ];
    const DE_L_EMPRESA = [
        [
            'Comunes',
            'Contingències comunes',
            23.6,
            'La part de l’empresa: per cada euro que hi poses tu, n’hi posa cinc.',
        ],
        ['Mei', 'MEI', 0.75, 'També és cinc vegades la teva part.'],
        [
            'Accidents',
            'Accidents de treball',
            1.65,
            'Si et fas mal treballant, paga el metge i el sou. Només la paga l’empresa, i és més cara a les feines més perilloses.',
        ],
        [
            'Atur',
            'Desocupació',
            5.5,
            'La part de l’empresa per a l’atur. Si el contracte fos temporal, en pagaria més.',
        ],
        ['Formacio', 'Formació professional', 0.6, 'La part de l’empresa per als cursos.'],
        [
            'Fogasa',
            'FOGASA',
            0.2,
            'El Fons de Garantia Salarial. Si l’empresa fa fallida i no et pot pagar, aquest fons et paga una part del que et deu.',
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
            que: 'El que guanyes en un any, abans de treure’n res. És el nombre que serveix per comparar dues feines.',
        },
        pagues: {
            nom: 'Pagues en un any',
            unitat: 'pagues',
            valor: 14,
            que: 'Una cada mes i dues d’extres. Hi ha empreses que ho reparteixen en 12: cada mes arriba més, però no hi ha pagues extres.',
        },
        paga: {
            nom: 'Import de cada paga',
            unitat: '€',
            op: 'quocient',
            de: ['brutAny', 'pagues'],
            que: 'El sou de tot l’any, repartit entre les pagues. Encara és brut: falta treure’n les deduccions.',
        },
        mesosAny: { nom: 'Mesos d’un any', unitat: 'mesos', valor: 12 },
        extres: { nom: 'Pagues extres', unitat: 'pagues', op: 'resta', de: ['pagues', 'mesosAny'] },

        // El que has guanyat aquest mes
        plus: {
            nom: 'Plus de conveni',
            unitat: '€',
            valor: 160,
            que: 'Un complement que el conveni afegeix al salari base. N’hi ha d’altres: per treballar de nit, en festius…',
        },
        salariBase: {
            nom: 'Salari base',
            unitat: '€',
            op: 'resta',
            de: ['paga', 'plus'],
            que: 'El sou que el conveni fixa per a la teva feina. L’empresa te’n pot pagar més, però no menys.',
        },
        meritat: {
            nom: 'Total meritat',
            unitat: '€',
            op: 'suma',
            de: ['salariBase', 'plus'],
            que: 'El sou brut d’aquest mes: tot el que has guanyat, abans de treure’n les deduccions.',
        },

        // Les bases
        totesExtres: { nom: 'Les pagues extres, juntes', unitat: '€', op: 'producte', de: ['extres', 'paga'] },
        prorrata: {
            nom: 'Prorrata de les pagues extres',
            unitat: '€',
            op: 'quocient',
            de: ['totesExtres', 'mesosAny'],
            que: 'Un tros de les pagues extres: les dues, repartides entre 12 mesos. No el cobres ara, però ja en cotitzes.',
        },
        base: {
            nom: 'Base de cotització',
            unitat: '€',
            op: 'suma',
            de: ['meritat', 'prorrata'],
            que: 'El nombre que es fa servir per calcular les cotitzacions. També decideix quant cobraries d’atur o si estiguessis de baixa.',
        },

        // Les deduccions
        ...cotitza('tu', TEVES),
        cotitzacions: {
            nom: 'Total de les aportacions',
            unitat: '€',
            op: 'suma',
            de: ids('tu', TEVES),
            que: 'La suma de les quatre cotitzacions. L’empresa ho envia tot a la Seguretat Social.',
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
            que: 'Els fills que has dit a l’empresa que tens, amb un full que es diu «model 145». Si en tens, et treuen menys IRPF.',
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
            que: 'L’impost sobre el que guanyes. L’empresa l’avança a Hisenda en nom teu, i a la declaració de la renda es mira si has pagat massa o massa poc.',
        },
        deduir: {
            nom: 'Total a deduir',
            unitat: '€',
            op: 'suma',
            de: ['cotitzacions', 'irpf'],
            que: 'Tot el que es treu del sou brut: les cotitzacions i l’IRPF.',
        },
        liquid: {
            nom: 'Líquid total a percebre',
            unitat: '€',
            op: 'resta',
            de: ['meritat', 'deduir'],
            que: 'El sou net: el que t’arriba al banc.',
        },

        // El que hi posa l'empresa
        ...cotitza('empresa', DE_L_EMPRESA),
        aportacio: {
            nom: 'Total de l’aportació de l’empresa',
            unitat: '€',
            op: 'suma',
            de: ids('empresa', DE_L_EMPRESA),
            que: 'Tot el que l’empresa paga a la Seguretat Social per tu. No surt del teu sou: s’hi afegeix.',
        },
        costEmpresa: {
            nom: 'Cost total per a l’empresa',
            unitat: '€',
            op: 'suma',
            de: ['meritat', 'aportacio'],
            que: 'El que li has costat aquest mes a l’empresa: el teu sou brut i les seves cotitzacions.',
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
    const CONSELL = 'Quan et diguin un sou, pregunta si és brut o net i en quantes pagues.';

    const investiga = {
        obre: {
            titol: 'Ha arribat la nòmina',
            text: 'Treballes en un forn i el contracte diu {brutAny} bruts l’any. Als dos papers hi ha més de {nombres} nombres, però en {passos} preguntes sabràs quant t’arriba al banc i on va la resta.',
            accio: 'Investiguem-la',
        },
        preguntes: [
            {
                text: 'Mira el contracte. Quant creus que t’arriba al banc cada mes?',
                vota: ['Uns 1.750 €', 'Uns 1.500 €', 'Uns 1.250 €'],
                mira: 'retribucio',
                perque: 'D’acord. Ara ho buscarem i, al final, tornarem a parlar-ne.',
            },
            {
                text: 'Guanyes {brutAny} l’any. En quantes vegades te’ls paguen?',
                toca: ['pagues'],
                mira: 'retribucio',
                pista: 'No són 12. Mira com es reparteix.',
                perque: 'En {pagues} de {paga}: una cada mes i dues d’extres, al juny i al desembre.',
                blau: ['brutAny', 'paga'],
            },
            {
                text: 'Ara mira la nòmina. Quants diners t’han arribat al banc?',
                toca: ['liquid'],
                mira: 'resum',
                pista: 'És el que queda després de treure les deduccions.',
                perque: 'T’han arribat {liquid}: és el sou net. El brut són {meritat}. La diferència, {deduir}, l’empresa la paga en nom teu a la Seguretat Social i a Hisenda.',
                blau: ['meritat', 'deduir'],
            },
            {
                text: 'I la resta, on va? Troba la línia que paga les baixes per malaltia i les jubilacions.',
                toca: ['tuComunes'],
                mira: 'deduccions',
                pista: 'És la més cara de les quatre primeres.',
                perque: 'Són les «contingències comunes»: {tuComunes}. Amb el que hi posa tothom es paguen les baixes llargues, els permisos per naixement i les jubilacions d’ara.',
            },
            {
                text: 'I quina línia és un impost?',
                toca: ['irpf'],
                mira: 'deduccions',
                pista: 'Són quatre lletres, i no és una cotització.',
                perque: 'L’IRPF: {irpf}. És un avançament. Quan facis la declaració de la renda, si n’has pagat massa, et tornaran el que sobra; si n’has pagat poc, hauràs de posar el que falta.',
                blau: ['pctIrpfSou', 'meritat'],
            },
            {
                text: 'Una companya té el mateix sou, però li treuen menys IRPF. Per què pot ser?',
                tria: ['Perquè té fills', 'Perquè fa més anys que hi treballa', 'Perquè és més jove'],
                mira: 'deduccions',
                pista: 'L’IRPF depèn de dues coses: el que guanyes en tot l’any i la teva família.',
                perque: 'Amb fills, el tant per cent baixa; amb un sou més alt, puja.',
                groc: ['pctIrpfSou'],
            },
            {
                text: 'L’empresa també paga cotitzacions per tu, a més del sou. Quant paga?',
                toca: ['aportacio'],
                mira: 'aportacio',
                pista: 'És la suma de les sis primeres línies.',
                perque: 'Paga {aportacio}. Amb el teu sou brut, aquest mes li has costat {costEmpresa}.',
                blau: ['costEmpresa'],
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'L’IRPF es calcula per trams. Quina gràfica fa l’impost, segons els diners que guanyes?',
                ajuda: 'En un any, cada tros del que guanyes paga:',
                dada: TRAMS_IRPF,
                tria: ['Una línia trencada, sense cap salt', 'Una escala, amb un salt a cada tram', 'Una recta'],
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Compara dues persones: una guanya 20.200 €, i l’altra, un euro més. Quant paga de més, la segona?',
                perque: 'Si et passes d’un tram per un euro, només aquell euro paga el tant per cent nou. Per això, ningú no hi perd diners quan li apugen el sou.',
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 2,
                text: 'Amb una base de {baseIrpf}, l’últim euro paga un 30 % d’IRPF. Quin tant per cent pagues de tota la base?',
                ajuda: 'La base és el que guanyes en un any, menys les cotitzacions i algunes reduccions. Cada tros paga:',
                dada: TRAMS_IRPF,
                escriu: m => m.valor('pctMitja'),
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Quants euros cauen a cada tram? Calcula què paga cada tros i suma-ho tot.',
                perque: 'Un {resposta}. El 30 % només el paguen els 4.800 € que passen de 20.200. Si algú et diu que paga un 30 %, demana-li si és de tot o de l’últim euro.',
                formula: ['12.450 · 0,19 + 7.750 · 0,24 + 4.800 · 0,30 = 5.665,50', '{5.665,50}/{25.000} = 0,227'],
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 2,
                text: `Aquest mes, l’empresa et paga un plus de ${PLUS} € bruts. Quants te n’arribaran al banc?`,
                escriu: m => PLUS * (1 - totesDeduccions(m)),
                unitat: '€',
                mira: 'full1',
                mostra: 'deduccions',
                pista: 'Quins tants per cent es treuen del sou? Mira totes les deduccions.',
                perque: '{resposta}. Els cinc tants per cent es poden sumar, perquè tots es calculen sobre el mateix nombre. En canvi, si es calculessin un darrere l’altre, no es podrien sumar.',
                formula: m =>
                    `${PLUS} · (1 − ${tantPerU(m.valor('tuPct'), 3)} − ${tantPerU(m.valor('pctIrpfSou'), 4)}) = ${dec(PLUS * (1 - totesDeduccions(m)))}`,
                blau: [...TEUS_PCT, 'pctIrpfSou'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Qui decideix quant et treuen d’IRPF cada mes?',
                tria: [
                    'La llei diu com es calcula, i l’empresa fa el compte',
                    'L’empresa, segons el que li va bé',
                    'El conveni, segons el grup professional',
                ],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'L’IRPF va a parar a Hisenda, i no a l’empresa.',
                perque: 'El compte surt del sou de tot l’any i del que has dit de la teva família al «model 145». Pots demanar que te’n treguin més, però no menys.',
                font: 'Reial decret 439/2007, el reglament de l’IRPF, articles 80 a 88.',
                blau: ['pctIrpfSou'],
            },
            {
                nivell: 3,
                text: 'En tot un any, de cada 100 € que l’empresa paga per la teva feina, quants te n’arriben al banc?',
                ajuda: 'De les pagues extres només se’n treu l’IRPF. Ho pots fer amb un full de càlcul.',
                escriu: m => (100 * m.valor('netAny')) / costAny(m),
                unitat: '€',
                mira: 'tot',
                mostra: 'aportacio',
                pista: 'L’empresa paga el sou de tot l’any i dotze aportacions. A tu t’arriben dotze mesos i dues pagues extres.',
                perque: '{resposta}. La resta són cotitzacions i impostos, que paguen jubilacions, atur, baixes, hospitals, escoles… Quan a les notícies parlen de «cost laboral», no és el teu sou: és tot el que paga l’empresa.',
                formula: m =>
                    `{${m.numero('netAny')}}/{${m.numero('brutAny')} + 12 · ${m.numero('aportacio')}} = ${dec(m.valor('netAny') / costAny(m), 4)}`,
                blau: ['aportacio'],
            },
            {
                nivell: 3,
                text: 'Una d’aquestes tres coses la tindries igualment, encara que no haguessis cotitzat mai. Quina?',
                tria: ['Que t’atengui un metge', 'La prestació d’atur', 'La pensió de jubilació'],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'Hi ha una cotització per a l’atur, i les contingències comunes paguen les jubilacions. I els hospitals, qui els paga?',
                perque: 'La sanitat pública es paga amb els impostos, i hi té dret tothom que viu aquí. En canvi, per cobrar l’atur has d’haver cotitzat 360 dies, i per a la pensió, 15 anys.',
                font: 'Llei 16/2003, de cohesió i qualitat del sistema nacional de salut, article 3.',
                blau: ['tuComunes', 'tuAtur', 'irpf'],
            },
        ],
        final: {
            titol: 'De bruts a nets',
            text: {
                'Uns 1.750 €': `Això és {brutAny} entre 12, sense treure’n res. ${CONSELL}`,
                'Uns 1.500 €': `Això és una paga, però abans de les deduccions. ${CONSELL}`,
                'Uns 1.250 €': `T’hi has acostat molt! ${CONSELL}`,
            },
            apunts,
        },
    };

    const practica = {
        preguntes: [
            {
                falta: 'liquid',
                mira: 'resum',
                pista: 'Resta les deduccions del total meritat.',
            },
            {
                text: 'Quants dies de vacances tens cada any?',
                toca: ['vacances'],
                mira: 'full2',
                pista: 'Busca la paraula «vacances» i un nombre de dies.',
                perque: 'Són 30 dies naturals: també hi compten els dissabtes i els diumenges. En total, una mica més de quatre setmanes.',
            },
            {
                falta: 'irpf',
                mira: 'deduccions',
                pista: m => `Divideix ${m.numero('meritat')} entre 100 i multiplica-ho per ${m.numero('pctIrpfSou')}.`,
            },
            {
                text: `Una altra feina: ${euros(ALTRA_PAGA)} bruts al mes, en 12 pagues. On guanyes més en un any?`,
                tria: ['Al forn', 'A l’altra feina', 'Igual als dos llocs'],
                mira: 'retribucio',
                pista: 'Calcula quant guanyes en un any a l’altra feina.',
                perque: `A l’altra feina, 12 × ${euros(ALTRA_PAGA)} són ${euros(12 * ALTRA_PAGA)}. Al forn guanyes {brutAny}. Per comparar dos sous, mira els bruts de tot l’any.`,
                groc: ['brutAny'],
                blau: ['pagues', 'paga'],
            },
            {
                text: 'Quant de temps dura el període de prova?',
                toca: ['prova'],
                mira: 'full2',
                pista: 'És a la part de la durada, i són uns quants mesos.',
                perque: 'Dos mesos. Mentre dura, tu o l’empresa podeu acabar el contracte qualsevol dia, sense dir per què.',
            },
            {
                falta: 'base',
                mira: 'bases',
                pista: 'Suma les dues línies de dalt.',
                perque: 'Cada mes ja cotitzes per un tros de les pagues extres. Per això, quan n’arriba una, només se’n treu l’IRPF.',
            },
            {
                text: 'Has trobat una altra feina i vols marxar. Quants dies abans has d’avisar?',
                toca: ['preavis'],
                mira: 'full2',
                pista: '«Extinció» vol dir final i, si marxes tu, és una «baixa voluntària».',
                perque: 'Quinze dies. Si marxes sense avisar, l’empresa et pot descomptar els dies que falten.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: `T’apugen el sou un ${PUJA_SOU} %, però els preus pugen un ${dec(PUGEN_PREUS, 1)} %. Quin tant per cent menys podràs comprar?`,
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: () => 100 * perdut,
                unitat: '%',
                decimals: 1,
                mira: 'full2',
                mostra: 'retribucio',
                pista: 'El que pots comprar és el sou dividit entre els preus. Per quin nombre es multiplica cada un?',
                perque: m =>
                    `Un {resposta}. Per no perdre-hi res, el sou hauria de pujar tant com els preus. Amb {brutAny}, la diferència són uns ${Format.numero((m.valor('brutAny') * (PUGEN_PREUS - PUJA_SOU)) / 100, {})} € bruts cada any.`,
                formula: `1 − {${dec(1 + PUJA_SOU / 100)}}/{${dec(1 + PUGEN_PREUS / 100, 3)}} = ${dec(perdut, 3)}`,
                blau: ['brutAny'],
            },
            {
                nivell: 2,
                text: `Quants diners bruts guanyaràs en tota la vida, si treballes ${ANYS_FEINA} anys i cada any t’apugen el sou un ${CADA_ANY} %?`,
                escriu: totaLaVida,
                unitat: '€',
                decimals: 0,
                marge: 100,
                mira: 'full2',
                mostra: 'retribucio',
                pista: `Els sous de cada any fan una progressió geomètrica. Suma’n els ${ANYS_FEINA} primers termes.`,
                perque: m =>
                    `{resposta}: més d’un milió! Però si els preus també pugen un ${CADA_ANY} % cada any, amb tots aquests diners podràs comprar el que avui val ${Format.numero(ANYS_FEINA * m.valor('brutAny'), {})} €.`,
                formula: m => `${m.numero('brutAny')} · {1,02^{40} − 1}/{0,02}`,
                blau: ['brutAny'],
            },
            {
                nivell: 2,
                text: `El salari mínim era de ${dec(MINIM.abans)} € al mes el 2018, i de ${Format.numero(MINIM.ara, {})} € el 2026. Quin tant per cent s’ha apujat cada any, de mitjana?`,
                ajuda: 'Amb un decimal. Toca el paper per acostar-t’hi.',
                escriu: () => 100 * pujaMinim,
                unitat: '%',
                decimals: 1,
                mira: 'full1',
                mostra: 'meritacions',
                pista: 'Cada any, el salari es multiplica pel mateix nombre. Quantes vegades, del 2018 al 2026?',
                perque: `Un {resposta} cada any, que en ${MINIM.anys} anys fa un ${dec(100 * (MINIM.ara / MINIM.abans - 1), 1)} %. El teu salari base és de {salariBase}: només una mica més que el mínim.`,
                formula: `({${Format.numero(MINIM.ara, {})}}/{${dec(MINIM.abans)}})^{1/${MINIM.anys}} − 1 = ${dec(pujaMinim, 3)}`,
                blau: ['salariBase'],
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Una amiga només ha treballat dos mesos, a l’estiu. Va guanyar 3.000 € i li van treure un 2 % d’IRPF. Com pot recuperar aquests diners?',
                tria: ['Presentant la declaració de la renda', 'Demanant-los a l’empresa', 'No els pot recuperar'],
                mira: 'tot',
                mostra: 'deduccions',
                pista: 'L’IRPF és un avançament. Quan es mira si has pagat massa o massa poc?',
                perque: 'Amb 3.000 € l’any no és obligatori fer-la, però si no la presenta, Hisenda no li tornarà els 60 €. En els contractes de menys d’un any, el 2 % és el mínim que es treu.',
                font: 'Llei 35/2006, de l’IRPF, articles 96 i 103.',
                blau: ['irpf'],
            },
            {
                nivell: 3,
                text: `Vols llogar un pis de ${LLOGUER} € al mes. Quin tant per cent del sou net de tot l’any se n’aniria en el lloguer?`,
                ajuda: 'De les pagues extres només se’n treu l’IRPF. Ho pots fer amb un full de càlcul.',
                escriu: m => (100 * 12 * LLOGUER) / m.valor('netAny'),
                unitat: '%',
                decimals: 1,
                mira: 'tot',
                mostra: ['meritacions', 'resum'],
                pista: 'Compta quant t’arriba en un any: dotze mesos i dues pagues extres.',
                perque: 'Un {resposta}. La llei de l’habitatge diu que una zona és «tensionada» quan el lloguer o la hipoteca, la llum, l’aigua i el gas s’emporten, de mitjana, més del 30 % dels ingressos.',
                formula: m =>
                    `{12 · ${LLOGUER}}/{12 · ${m.numero('liquid')} + 2 · ${m.numero('extraNeta')}} = ${dec((12 * LLOGUER) / m.valor('netAny'), 3)}`,
                font: 'Llei 12/2023, pel dret a l’habitatge, article 18.',
                blau: ['meritat', 'liquid'],
            },
            {
                nivell: 3,
                text: 'Fa 14 mesos que hi treballes, i l’empresa tanca. Quants diners cobraràs d’atur, en total?',
                ajuda: `Cada mes és el ${ATUR.pct} % de la base de cotització. Quants dies en cobres depèn dels que has cotitzat:`,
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
                pista: 'Catorze mesos són uns 420 dies. La base de cotització és a la nòmina, i no és el sou.',
                perque: m =>
                    `{resposta}: quatre mesos de ${Format.numero((ATUR.pct * m.valor('base')) / 100, {})} €. L’has de demanar en els 15 dies feiners després de quedar-te sense feina. Si no, en perds dies.`,
                formula: m => `4 · ${dec(ATUR.pct / 100)} · ${m.numero('base')}`,
                font: 'Reial decret legislatiu 8/2015, la llei general de la Seguretat Social, articles 268 a 270.',
                blau: ['base'],
            },
        ],
        final: {
            titol: '{encerts} de {total} a la primera',
            text: 'Quan tinguis una nòmina, compara el total meritat amb el que diu el contracte. I guarda-les: si et falten diners, tens un any per reclamar-los.',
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
                text: 'T’apugen el sou a 22.000 €. Un amic diu que cobraràs menys, per culpa de l’IRPF. Té raó?',
                ajuda: 'Apuja el sou i mira què t’arriba. És la mateixa nòmina, passada a net.',
                mou: mouSou,
                fet: m => m.valor('brutAny') >= 22000,
                fins: 22000,
                resultats: [netMes],
                mira: 'cadaMes',
                perque: 'No: t’arriben {liquid} en comptes de {abans}. L’IRPF puja, però només s’emporta una part de l’augment.',
            },
            {
                text: 'Quant hauries de guanyar perquè t’arribessin 1.500 € nets cada mes?',
                mou: mouSou,
                fet: m => m.valor('liquid') >= 1500,
                fins: 27500,
                resultats: [netMes],
                mira: 'cadaMes',
                perque: 'Fan falta uns {brutAny} bruts l’any. Com més guanyes, més alt és el tant per cent d’IRPF: ara és d’un {pctIrpfSou}.',
            },
            {
                text: 'La teva companya cobra el mateix que tu i té un fill. Quant li arriba cada mes?',
                mou: {
                    nom: 'Quants en té',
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
                perque: 'Li arriben {liquid} i a tu, {abans}: el seu IRPF és d’un {pctIrpfSou}. Si tens un fill, digues-ho a l’empresa.',
            },
            {
                text: 'Et proposen el mateix sou, però en 12 pagues. Guanyaries més?',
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
                perque: 'Cada mes, {liquid} en comptes de {abans}, però sense pagues extres. En un any, és el mateix.',
            },

            // ── Batxillerat ────────────────────────────────────────────────
            {
                nivell: 2,
                text: 'Amb una base de {baseIrpf}, l’IRPF s’emporta un {pctMitja}. Amb quina base se n’emportaria una quarta part?',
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
                perque: 'Amb {baseIrpf}. L’últim euro ja en paga un {pctUltim}, però els primers en continuen pagant un 19 %. Per això, el tant per cent de tota la base sempre va per sota del de l’últim euro.',
            },
            {
                nivell: 2,
                text: `Vols treballar menys hores per estudiar, però necessites ${Format.numero(CAL_NET, {})} € nets cada mes. Quantes hores has de fer cada setmana, com a mínim?`,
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
                perque: 'Amb 34 hores, {liquid}. Treballes un 15 % menys, però el net només baixa un 9 %, perquè l’IRPF també baixa: ara és d’un {pctIrpfSou}.',
            },

            // ── Universitat ────────────────────────────────────────────────
            {
                nivell: 3,
                text: 'Els preus pujaran un {inflacio}. A quant ha de pujar el sou brut perquè, amb el net, puguis comprar el mateix que ara?',
                mou: { ...mouSou, min: 20000, max: 24000, pas: 100 },
                fet: primerCop('brutAny', -100, m => m.valor('netReal') >= m.valor('netAra')),
                fins: 22200,
                resultats: [{ id: 'netReal', nom: 'Podràs comprar' }],
                mira: 'corbaReal',
                perque: 'A {brutAny}: un 5,7 % més, i no un 3,4 %, perquè amb un sou més alt l’IRPF s’emporta una part més gran. Si els trams no s’actualitzen, la inflació et fa pagar més impostos.',
            },
            {
                nivell: 3,
                text: 'Vols guardar {entrada} en 10 anys per a l’entrada d’un pis. El banc et dona un {rendiment} l’any. Quin tant per cent del sou net has de guardar cada mes?',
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
                perque: 'Un {pctEstalvi}: {estalviMes} cada mes. De tot el que tindràs, els interessos no en fan ni una desena part. Si a més has de pagar un lloguer, és molt difícil.',
            },
        ],
        final: {
            titol: 'Ja saps què mou el sou net',
            text: 'El sou i els fills canvien el que t’arriba en un any. Les pagues, només quan t’arriba.',
        },
    };

    return { nom: 'La nòmina', grup: 'banc', nodes, investiga, practica, prova };
})();
