/**
 * ============================================================================
 * PROJECTE: comptabilitat (Step Quiz, vanilla JS)
 * FITXER: js/documents/nomina.js
 * ROL: La nòmina d'algú que treballa en un forn i cobra 21.000 € bruts l'any en 14 pagues:
 *      el que ha guanyat aquest mes, el que se n'ha tret, el que li ha arribat al banc i el
 *      que ha costat a l'empresa. L'empresa i la persona són inventades; els tipus de
 *      cotització i l'IRPF són els de debò del 2026 (contracte indefinit, comerç de pa).
 *      La base de cotització té un màxim de 5.101,20 € al mes: aquí no s'hi arriba.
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
    };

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
        ],
        final: {
            titol: 'Ja saps què mou el sou net',
            text: 'El sou i els fills canvien el que t’arriba en un any. Les pagues, només quan t’arriba.',
        },
    };

    return { nom: 'La nòmina', grup: 'banc', nodes, investiga, practica, prova };
})();
