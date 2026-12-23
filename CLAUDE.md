# CLAUDE.md — factures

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

**Comptes clars** — static web that teaches ESO/Batxillerat pupils (and adults) to read utility bills and bank
offers. Repo `step-quiz/factures`, host `factures.step-quiz.net` (Cloudflare Pages, connected by David). Visible title:
«Comptes clars». Documents so far: `llum`, `aigua`, `prestec`. David works step by step, human in the loop: one step per
delivery, shown first in his artifact, merged to `main` only after his OK; questions through the multiple-choice dialog.
His sentence-by-sentence review of the texts is under way in the artifact
«Textos de Comptes clars» (claude.ai; collections `canvis`, `comentaris`, `revisats`; answer in `replica`): `cru` is the source text with
`{id}` placeholders; an untouched sentence is approved.

Core idea 1: a bill is a small graph of numbers. Every number on the paper is a button; tapping it shows what it is,
which numbers it comes from and what it is used for. Each number is declared **once**; value, explanation, highlighting,
questions and simulator are all derived from that declaration.

Core idea 2 (David, 2026-12-23): **never start from a clean table**, it does not look like reality. The experience starts
with a near-photograph of a bill as it arrives at home, noise and small print included, plus the promise that it will be
investigated at once. The camera then goes closer, zone by zone, on that same bill. The clean copy («passada a net») is
only used where numbers move («I si…?»): printed paper does not change. The three documents work like this. In `prestec` the
two sheets are the offers of two banks, and what the pupil finds on them is noted down on the board (`apunts`): the
comparison table is the result of the investigation, not its starting point.

### Hard constraints (same as compas/peces)

- Classic scripts, works from `file://`; no ES modules, `fetch`, network, `Math.random`, `innerHTML`, inline
  script/style or `style` attributes (CSP in `_headers`). SVG geometry uses presentation attributes; the camera uses
  `Element.animate()`, which writes no `style`.
- Each JS file defines **one global constant** via an IIFE (`const Model = (() => {…})()`); later scripts see it. Order
  is fixed in `index.html`: `js/motor` → `js/documents` → `js/ui`. No UMD wrapper: `tests/carrega.js` runs the
  non-UI scripts in one `vm` context.
- Colours only in `css/tokens.css`, declared once with `light-dark()` (the printed bill has fixed ink colours). Texts
  ≤ 40 words. No personal data.
- Formatting: `.prettierrc.json` (copy of compas).

### Files

| File | Role |
|---|---|
| `js/motor/format.js` | `Format`: Catalan number formatting, decimal-safe rounding, parsing pupil input (`1.234,5`, `8.80`) |
| `js/motor/operacions.js` | `Operacions[op] = {calcula, signe?, nota?}`: producte, suma, resta, quocient, percentatge, proporcio; blocks: finsA, entre, mesDe, ampliat; loans: quota (French system), tae (bisection). Without `signe` the UI shows the operands and `nota` |
| `js/motor/model.js` | `Model.crea(nodes, dades)` → immutable `{valor, text, numero, origen, desti, amb}`; memoised DFS; **every op result is rounded to its unit's decimals** (as real bills do) and used rounded downstream |
| `js/motor/preguntes.js` | `Preguntes.crea(llista, model)`: round state machine, 2 attempts, ±1 last-decimal tolerance |
| `js/documents/documents.js` | `Documents` registry, `FONTS` (who decides an input), `DADES` (IBAN, invoice number…: name + explanation), helpers `perCada`, `filaDe`, `PartsDelTotal`, `Impres` (blocks shared by all realistic papers) |
| `js/documents/<id>.js` | one document, data only |
| `js/documents/<id>-paper.js` | its realistic paper: `Documents.<id>.paper = model => data`, so that even the noise follows the numbers |
| `js/ui/dom.js` | `el`, `svg`, `boto`, `omplePlantilla` (`{id}` → whatever), `ambValors` (`{id}` → `<b>`), `progres` |
| `js/ui/nombres.js` | the number buttons shared by both papers: write, highlight, hide one, enable |
| `js/ui/full.js`, `grafics.js` | the clean copy: tables and charts (`barres`, `esglaons`, `parts`) |
| `js/ui/soroll.js` | decorative drawings of a real bill: barcode, QR (encodes nothing), colour strip, A–G labels, waves, advert drawings (symbols of `index.html`) |
| `js/ui/paper.js` | the realistic papers: zones and print blocks. **Same API as `Full`** (`node, pinta, marca, amaga, activa, ajuda`), so modes do not know which one they drive |
| `js/ui/foto.js` | the photograph: scene + camera `{x, y, gir, k}`; `sencera(cara)`, `aProp(trossos)`, dragging |
| `js/ui/formula.js` | "D'on surt": operands + sign + result |
| `js/ui/mode-*.js` | the three tabs; common contract `crea(ctx) → {node, comenca, toca, mira?}` |
| `js/ui/app.js` | hash routes: `` and `#aigua-portada` (opening: photograph + promise), `#llum` («Investiga»), `#llum-practica`, `#llum-prova` |
| `css/paper.css`, `css/empreses.css` | what all printed papers share; how each company prints. One brand colour per company in `tokens.css` (`.de-<marca>`), its shades derived with `color-mix` |
| `img/taula.webp`, `img/fusta.webp` | rendered table with two **blank** folded sheets; empty table (background of the clean copy) |
| `tools/foto/` | their generator (own C wood texture + Blender/Cycles through `bpy`): `sh tools/foto/fes.sh` |
| `tools/versio.py` | refreshes the `?v=` hashes of `index.html`; run it after editing any CSS or JS (the tests check it) |
| `.github/workflows/` | `tests`, `unzip-upload`, `comuns`: copies of compas |

