# CLAUDE.md — comptabilitat

<!-- regles-comunes:inici -->
## Regles comunes de Step Quiz

*Aquest bloc és igual a tots els repositoris de `step-quiz`. Les regles específiques d'aquest
repositori, si n'hi ha més avall, manen sobre aquestes quan diuen una altra cosa.*

- **Llengua.** Parla amb l'usuari en català. Tot el que veu l'alumnat, també en català.
- **L'usuari.** David, llicenciat en Matemàtiques i professor d'ESO i Batxillerat a Catalunya.
  Programa en C i dissenya algorismes; d'HTML, CSS, JS, Git, GitHub, Codespaces i LaTeX en sap
  el que cal per fer-los servir, no més. Quan hagi de fer alguna cosa (pull, push, commit, pujar
  un ZIP, compilar…), dona-li els passos numerats, amb les ordres o els textos per copiar i
  enganxar, i explica què fa cada pas.
- **ZIP.** Els ZIP que lliuris, l'usuari els puja a `_uploads/` (GitHub → `_uploads/` →
  *Add file* → *Upload files*), i el workflow `unzip-upload.yml` els descomprimeix a l'arrel i en
  fa commit. Per tant, les rutes de dins del ZIP comencen a l'arrel del repositori (`js/app.js`,
  no `projecte/js/app.js`): cap carpeta que ho contingui tot. El que hi hagi a `.github/` s'ignora;
  els workflows es canvien des del web de GitHub.
- **Publicació.** Els webs es publiquen amb Cloudflare Pages a cada commit de `main`. Cap missatge
  de commit pot portar `[skip ci]`, `[ci skip]` ni `[cf-pages-skip]`, tampoc els dels workflows
  que desen fitxers generats: Cloudflare no publicaria aquell commit.
- **Webs estàtiques.** HTML, CSS i JavaScript sense compilació ni servidor, si aquest repositori
  no diu el contrari. Cap dada personal de l'alumnat en un repositori públic.
- **Documentació.** Si canvies el comportament, posa al dia el README i els documents que el
  descriuen en el mateix commit. Si el codi i un document no coincideixen, el que s'ha
  d'arreglar és el document.
- **Proves.** Abans de lliurar res, passa les proves del repositori i digues-ne el resultat.
<!-- regles-comunes:fi -->

## This repository (English from here on: written for an AI starting cold)

**Comptes clars** — static web that teaches ESO/Batxillerat pupils (and adults) to read utility bills, payslips and bank
offers. Repo `step-quiz/comptabilitat`, host `comptabilitat.step-quiz.net` (Cloudflare Pages, connected by David). Until
2026-12-24 it lived in the repo `step-quiz/factures` (host `factures.step-quiz.net`): David made this one new, with the whole history, and
the old one is no longer used: never push there. Visible title:
«Comptes clars». Documents so far: shopping and home (`tiquet`: a supermarket receipt and that week's leaflet of offers; the bills
`llum`, `aigua`, `gas`), work and bank (`nomina`: a payslip and the first page of the contract; `prestec`, `hipoteca`: two offers each)
and debts (`rapid`: a 30-day quick loan and «pay in 3», for the same phone; `targeta`: the statement of a revolving credit card;
`refinancament`: joining three debts). **Invented names** (2026-12-26: David found the first ones «absolutament ridículs i infantilitzants»): the lenders are the
eight winds (Banc Mestral, Banc Garbí, Banc Llevant, Banc Tramuntana, Xaloc, Gregal Pay, Ponent, Crèdit Migjorn) and the utilities carry the name of the village (Electra
Vilaexemple, Aigües de Vilaexemple, Gas Vilaexemple). No «caixa»: only two savings banks are left (Ontinyent and Pollença). The supermarket and the bakery keep theirs («La Nevera
Plena», «El Pa de Cada Dia») because a real shop could be called so. David works step by step, human in the loop: one step per
delivery, shown first in his artifact, merged to `main` only after his OK; questions through the multiple-choice dialog.

**Core idea 1: a bill is a small graph of numbers.** Each number is declared **once** (`nodes`); value, explanation, column
sum, highlighting, questions and simulator are all derived from that declaration.

**Core idea 2** (David, 2026-12-23): **never start from a clean table**, it does not look like reality. Everything happens on a
near-photograph of the bill as it arrives at home, noise and small print included. The clean copy («passada a net») is only
used where numbers move («I si…?»): printed paper does not change.

**Core idea 3** (David, 2026-12-23, after using the first public version for two minutes): **one thing to do per screen**. He got lost
among tabs, dots, a draggable photo, «Tot el full», clickable boxes next to dead ones and links inside explanations. So:

1. One choice at a time. The **menu** only asks which paper: ten names in three groups (shopping and home, work and bank, debts and cards) on the **left** and, on the
   right, «Escull una activitat» with an arrow; a **click** (never mouse over: David, 2026-12-24) shows the photo of that paper and the button «Començar». Then the **cover** of the paper: the whole photo, one yellow button («Investiguem-la») and, small, the other activities.
   Until 2026-12-24 the menu had the four activities of every paper, 40 equal buttons in green, yellow and red: «sembla un estampat nadalenc d'un jersei»,
   «blocking», «overwhelming» (David). So: **no grids of repeated buttons, at most one yellow button per screen, no red next to the green board**.
2. Inside an activity there is one way out (back to the cover) and one thing to do: answer, or go on (`Següent`). «No ho sé» is discreet.
   Leaving halfway is safe: the activity resumes where it was. No links inside explanations, ever.
3. A title that looks like a question **is** a question. Nothing looks clickable unless it is: near, **every** printed line of the lit
   zone can be tapped and the rest is dimmed and dead.
4. The photo cannot be lost: no dragging. Wheel or pinch = look from afar where you are; any tap = back to the same place.
5. The page never scrolls (100dvh); credits only in the menu.
6. No number without its name: a calculation is a column with a name next to each operand (`Comptes`), and everything needed to
   follow it is on screen at that moment (tested).

**How to write** (same feedback): no obvious or paternalistic advice («comprova que hi hagi prou diners»); explain every unfamiliar term
and say whether to worry («Mandat SEPA»); realistic examples (nobody is away on holiday for a whole month: an empty flat); no
generic sentence where it does not apply; never a rule that is approved but not in force yet as if it already were (David, 2026-12-24: «encara no hem arribat al febrer del
2027»): give the date, in words that will still be true afterwards; ≤ 40 words. Buttons and instructions in 2nd person singular.
**No exercise in disguise** (David, 2026-12-26, about lines and slopes for the offers of a supermarket: «No és realista […] ningú hi pensa en aquests termes»): a question must be one that
somebody with that paper in the hand would really ask, and its text gives the reason («No vols pagar més de 60 €», «Hi ha sequera», «Et diuen que…»).