### How the photograph works

The image has no text. `.escena` is the scene at natural size (560 × 370 mm at 96 dpi); the two `.cara` (A4) are live HTML
placed exactly on the blank sheets (position and rotation in `css/foto.css` = `FULLS` in `tools/foto/geometria.py`; a test
compares them). So numbers stay sharp at any zoom, are tappable and can change per pupil. The camera is one CSS transform
animated on `.escena`; it straightens the sheet, never shows anything outside the image, and `padding` on `.foto` is the
area covered by other elements. Far away, the whole zone is the target (`.lupa`); near, its numbers are. All zones are
half a sheet wide so that they are readable on a 360 px phone, and detail lines are 24 px high (tap target); only
adverts with big letters take the whole width.

**Twin zones**: two zones with the same `estil` on different sheets are the same box of two offers. Looking at one looks
at both: side by side if the scale is ≥ 0.75 (that is why the two bank sheets are mirrored: their forms are adjacent),
otherwise one, with a button that flips to the other.

`@media print` drops the photo and prints the bill on two A4 sheets, to hand out in class.

### Document schema

```
nodes:   id → { nom, que, unitat, decimals? } + ( { valor, font } | { op, de: [ids] } )
         id → { nom, que, dada: 'text' }   not a number (CUPS, a telephone…): printed, tappable and findable, no operations
portada: { titol, text, accio }   the opening; {nombres} and {passos} are counted by app.js, accio = text of the button
full:    [ { tipus, id?, titol?, clau?, columnes?, files: [{ nom, nombres: [id|null], destaca?, suma? }], … } ]
         tipus: taula | barres {barres: [{id, etiqueta}], mitjana, eix?} | parts {barres: [{nom?, parts: [ids]}]}
                | esglaons {trams: [{preu, limit?}], gastat, fins}   (step function: painted area = amount)
         if any column header states a unit (€, %, kWh, m³), cells omit it
paper:   model => { descripcio, cares: [ { nom, marca, franges: [ band: [ column: [ zone ] ] ] } ] }   two sheets
         zone: { id, estil? (CSS class + twin rule; default id), titol?, nom?, que, soroll?, cos: [ text | { tipus, … } ] }
         tipus: files|taula|text|marca|barres|esglaons|tires|codi|qr|escales|ones|dibuix; zone ids must not be node ids
         texts: {id} = number button, {id:6} = same with six decimals; `soroll` = not needed to understand the price
lectura: [ { titol, text, groc: [ids], blau?: [ids], mira?: node id | block/zone id | 'tot' | 'net' (whole sheet, noise faded),
             apunts?: { columnes: [names], files: [[name, id, id]] },   what has been found so far, as a table on the board
             tria?: [options] } ]   a first-sight choice, no right or wrong yet; a later step answers it with
                                    text: { [option]: text, cap: text for whoever did not choose }
practica:[ { text, toca: [ids] } | { falta: id } | { text, escriu: m => x, unitat } | { text, tria: [good, bad, bad] } ] + pista, perque, mira?
prova:   { mira?, resultats: [{id, nom}], reptes: [{text, fet: (m, inicial) => bool, perque}],
           mandos: [{id, nom, min, max, pas, canvia?: (x, inicial) => ({node: value, …})}] }   default canvia: {[id]: x}
```

With `paper`, `lectura` and `practica` happen on the photograph and `prova` on `full`; without it, everything on `full`.
`tria`: the first option is the right one; the UI sorts them alphabetically. `pista` must never contain the answer (tested).

**Adding a document** = one file in `js/documents/`, one `<script>` and one logo `<symbol id="i-…">` in `index.html`, its
key numbers and one solution per challenge in `ESPERAT` (`tests/documents.test.js`), and removing it from
`EN_PREPARACIO`. A new kind of calculation = one entry in `Operacions`. **Its realistic paper** = one `<id>-paper.js` with the
same two-sheet scene (no new render needed), its colour in `tokens.css` and its style in `css/empreses.css`.

Questions that ask to **find** something (David, 2026-12-23: two or three in `llum`) are `toca` with a `dada` as the answer.
Print several `dada` in the same zone: if only the answer could be tapped, it would give itself away.

### UI rules

- Three materials: wooden table (page), paper (the document: **official vocabulary**), green board (the panel: plain words,
  2nd person singular). Four highlighters with fixed meaning: yellow = the number you look at (or move), blue = where it
  comes from (or what changes as a consequence), green = right, pink = wrong; always with text.
- Nothing moves by itself: the panel has a constant height per mode; actions stay in place; the camera moves only as an
  answer to a tap. Landscape (≥ 640 px): table on the left, board on the right, full height; otherwise the board is fixed at
  the bottom.
- Attempt 1 wrong → hint naming what was tapped («Això és …») without the answer; attempt 2 wrong → solution.
- The bill is clearly a sample: invented company, zeros in every code (CUPS, IBAN, NIF, phones), `.example` domain, a QR that
  encodes nothing, and «Factura de mostra» printed on both sheets. Do not copy logos, layouts or texts of real companies.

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
- **Consumer credit**: mean APR of new loans 7.54 % (Oct 2026, Banco de España). Official terms: «import total del
  crèdit», «import total degut», TIN, TAE. Banks and offers are invented.

### Tests

```
node tests/run-all.js
```

`motor` (against independent calculations: month-by-month loan, unit-by-unit blocks), `documents` (generic, every
document, plus the noise of each paper: readings, shares, litres per day, amortisation table), `repo` (house rules, ink on
top of the sheets), `tools/versio.py --comprova`. UI checked by hand with Playwright: axe WCAG 2.1 AA light/dark,
320–1920 px, phones held sideways, keyboard, CSP, printing (two A4 pages per paper).

### Roadmap

1. ~~Water bill~~, ~~repo, workflows and Cloudflare Pages~~, ~~near-photograph of the electricity bill as the opening~~ done.
2. ~~The same opening for `aigua` and `prestec`~~, ~~questions that ask to find something~~ done.
3. **Numbers that differ per pupil** (David, 2026-12-23), like `errades`: different for each pupil or the same for the whole
   class, depending on the link. Seeded generator (no `Math.random`) → `model.amb(dades)`. Before that, turn every literal
   that depends on the data into a function of the model: `tria` options of `llum` («5 kWh més alt») and `aigua` («tram 3»),
   `toca` answers (`mesGen`, `preuVall`, `preuAigua3`, which bank is cheaper), «: 2 =», «44 m³», «en 3 anys has acabat», the
   «0,205000» of the reading, and the noise of `llum-paper.js` (meter readings, shares, tolls). The noise of `aigua-paper.js`
   and `prestec-paper.js` already comes from the model.
4. Then gas, mortgage, refinancing.

Still pending in other repositories (ask David first): entry in `step-quiz-commons/comuns.json` (`LICENSE`,
`LLICENCIA.md`; without it `comuns.yml` does nothing) and row in `step-quiz/.github/profile/README.md`.