**His voice** (2026-12-27). He rewrote the ten covers on the site («jo sóc humà i conec molt millor que tu els meus alumnes. Tu has d'aprendre del meu estil») and answered four
doubts; every other text of the board was rewritten that day with what follows. Write any new text like this, and learn from `investiga.obre` of each paper, which is his own wording (I only
replaced the counts of numbers and questions that were left):

- **Whole sentences**: subject, verb and complement, one idea each. No telegraphic fragments, no noun phrase standing for a sentence, nothing that only makes sense with the title.
  «Al gener: 281 kWh.» → «Vas gastar més llum al gener: 281 kWh.»
- **Repeat the noun** instead of a weak pronoun or an article alone: «la quota del Banc Llevant», not «la del Llevant»; «l'oferta del cafè», not «la del cafè».
- **The situation first, then the consequence**, linked: «Per tant», «Per això», «perquè», «En canvi». «En primer lloc, … Després, …» for steps. A comma before the second half if it helps to breathe. Only for a real
  consequence or contrast: «Per tant» and «En canvi» are each in one text of twenty, as in his own texts, and never in several answers in a row.
- **Say what for.** The explanation of a printed line starts with «És…», «Són…», «Aquí diu…», «Aquí pots veure…», «Vol dir que…» or «Truca a aquest telèfon si…».
- **Everyday words**: «un munt de», «el que toca», «et surt més a compte», «van a parar», «de veritat» (not «de debò»), «en lloc de» (not «en comptes de»).
- **«Tu» all the time**; «nosaltres» only to present what comes («T'ensenyarem…», «Et mostrarem…»), never to do something together.
- **No trace of an exam**: no count of numbers or questions («90 nombres», «6 preguntes»), no score at the end. Reassure only with a reason («No et preocupis, perquè…»).
- **When it does not fit** in 40 words: the main idea, well explained, and the secondary detail goes away (his choice).
- **Hints say what to do** («Busca la línia que…», «Multiplica…»), never a riddle (his choice).
- **The same voice at the three levels** (his choice): university is not drier.
- Short on purpose, and not rewritten: options, block titles, names of numbers, `mou.nom`, `resultats.nom`, `font`. What is printed on the papers keeps its official vocabulary.
- **Fixed wording**, the same everywhere: `ajuda` «Escriu un decimal. Pots tocar el paper per acostar-t'hi.», «Pots fer servir un full de càlcul.», «Compta també…»; `perque` of a vote «Al final sabràs… Abans, però, et
  mostrarem…»; first slider «Aquesta és la mateixa factura, passada a net. Aquí pots canviar els nombres, i veuràs com canvia el total.»; «Imagina't que…» for what is not true; «la i, que és el TIN
  dividit entre 12»; asterisks «L'asterisc de l'anunci et porta fins aquí. Aquí hi ha el que l'anunci no diu amb lletres grosses: …»; codes «Aquest codi és de mostra, i no et porta enlloc.»
- In a question with options, the right one is printed in bold before `perque`: `perque` adds the reason and does not repeat it.

### Hard constraints (same as compas/peces)

- Classic scripts, works from `file://`; no ES modules, `fetch`, network, `Math.random`, `innerHTML`, inline
  script/style or `style` attributes (CSP in `_headers`; its `frame-ancestors` lets `https://step-quiz.net` show the site inside the
  teachers' tour, `tour.html` of the `operacions` repo). SVG geometry uses presentation attributes; the camera uses
  `Element.animate()`, which writes no `style`.
- Each JS file defines **one global constant** via an IIFE (`const Model = (() => {…})()`); later scripts see it. Order
  is fixed in `index.html`: `js/motor` → `js/documents` → `js/ui`. No UMD wrapper: `tests/carrega.js` runs the
  non-UI scripts in one `vm` context.
- Colours only in `css/tokens.css`, declared once with `light-dark()` (the printed bill has fixed ink colours). No personal data.
- Formatting: `.prettierrc.json` (copy of compas).

### Files

| File | Role |
|---|---|
| `js/motor/format.js` | `Format`: Catalan number formatting, decimal-safe rounding, parsing pupil input (`1.234,5`, `8.80`) |
| `js/motor/operacions.js` | `Operacions[op] = {calcula, signe?}`: producte, suma, resta, quocient, percentatge, proporcio, apuja (x + p %); offers: lots (how many whole lots of k in n units); blocks: finsA, entre, mesDe, ampliat; percentages: apuja and descompta (`vegades` times), taxesJuntes, variacio, rebaixa, taxaMitjana, vegadesFinsA (how many times until it
reaches an amount); mitjanaPonderada, recta; loans: interessosMes, quota (French system), capitalDe (its inverse), queda (outstanding debt, by formula), deutePendent (the same month by month and in cents, as printed), valorAvui (present value of everything one will pay), estalviat (the same, backwards: what one saves), real (interest net of inflation), tae and taeAmbDespeses (bisection; several stages of instalments), taeDeCop (one repayment after n days), taeDelTin; cards: deuteNou (this month's balance), mesosFinsAcabar and totalFinsAcabar (paying off with a fixed instalment, month by month and in cents; `Infinity` if it never ends), quedaria (balance after n months, never negative); payslips: retencio, escala, ultimEuro. `signe` may be a list, one per operand. Without `signe` the calculation is not shown |
| `js/motor/irpf.js` | `Irpf.retencio(brut, cotitzat, fills)`: the income tax rate a company withholds from a wage; `quota(base)`, the scale; `ultimEuro(base)`, the marginal rate. The only file with the figures of the tax (2026); loaded before `operacions.js` |
| `js/motor/model.js` | `Model.crea(nodes, dades)` → immutable `{valor, text, numero, origen, amb}`; memoised DFS; **every op result is rounded to its unit's decimals** (as real bills do) and used rounded downstream |
| `js/motor/linia.js` | `Linia`: what a printed line says, without drawing it: numbers in it, the one it explains (the only one, or the one its option `nombre` says), name, explanation. Shared by the screen and the tests |
| `js/motor/preguntes.js` | `Preguntes.crea(llista, model, des)`: round state machine, 2 attempts, `rendeix()` («No ho sé»), ±1 last-decimal tolerance (integers: exact). `des`: first question (1-based). `NIVELLS`, `nivellDe(p)`, `delNivell(llista, n)`, `nivellsDe(document)`: the levels, which accumulate; a paper may lack one |
| `js/motor/adreca.js` | `Adreca.llegeix(search, hash)` and `escriu({ id, pantalla, nivell, pregunta })`: `#prestec` (cover), `#prestec-investiga?nivell=2&pregunta=5`, `#prestec-enllac`. The parameters are also read from the search part, as in the repo `operacions`. `revisa(search)`: `?frases=1`, see «Reviewing the texts» |
| `js/documents/documents.js` | `Documents` registry and what the bills share, written once: `COMUNES` (explanations of common lines), `Impres` (common zones), `quotaMensual`, `lecturesDelComptador`, `ultimAny` (two-monthly chart), `PartsDelTotal`, `perCada`, `opera` (a node that comes from others), `tantPerU`, `primerCop` (the `fet` of a
slider: true here and not one step back), `filaDe` |
| `js/documents/credits.js` | `Credits`: what the papers of lenders share, written once: `nodes` of a loan with equal instalments, the formulas with letters (`QUOTA`, `DEUTE`, `LLETRES`), `llei(article)` (how the act of
2011 is cited, now that another one replaces it), the official forms (`consum`, or its boxes one by one: `EUROPEU`, `prestador`, `drets`, `quadre`, `signatura`) and the sheet of an offer (`full`) |
| `js/documents/<id>.js` | one document, data only: numbers, questions, clean copy |
| `js/documents/<id>-paper.js` | its realistic paper and the explanation of each line: `Documents.<id>.paper = model => data`, so that even the noise follows the numbers |
| `js/ui/dom.js` | `el`, `svg`, `boto`, `enganxa` (a number is never parted from its unit; applied to every text), `omplePlantilla` (`{id}` → whatever), `ambValors` (`{id}` → `<b>`) |
| `js/ui/nombres.js` | the numbers of a paper: write, highlight, hide one |
| `js/ui/full.js`, `grafics.js` | the clean copy: tables and charts (`barres`, also negative ones, `ara` = the bar of the present, the last one by default; `esglaons`, `parts`; `corbes`: numbers as a function of another one, recomputing the model at every step, with the measurements they come from, if any) |
| `js/ui/soroll.js` | decorative drawings of a real bill: barcode, QR (encodes nothing), colour strip, A–G labels, waves, advert drawings (symbols of `index.html`) |
| `js/ui/foto.js` | the photograph: scene + camera `{x, y, gir, k}`; `sencers(fulls)`, `aProp({cara, lloc, fila})`; reports wheel and pinch |
| `js/ui/paper.js` | the realistic papers: `mira(on, clares?)`, `marca`, `amaga`, `escolta(fes, allunya?)`. Knows what is lit and what can be tapped |
| `js/ui/marc.js` | the frame of every screen of a paper: way back, progress, paper, board, buttons |
| `js/ui/comptes.js` | tables on the board: a number's calculation in a column; notes of two papers side by side |
| `js/ui/formula.js` | formulas on the board, a tiny TeX: `{a}/{b}`, `^{…}`, `_{…}`; single letters in italics; `role="math"` |
| `js/ui/explora.js` | looking at a paper freely: far, tap a zone; near, tap another one or go back («Tot el paper», wheel, pinch, Escape). Shared by `explica.js` and by the questions above ESO |
| `js/ui/respostes.js` | one way of answering per question type: tap, write, choose, move a slider |
| `js/ui/ronda.js` | flow of `investiga`, `practica` and `prova`: question → explanation → … → end |
| `js/ui/explica.js` | «Què és cada cosa?»: far, tap a zone; near, tap a line |
| `js/ui/portada.js` | the cover of a paper: `investiga.obre`, the activities and, if the paper has them, the levels |
| `js/ui/enllac.js` | «Enllaç per a la classe»: activity, level and first question → link to copy. Address of the site: `<link rel="canonical">` |
| `js/ui/menu.js`, `app.js` | the menu; which screen belongs to each address |
| `css/` | `tokens` (colours), `pagina` (base, layout), `menu` (menu, cover, class link), `pissarra` (board), `nombres`, `full` (clean copy), `foto`, `paper` (what all printed papers share), `empreses` (how each company prints; one brand colour per company in `tokens.css`, `.de-<marca>`, shades with `color-mix`) |
| `img/taula.webp`, `img/compra.webp`, `img/fusta.webp` | rendered table with two **blank** folded sheets; the same table with a blank till receipt and a leaflet on a paper bag; empty table (background of the clean copy) |
| `vendor/fonts/tiquet.woff2` | the letter of the till: Inconsolata (OFL), narrower, without the slash of the zero, 144 glyphs, 7 KB. Only downloaded by `tiquet`. Made with `tools/lletra/tiquet.py`: add any missing character there |
| `vendor/frases-web.js`, `tools/frases.js` | the review of the texts on the site itself, and where each changed sentence is in the code. See «Reviewing the texts» |
| `tools/foto/` | generator of the photographs (own C wood texture + Blender/Cycles through `bpy`): `sh tools/foto/fes.sh` |
| `tools/versio.py` | refreshes the `?v=` hashes of `index.html`; run it after editing any CSS or JS (the tests check it) |
| `.github/workflows/` | `tests`, `unzip-upload`, `comuns`: copies of compas |

### How the photograph works

The image has no text. `.escena` is the scene at natural size (560 × 540 mm at 96 dpi); the two `.cara` are live HTML
placed exactly on the blank sheets (position, size and rotation in `css/foto.css` = `FULLS` in `tools/foto/geometria.py`; a test
compares them). There are two scenes, and `paper.foto` says which: `taula` (default: two A4 sheets out of an envelope) and `compra` (a
receipt of 80 × 297 mm and an A4 leaflet). So numbers stay sharp at any zoom, are tappable and can change per pupil. The camera is one CSS transform
animated on `.escena`; near, it straightens the sheet and never shows anything outside the image. The table is much taller than the
sheets so that both fit on nearly square screens; in the stacked layout the far view («`.tot`») keeps 3:2 and shrinks if the board needs
room, so that no window shape crops the sheets. All zones are half a sheet wide (or a whole receipt) so that they are readable on a
360 px phone, and detail lines are 24 px high (tap target; 21 on the receipt, which is always seen larger).

What is lit is a list of zones of one sheet: the detail of a bill is several zones printed as one (`estil: 'detall'`), so a question can
light only the three or four lines it needs. On a phone the board grows when there is something to explain and the camera
re-frames: the lit zones must fit at scale ≥ 0.9; otherwise the marked lines are centred.

`@media print` drops the photo and prints the bill on two A4 sheets, to hand out in class. The receipt is printed at its real size, in the
middle of the sheet, with room at both sides for the calculations.

### Document schema

```
nom, grup: menu heading; 'casa', 'banc' or 'deutes', the three groups of the menu (the order is that of the scripts in index.html)
nodes:     id → { nom, que?, unitat, decimals? } + ( { valor } | { op, de: [ids] } )      que: only if some line shows it
paper:     model => { descripcio, foto?, cares: [ { nom, marca, estil?, franges: [ band: [ column: [ zone ] ] ] } ] }   two sheets
           nom: what the sheet is called, for the button «Mira el contracte» (phones show one sheet at a time): with its article, or the name of a company («Mira Xaloc»)
           estil: 'oferta' = an official form (boxes), 'nomina' = a payslip, 'contracte' = a contract (a legal sentence and, below, filled-in
           blanks), 'extracte' = a card statement, 'tiquet' = a till receipt, 'fullet' = a leaflet; without it, only the look of its company
           zone: { id, titol?, nom?, estil? (CSS class; default id), que, cal?, cos: [ text | { tipus, … } ] }
           tipus: files|taula|text|marca|barres|esglaons|tires|codi|qr|escales|ones|dibuix
           line (files, taula): [ label, value…, { id?, nom?, que?, cal?, classe?, nombre? } ]; without `que`, that of its number; with several
           numbers, `nombre` says which one the line explains.
           All the lines of a zone have an explanation, or none (then the zone is tapped whole). Tested.
           cal: 'sempre' (always look at it) | 'gestions' (only for paperwork) | 'no' (skip it) | '' ; a line inherits its zone's
           texts: {id} = number, {id:6} = same with six decimals, {id:sol} = without its unit (these two, only in what is printed; `que` admits {id})
investiga: { obre: { titol, text, accio }, preguntes, final: { titol, text | { [vote]: text }, apunts? } }
practica:  { preguntes, final }
prova:     { nom, capcalera, full: [ blocks of the clean copy: taula | barres | parts | esglaons, id? ], preguntes, final }
question:  { text, mira, pista, perque, ajuda?, groc?, blau?, apunts? } + one of
           toca: [ids]            tap a line that has any of them. mira 'full1'|'full2' = first find the zone (no penalty)
           falta: id              the number is erased («?») and has to be calculated
           escriu: m => x, unitat?, decimals?, marge?   a number that is not on the paper. marge: how far the answer may be, when it depends on
                                  how one rounds on the way (else, one unit of the last decimal; integers, exact)
           tria: [good, bad, bad] (or m => [...]); the UI sorts them
           vota: [options]        an opinion; `final.text` answers it at the end
           mou: { nom, unitat, min, max, pas, inici(m), canvia(x, m) → data, punt? }, fet(m, inicial), fins (a solution), resultats: [{ id, nom }]
                                  punt: the slider changes nothing, it only picks a point of a curve (then there is no «abans»)
           mira: zone id | [zone ids of the same sheet] | 'full1' | 'full2' | 'tot'; in `prova`, id of a block
           pista must never contain the answer (tested). perque may use {id}, {resposta}, {abans}; with `escriu` it must say the answer
           text, ajuda, pista and perque may also be m => text.
           nivell: 2 | 3          Batxillerat, university (none: ESO). In each list, sorted by level. Only for these:
             mira: 'full1' | 'full2' | 'tot', what can be looked at: nothing gives away where the answer is
             mostra: zone id (or several of the same column), shown once it is answered. Only half-width zones: a full-width one cannot be read on a phone
             dada?: a formula given with the question, or a small table { columnes?, files }; formula?: the one of the explanation (or a list); both may be m => …
             blau: compulsory with `escriu` (it may be []): what the answer comes from, visible in `mostra` (numbers, or lines by their id)
             font?: the act and article it comes from (university)
block of the clean copy: nivell? as in the questions; corbes: { x: { id, des?, fins, pas, marques }, eix, corbes: [ { id, nom, on } ], punts?, files }
           on: at which x the name of the curve is written: the first curve above it, the second below, on the side where the curve does not cross it. No name on
           the vertical line, neither at the start nor at the answer. The line is not drawn when the number is out of the chart, nor the curve where there
           is no number (a debt that would never end). eix: a line every so many units;
           punts: measurements, [[id of x, id of y]]; files: rows with `corba: 1 | 2`; titles and row names in one line at 390 px
```

### The three levels (David's decisions, 2026-12-24)

ESO (his pupils: 2nd to 4th year), Batxillerat and university. **All the papers have them since 2026-12-26**: 8 questions per level (investiga 3, practica 3, prova 2), made from the
20 points he approved one by one. The only gap: `tiquet` has no Batxillerat (he said no: «ningú hi pensa en aquests termes»), so its cover and its link offer two levels.
What each one adds:

| Paper | Batxillerat | University |
|---|---|---|
| `tiquet` | – | the previous price of an offer, VAT that weighs more on small wages, prices over the years, data of the loyalty card |
| `llum` | two taxes one after another, the bill as an affine function, weighted mean | who decides each part, a single price or three, green electricity, the discount for low incomes |
| `aigua` | piecewise function, its area, the mean price and its minimum | why blocks, what each price rule does to whom, more people at home, cuts |
| `gas` | comparing two lines, heat and temperature difference, regression line | regulated tariff, a new boiler or a heat pump, the maintenance service, small print |
| `nomina` | tax by brackets, marginal and mean rate, geometric series | what the company pays, tax return, rent, unemployment benefit, inflation and tax |
| `prestec` | logarithms, functions of the loan | what the APR counts, inflation, deciding |
| `hipoteca` | the instalment as a function, limit, logarithms | euríbor of 8 Novembers, insurance offered with the loan, paying in advance, rights before signing |
| `rapid` | exponential against line, second-degree equation, APR | duty to check, price and risk, limits from 25 February 2027, linked credit, defaulters |
| `targeta` | the debt that never falls, geometric sequence, asymptote | usury, silence that misleads, what a stolen card costs, savings or debt |
| `refinancament` | weighted mean, step function and its area, two sums that cross | which debt first, what future money is worth, real companies and fraud |


- **They accumulate**: Batxillerat also does the ESO questions, and university does them all. ESO = read and decide; Batxillerat = the maths of
  the 1st and 2nd year (percentages one after another, sequences, logarithms, functions and their graphs); university = small print, law, time and
  money, deciding.
- «Universitat» is **not** engineering: it may be a graduate in Philosophy, Catalan philology or History. **Never ask for a program**; at most,
  a spreadsheet with one row per month.
- For everybody, only the four ways of answering that exist (tap, choose, write a number, move a slider): **no formulas to type, no CSV**.
- The same photo: at ESO the zone is lit; above, the paper is looked at freely (`Explora`) and the zone is shown after answering.
- Everybody gets the hint after the first mistake.
- After answering: Batxillerat, the formula with letters and the graph if there is one; university, also a short argument and the act it comes from.
- The level is chosen **before starting**, on the cover, or comes in the link of the teacher (`?nivell=2`, as in his repo `operacions`) and then it is
  fixed. Never inside an activity. The link can also start at any question.
- «Què és cada cosa?» has no levels.

**Adding a document** = two files in `js/documents/`, two `<script>` and one logo `<symbol id="i-…">` in `index.html`, its colour in
`tokens.css`, its style in `css/empreses.css`, its key numbers in `ESPERAT` (`tests/documents.test.js`) and, for the questions above ESO, the answers calculated apart in `APART`
(`tests/nivells.test.js`). A new
kind of calculation = one entry in `Operacions`. A new way of answering = one entry in `Preguntes` and one in `Respostes`.

### UI rules

- Three materials: wooden table (photo), paper (the document: **official vocabulary**), green board (plain words, 2nd person
  singular). Four highlighters with fixed meaning: yellow = the number you look at (or move), blue = where it comes from (or what
  changes as a consequence), green = right, pink = wrong; always with text.
- The main button is always at the bottom right; «No ho sé» at the bottom left, so that a double tap never skips an explanation. The button that moves
  the photo in a question («Tot el paper», «Mira el contracte») is in the same place but never yellow: it does not go on.
- Attempt 1 wrong → «Encara no. Has tocat «…».» + hint (a wrong number is still in its box: it is not said again); attempt 2 wrong → the answer. On phones and small laptops
  (≤ 720 px high), as soon as there is a hint or the answer, the question shrinks to the size of the text (`.llegida`) and the wrong option goes away: the room is for what has to
  be read now and for the paper.
- Landscape (≥ 640 px): board on the left, photo on the right, as in the menu (David, 2026-12-24); otherwise the board is below. A phone on its side gives half of its width to the board.
- His sentences are long and must fit: smaller letter on small phones (16 px) and small laptops (a Chromebook leaves about 1366×625 to the page). A cover title of more than 60 letters is a whole
  sentence and is printed smaller. The board may scroll a few px only at 360×640 or on a phone on its side, after a mistake, in the longest questions of Batxillerat.
- Menu: list on the left, chosen paper on the right. Pointing changes nothing; a click chooses and «Començar» goes
  to the cover. Coming back from a paper, it is still chosen. Upright tablet: photo above, the three groups side by side below. Phone (no room for the photo):
  only the list, and each name goes straight to the cover, which has the photo and the button. A low phone on its side: three columns, no photo. It never
  scrolls from 360×640 up. The photo is the live paper seen from afar (`Paper`), not an image. Arrows in the list only where there is no mouse.
- Screen readers: dimmed zones are `aria-hidden`; far views without anything to tap are one image with a description; focus goes to the
  question, then to «Següent».
- The bill is clearly a sample: invented company, zeros in every code (CUPS, IBAN, NIF, phones), `.example` domain, a QR that
  encodes nothing, and «Paper de mostra» printed on both sheets. Do not copy logos, layouts or texts of real companies.

### Reviewing the texts: `?frases=1`

David reviews the sentences **on the site itself** (his choice, 2026-12-26), never as a list in the chat: https://comptabilitat.step-quiz.net/?frases=1. Under each sentence of the
board there is a box to change it; it is saved in his browser. «Copiar les frases» copies `{ frases: 1, web, canvis: [{ id, pagina, original, nou }] }`, which he pastes in the chat.

- `vendor/frases-web.js` is the file of his skill `artifact-revisio`, untouched: `app.js` only loads it with that parameter (`data-auto=".cos"`: every text of the board, one box per
  sentence). `data-sense-frases` marks what is not reviewed: labels, tables, formulas. What is printed on the papers is not reviewed yet either.
- In this mode (`revisa`) every question comes already answered, with its options (the right one first), hint and explanation at once; the last screen shows the endings of all the
  votes, and «Què és cada cosa?», when a zone is tapped, the explanations of all its lines.
- When he pastes the JSON: `node tools/frases.js canvis.json` says in which texts each sentence is and prints the template, with `{id}` where the screen has numbers. His wording is
  final (`nou: ""` = remove the sentence); a sentence that he does not touch is approved. Write it with the `{id}` back in place, look for the same claim elsewhere, run the tests, add to «How
  to write» what the changes teach, and rewrite the sentences not reviewed yet accordingly.

### Facts behind the content (checked 2026-12-23)

- **What real water bills look like**: the Diputació de Barcelona explains a generic one («Com pots estalviar aigua a la llar»):
  company, contract and invoice data, meter readings, two-monthly summary, one-year chart, messages, payment; on the
  second sheet, the itemised breakdown (quantity, price with four decimals, amount, VAT). Blocks are fixed per month but
  printed for two: it warns that people find it hard to know which block they are in.
- **What real loan offers look like**: every lender must hand out the form «Informació normalitzada europea sobre el crèdit
  al consum» before signing: 1 lender, 2 main features (amount, duration, instalments, total owed), 3 costs (TIN, TAE,
  fees, late payment), 4 rights (withdrawal: 14 days; early repayment: fee ≤ 1 %, 0.5 % in the last year), 5 distance
  selling. Looked at the forms of CaixaBank Payments and Cofidis. They follow Ley 16/2011; Real Decreto-ley 44/2026
  replaces it from 25 January 2027 (transposes Directive (EU) 2023/2225; the BOE text itself could not be opened):
  **re-check the form when the date of the offers changes** (they are dated 9 December 2026).
- **What real electricity bills look like**: looked at the samples published by Repsol (4 pages), Endesa (2), Naturgy (3), a
  regulated-market bill of April 2026 explained by OCU, and the Ministry's official template. Common blocks, in this order:
  company, invoice data, summary, payment data, consumption chart (12–14 months + mean), contract/CUPS, itemised breakdown
  (usually **on the second page**), destination of the amount, environmental labels A–G, consumer information with the QR of
  the CNMC comparator, customer service and claims. Prices carry six decimals. Only the regulated tariff (PVPC) has a fixed
  template. OCU: only 11 % of consumers fully understand their bill.
- **Electricity**: tariff 2.0TD; energy periods punta 10–14/18–22, pla 8–10/14–18/22–24, vall 0–8 + weekends + national
  holidays. Excise 5.11269632 % on power + energy + bo social (not on meter rental). VAT 21 % on everything (the cut
  to 10 % of RDL 25/2026 was not triggered in Nov/Dec 2026: re-check when the date of the bill changes). Bo social
  ≈ 0.0247 €/day, meter 0.81 €/month. Company and prices are invented; the shares of tolls and charges (16.4 % and 10.9 %) are
  plausible, not official, and the tests check that even the noise adds up.
- **Water** (Barcelona area, rounded to cents, everything for two months): supply blocks per month 6/9/15/18 m³ at
  0.8229/1.6460/2.5607/3.4140/4.2674 €/m³, service fee 10.58 €/month for a type C dwelling (BOPB 23/2/2026). Cànon:
  1 €/month (3 € if no consumption, hence the slider starts at 1 m³) + blocks 9/15/18 at 0.5232/1.2052/3.6156/4.8208
  (Decret llei 3/2026: bases 0.5232 and 0.6026, the latter × 2, × 6, × 8). From the 4th person, on request, each limit
  grows per person and month: supply +2/+3/+5/+6, cànon +3/+5/+6 m³. VAT 10 % on supply + cànon, not on the waste tax.
  Simplified: flat waste tax (really depends on dwelling and consumption), no sewer tax.
- **Gas** (Oct–Nov 2026): the meter counts m³ and one pays kWh (× conversion factor, ≈ 11–12, slightly different on every bill). VAT 21 % and
  hydrocarbon tax 0.65 €/GJ = 0.00234 €/kWh in both months (RDL 25/2026; its reductions were not triggered). Regulated tariff TUR 2, 1 Oct – 31 Dec
  2026: 8.17 €/month + 0.050428 €/kWh (BOE-A-2026-20389), for < 50,000 kWh/year; free-market prices are much higher (0.085–0.11). Meter ≈ 0.58
  €/month; optional boiler maintenance service 8–14 €/month (a boiler has to be serviced every 2 years, no monthly contract needed). RL.2 = 5,000–15,000
  kWh/year. Compulsory inspection every 5 years by the distributor, announced in writing, charged on the bill, never cash (common scam). 1 °C less
  ≈ 7 % less heating (IDAE); in the model, hot water and cooking (28 m³ in two months, as in summer) do not depend on the temperature. **Re-check the
  taxes and the TUR when the date of the bill changes.** Blocks as in the bill explained by Endesa and the outline of the CNMC.
- **Consumer credit**: mean APR of new loans 7.54 % (Oct 2026, Banco de España). Official terms: «import total del
  crèdit», «import total degut», TIN, TAE. Banks and offers are invented.
- **What the APR counts** (Llei 16/2011, de 24 de juny, de contractes de crèdit al consum): article 6, the cost of an insurance only counts if it
  is compulsory to get the credit (or to get it on those terms); annex I, the equation: the rate at which what one receives equals what one pays,
  brought to the first day, with time in years (`x/12`). In `prestec`, the optional insurance (6.90 €/month) takes the APR from 7.83 % to 10.47 %.
- **Mortgages** (Dec 2026): the form is the FEIN, «Fitxa europea d'informació normalitzada» (Llei 5/2019, annex I): 15 numbered
  sections whose Catalan titles are those of the Catalan edition of the BOE (BOE-A-2019-3814-C); the sheet has 3, 4, 6, 7, 8, 9, 11, 13
  and, joined, 1 and 2. If the rate is variable it must say the instalment with the highest rate of the last 20 years: euríbor 5.393 %,
  July 2008. The bank gives it at least 10 days before signing (14 in Catalonia); the notary explains it for free. The client pays the
  valuation; the bank, notary, registry, agency and stamp duty. Early repayment fee: fixed ≤ 2 % (10 years) then 1.5 %; variable 0.25 %
  (3 years) or 0.15 % (5 years). Late payment: rate + 3 points. Home insurance may be required, but from any company (art. 17).
  Usual maximum: 80 % of the value; purchase tax in Catalonia 10 %. INE, Oct 2026: 177,093 € on average, 3.03 %, 25 years, 64 % fixed.
  Market: fixed 2.80–3.35 %; variable 1.55–2.95 % the first year, then euríbor + 0.45–0.79. **The euríbor values are real** (mean of
  each November, 2019–2026: −0.272, −0.481, −0.487, 2.828, 4.022, 2.506, 2.217, 3.314): the only real figures of the papers.
- **The new consumer credit law** (Real Decreto-ley 44/2026, BOE 25 Nov 2026, validated by Congress on 22 Dec 2026; read in law firms' and press
  summaries, not in the BOE): in force on 25 January 2027. From **25 February 2027**, and until the regulation comes: APR ≤ 22 % for new
  credit; for purchases ≤ 1,500 € paid in under 12 months, the higher of that and 7 % of the amount; «high-cost» loans (the quick ones) only from lenders authorised by the
  Banco de España, ≤ 6 % a month, fee ≤ 15 € (10 € if repeated), 3 to 12 monthly instalments; cards with a fixed instalment signed before:
  nominal rate ≤ 22 %. It covers interest-free credit and loans under 200 € for the first time. **Re-check every figure when the regulation is published**, and the papers dated
  December 2026 (`rapid` is legal on its date and would not be later). **Until 25 February 2027 no limit is in force**: the texts give the date and
  say «quan es va fer aquest paper, encara no hi havia cap límit legal», which is true before and after.
- **Quick loans** (Dec 2026): 50–300 € for new clients (first one usually free), 5–30 days, about 1.1 % a day: 99–105 € for 300 € in 30 days, APR
  3,100–3,500 % (Asufin; the figure of `rapid`, 3,112.64 %, is one that a real lender publishes). Extension: interest of 30 more days; late: 25–30 € + 1–1.5 % a day.
  One signs with a code sent by SMS. APR = (repaid / lent)^(365 / days) − 1.
- **David's class worksheet** («Investigació sobre tipus de préstec», a PDF he gave me on 2026-12-24 with what some pupils found on the web) compares four options: A quick
  loan, B a purchase in instalments, C a bank loan, D a revolving card. For each: the most one can borrow, the price, what happens if one cannot
  pay, and every percentage (TIN, TAE, opening fee, penalties). **A lender's paper must let a pupil answer those four questions**: A and B are `rapid`, C is `prestec`, D is
  `targeta`; the last screen of «I si trigues més?» compares the four (and waiting) for the same phone. Figures of real companies checked there: Vivus, 300 € the first time and up to
  1,400 € later, 0.8 % a day if late; Moneyman, 400 € → 558.40 € in 30 days (TIN 475.20 %, TAE 5,378.04 % with 12 periods), 1.3 % a day + 30 € if late;
  Cofidis, 1,500 € at 21.58 % (TAE 23.85 %), 47 × 47.25 € + 24.27 €: these are test cases of `motor`. Mistakes in it, typical and useful for teaching: totals that are not the sum of the
  instalments (3 × 1,011.69 € is 3,035.07, not 3,046; 6 × 170.09 € is 1,020.54, not 1,024.16), TAE
  as «total interest», «0 % interest» as «free», one is listed as a defaulter only after 3 months (no such wait).
- **Usury** (Llei de 23 de juliol de 1908, still in force): for revolving cards, the Supreme Court (STS 258/2023, 15 February) takes a rate as
  «notably higher» if it is more than 6 percentage points above the market average of its kind (Banco de España). Used in `targeta`, university.
- **Paying in 3** («compra ara i paga després»): 0 % nominal, but often a fee: 1.79 € for 120 € (APR 19.46 %), 2.95 % of the price, 9 € for 300 €. Each
  purchase is small; the risk is having several at once. If the goods are faulty, one also claims against the lender (linked credit).
- **Cards with a fixed instalment** («revolving», «crèdit revolvent»): APR 20–26 %, mean nominal rate 18.27 % (Sept 2026, Banco de España). Orden EHA/2899/2011, art. 33
  quinquies (added by Orden ETD/699/2020): every three months the lender must tell the estimated end date and the total to pay, what would
  happen with the instalment 20, 50 and 100 % higher, and the instalment that ends in one year. App cards (Revolut and others) offer the same three ways as the paper: everything at the
  end of the month (free), one purchase in instalments, fixed instalment. Cash withdrawal ≈ 4 %, min. 3 €; foreign currency ≈ 3 %; unpaid
  instalment 35 €. Checked against two published examples (tests). After reporting a theft one no longer pays for its use.
- **Joining debts** («refinançament», «reunificació de deutes»): offers of 6,000–60,000 €, up to 96 months, nominal rate 9.5–13 % (Cetelem,
  Younited, Cofidis, Nov–Dec 2026); credit cards about 20 %. Banco de España: the instalment falls because the term is longer, so the
  total cost is higher; add the fees for cancelling the old loans (≤ 1 %), which our paper leaves out on purpose and says so. It also warns
  about being asked for money in advance: usual fraud.

- **Supermarket receipts and offers** (Dec 2026; `tiquet`). Looked at the format of real receipts (samples of Mercadona, Carrefour and others,
  and programs that read them) and at the web offers of Bonpreu and Caprabo: «3x2», «2a unitat 70 % de descompte», −50 %, −20 %, offers only with the
  card. The receipt is legally a «factura simplificada»; it must say name, NIF, address, products, date and total with the VAT broken down (Codi de
  consum, art. 212). VAT: 4 % bread, milk, yoghurt (since 22 Dec 2024), cheese, eggs, fruit, vegetables, olive oil (since 1 Jan 2025); 10 % other food and
  water; 21 % alcohol, drinks with sugar or sweeteners, everything else. Prices per kilo or litre are compulsory on the shelf and in offers, for the whole lot (Real Decreto
  3423/2000 and a report of the ministry of consumer affairs, 2018). The previous price must be the lowest of the last 30 days (Llei 7/1996, article 20). What a leaflet says is
  binding (consumer act, art. 61). No law obliges a shop to accept returns of sound goods. Plastic bags cannot be free since July 2018, with few
  exceptions. OCU bought offers in 91 supermarkets: 1 in 5 had some item charged without its offer (**2011**: always give the year); in 2024, 1 in 5
  prices per kilo on the shelves was wrong; and «format estalvi» packs are often dearer per kilo. Shrinkflation: only a bill so far (last seen in 2026). The QR of invoices
  (Veri*Factu) was put off to October 2028: no QR on the receipt. Prices as in Dec 2026 (milk 0.96, a dozen eggs 2.85, olive oil 4–5 €/l). **The story**: the leaflet offers
  the second packet of coffee at half price, and the receipt does not discount it. The three offers never rebate what they seem: 2nd unit −70 % = 35 % of the two,
  3 × 2 = 33 %, 2nd unit −50 % = 25 %.
- **Payslips** (Nov 2026; `nomina`): 21,000 € gross a year in 14 payments, permanent contract, bakery shop. The boxes are those of the
  official model (Ordre ESS/2098/2014, «Rebut individual justificatiu del pagament de salaris»); the contract follows the clauses of the
  SEPE model. Contributions of 2026 (Orden PJC/297/2026), worker / company, % of the base: common contingencies 4.70 / 23.60, MEI 0.15 /
  0.75, unemployment 1.55 / 5.50 (temporary contract: 1.60 / 6.70), training 0.10 / 0.60, FOGASA – / 0.20, accidents – / 1.65 (CNAE 47.24, bread
  retail). Base = pay of the month + extra payments spread over 12 months, between 1,424.40 and 5,101.20 €/month; so the extra payments
  pay only income tax. Minimum wage 2026: 17,094 €/year. Income tax withholding: see `irpf.js` (scale 19/24/30/37/45/47, reduction for
  low wages, 43 % cap up to 35,200 €; checked against published figures: 22,000 € → 11.96 %, 30,000 € → 16.42 %, minimum wage → 3.06 %).
  **All of it changes every January: re-check when the date of the payslip changes.** Labour law used in the explanations (Estatut dels
  Treballadors): trial period ≤ 2 months (3 in companies under 25 workers), no reason nor notice needed; 40 h/week as a yearly average (the cut to
  37.5 was rejected in 2025); 15 min break after 6 h; holidays ≥ 30 calendar days, dates known 2 months before; leave: 15 days marriage or
  registered couple, 1 moving house, 5 ill relative (art. 37.3; Real Decreto-ley 42/2026, in force since 26 November 2026, only changed the leave
  after a death, which is not on the paper: 10 working days for a first-degree relative); 20 working days to contest a dismissal; 1 year to claim unpaid wages (art. 59);
  advances on work already done (art. 29); under 18, permission of the parents if living with them (art. 7). Unemployment benefit: 360 days
  paid in within 6 years. Where the money goes is described, never judged.
- **Only in the questions above ESO** (checked 2026-12-26; `font` cites each one on screen). *Home*: tolls are fixed by the CNMC (Circular 3/2020), charges by the ministry (RD 148/2021);
  bo social: RDL 6/2022 and RD 897/2017; guarantees of origin: Directive (EU) 2018/2001, art. 19; changing the power costs ≈ 11 €; Directive 2000/60/CE, art. 9 (water prices must
  discourage waste); the cànon goes to the Agència Catalana de l'Aigua (Decret legislatiu 3/2003); Llei 24/2015, art. 6 (report of the social services before cutting
  water, electricity or gas); regulated gas tariff: Ordre ITC/1660/2009; boilers are serviced every 2 years (RITE, RD 1027/2007, IT 3). Heat loss is proportional to the
  difference between inside and outside: with 7 °C outside, 21 → 20 °C saves 1/14 = 7.1 %, the figure of IDAE, and three degrees less save exactly the triple (**not** 1 − 0.93³). The regression line
  of `gas` comes from its six bills and six invented outdoor temperatures. *Shopping*: GDPR arts. 12, 15 and 17 (one's data, free, in one month). *Work*: withholding: RD 439/2007, arts. 80–88
  (one may ask for more, not for less; at least 2 % in contracts under a year); Llei 35/2006, arts. 96 and 103 (tax return); Llei 16/2003, art. 3 (health care does not
  depend on contributions); Llei 12/2023, art. 18 (30 % of the income); LGSS arts. 268–270 (360–539 days paid in → 120 days of benefit, at 70 % of the base); minimum wage 735.90 € a month in 2018,
  1,221 € in 2026. *Mortgages*: Llei 5/2019, arts. 8 (a variable APR assumes that the index never changes), 14 and 15 (days before signing, notary), 17, 23; purchase tax in Catalonia: 10 %, or 5 % up
  to 35 years of age with a tax base ≤ 36,000 € (Decret legislatiu 1/2024, amended by Decret llei 5/2025). *Debts*: Llei 16/2011, arts. 14 (duty to check that one can pay), 28 (14 days to withdraw; 30 to pay back), 29 (linked
  credit), 30 (early repayment); Llei orgànica 3/2018, art. 20 and additional provision 6 (defaulters: 5 years at most, never for less than 50 €); Llei 3/1991, art. 7 (hiding
  something important misleads); usury (above): 18.27 + 6 = 24.27 %; RDL 19/2018, art. 46 (stolen card: 50 € at most, unless gross negligence); register of the Banco de España to check that a lender exists.

### Tests

```
node tests/run-all.js
```

`motor` (against independent calculations: month-by-month loan, unit-by-unit blocks, published income tax rates), `documents` (generic, every
document: every line explained, every question answerable with what is on screen at that moment, hints that give nothing away, explanations that
give the answer, formulas with balanced braces, levels in order, sliders that can be solved, plus the noise of each paper: readings, shares, litres
per day, repayment tables, sums of the payslip, and the claims made in the texts), `nivells` (every answer above ESO calculated again from the printed figures,
without the model or its formulas, and every number or comparison that their explanations claim), `repo` (house rules, ink on top of the sheets),
`tools/versio.py --comprova`. UI checked with Playwright by playing every activity with mistakes at 360×640, 390×664 (what a phone browser really leaves), 390×780, tablets,
landscape phones, 1366×625 (Chromebook) and desktop (nothing scrolls, lit zones fit, tap targets), axe WCAG 2.1 AA light/dark, keyboard, wheel and pinch, CSP,
printing (two A4 pages per paper).

### Roadmap

1. ~~Water bill~~, ~~repo and Cloudflare Pages~~, ~~near-photograph of the three documents~~, ~~questions that ask to find something~~ done.
2. ~~Menu first and one thing per screen~~ (published 2026-12-23; David: «la UI UX ha millorat espectacularment»). ~~The menu again~~: photo and list, chosen by him among
   three pictures (published 2026-12-24). ~~List and board on the left, choose with a click, «Començar»~~ (his request, published 2026-12-24).
3. **Review of all the texts, on the site** with `?frases=1` (since 2026-12-26; see «Reviewing the texts»). On 2026-12-27 he reviewed the ten covers (`investiga.obre`: his wording, final) and asked to
   rewrite all the other texts imitating it: done the same day, with the rules of «His voice», and published on 2026-12-28. **The rewritten texts (about 2,300) are drafts until he reads them**: he goes on paper by paper with
   `?frases=1`; what he changes teaches the rest. The first artifact, «Textos de Comptes clars» (slug `b2f8356d-3f5e-4f4c-ae89-28c31525701a`), is obsolete: he never answered it.

4. ~~Gas, mortgage, joining debts~~ (published 2026-12-24, at his request).
5. ~~Payslip~~, ~~`rapid` and `targeta`~~, ~~`tiquet`, with the menu in three columns~~ (his choices; published 2026-12-24). Ideas that he has not chosen: an activity «Troba les errades», with an invented pupils' work like the PDF above; a paper about savings (a
   deposit and an account that pays interest: compound interest and inflation).
6. ~~Three levels~~ (David, 2026-12-23; decisions above). ~~The loan~~ (published 2026-12-24). ~~The other nine papers~~: he answered the 20 points of his private artifact «Tres
   nivells per a Comptes clars» (slug `32a7f586-a43f-4d14-bd81-471239eda8d6`, database `decisions/n1-<id>`, my answers in `respostes/n1-<id>`) on 2026-12-26: 19 «sí» and one «no» (C1,
   Batxillerat of `tiquet`); published the same day. One of the approved samples was wrong and has been changed (S1: three degrees less do not save 19.6 %; see the facts).
7. **Numbers that differ per pupil** (David, 2026-12-23), like `errades`: different for each pupil or the same for the whole
   class, depending on the link. Seeded generator (no `Math.random`) → `model.amb(dades)`. Before that, turn every literal
   that depends on the data into a function of the model: `toca` answers (`mesGen`, `preuVall`, `preuAigua3`, `euribor2023`, `tinTargeta`…), «més de la
   meitat», «més del doble», «més del triple», «tram 3», the statements of `prova` (44 m³, 60 €, 2,30 kW, 1.000 €, 22.000 €, 1.500 € nets), «en 3 anys has acabat», «25
   anys», the options of the first question of `nomina` («Uns 1.750 €»…) and of `targeta` (3, 4 or 10 years), in `rapid` «33 %», «una tercera
   part», «3 € més», in `targeta` «gairebé la meitat», «4 anys», 19, 21 and 25 €, «novembre de 2030», in `tiquet` «4 de 12», «una quarta part», «de 51,34 a 52
   hi van 66 cèntims», «1,21», the names of the products in capitals (the tests check most of these claims), and the noise of `llum-paper.js` (meter readings, shares, tolls, 2,87 kW). The noise of the other papers already comes from the model.

Still pending in other repositories (ask David first): entry in `step-quiz-commons/comuns.json` (`LICENSE`,
`LLICENCIA.md`; without it `comuns.yml` does nothing) and row in `step-quiz/.github/profile/README.md`.
