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
delivery, then his answers through the multiple-choice dialog. Texts have not had his sentence-by-sentence review yet.

Core idea: a bill is a small graph of numbers. Every number on the sheet is a button; tapping it shows what it is,
which numbers it comes from and what it is used for. Each number is declared **once**; value, explanation, highlighting,
questions and simulator are all derived from that declaration.

### Hard constraints (same as compas/peces)

- Classic scripts, works from `file://`; no ES modules, `fetch`, network, `Math.random`, `innerHTML`, inline
  script/style or `style` attributes (CSP in `_headers`). SVG geometry uses presentation attributes.
- Each JS file defines **one global constant** via an IIFE (`const Model = (() => {…})()`); later scripts see it. Order
  is fixed in `index.html`: `js/motor` → `js/documents` → `js/ui`. No UMD wrapper: `tests/carrega.js` runs the
  non-UI scripts in one `vm` context.
- Colours only in `css/tokens.css`, declared once with `light-dark()`. Texts ≤ 40 words. No personal data.
- Formatting: `.prettierrc.json` (copy of compas).

### Files

| File | Role |
|---|---|
| `js/motor/format.js` | `Format`: Catalan number formatting, decimal-safe rounding, parsing pupil input (`1.234,5`, `8.80`) |
| `js/motor/operacions.js` | `Operacions[op] = {calcula, signe?, nota?}`: producte, suma, resta, quocient, percentatge, proporcio; blocks: finsA, entre, mesDe, ampliat; loans: quota (French system), tae (bisection). Without `signe` the UI shows the operands and `nota` |
| `js/motor/model.js` | `Model.crea(nodes, dades)` → immutable `{valor, text, numero, origen, desti, amb}`; memoised DFS; **every op result is rounded to its unit's decimals** (as real bills do) and used rounded downstream |
| `js/motor/preguntes.js` | `Preguntes.crea(llista, model)`: round state machine, 2 attempts, ±1 last-decimal tolerance |
| `js/documents/documents.js` | `Documents` registry, `FONTS` (who decides an input), helpers `perCada`, `filaDe`, `PartsDelTotal` |
| `js/documents/<id>.js` | one document, data only |
| `js/ui/dom.js` | `el`, `svg`, `boto`, `ambValors` (`{id}` → `<b>`), `progres` |
| `js/ui/full.js`, `grafics.js` | the sheet: tables and charts (`barres`, `esglaons`, `parts`); API `pinta, marca, amaga, activa` |
| `js/ui/formula.js` | "D'on surt": operands + sign + result |
| `js/ui/mode-*.js` | the three tabs; common contract `crea(ctx) → {node, comenca, toca}` |
| `js/ui/app.js` | home + hash routes: `#llum`, `#llum-practica`, `#llum-prova` |
| `tools/versio.py` | refreshes the `?v=` hashes of `index.html`; run it after editing any CSS or JS (the tests check it) |
| `.github/workflows/` | `tests`, `unzip-upload`, `comuns`: copies of compas |

### Document schema

```
nodes:   id → { nom, que, unitat, decimals? } + ( { valor, font } | { op, de: [ids] } )
full:    [ { tipus, id?, titol?, clau?, columnes?, files: [{ nom, nombres: [id|null], destaca?, suma? }], … } ]
         tipus: taula | barres {barres: [{id, etiqueta}], mitjana} | parts {barres: [{nom?, parts: [ids]}]}
                | esglaons {trams: [{preu, limit?}], gastat, fins}   (step function: painted area = amount)
         if any column header states a unit (€, %, kWh, m³), cells omit it
lectura: [ { titol, text, groc: [ids], blau?: [ids], mira?: node id | block id } ]
practica:[ { text, toca: [ids] } | { falta: id } | { text, escriu: m => x, unitat } | { text, tria: [good, bad, bad] } ] + pista, perque
prova:   { mira?, resultats: [{id, nom}], reptes: [{text, fet: (m, inicial) => bool, perque}],
           mandos: [{id, nom, min, max, pas, canvia?: (x, inicial) => ({node: value, …})}] }   default canvia: {[id]: x}
```

`tria`: the first option is the right one; the UI sorts them alphabetically. `pista` must never contain the answer (tested).

**Adding a document** = one file in `js/documents/`, one `<script>` and one logo `<symbol id="i-…">` in `index.html`, its
key numbers and one solution per challenge in `ESPERAT` (`tests/documents.test.js`), and removing it from
`EN_PREPARACIO`. A new kind of calculation = one entry in `Operacions`.

### UI rules

- Three materials: desk (page), white paper (the document: **official vocabulary**), green board (the panel: plain words,
  2nd person singular). Four highlighters with fixed meaning: yellow = the number you look at (or move), blue = where it
  comes from (or what changes as a consequence), green = right, pink = wrong; always with text.
- Nothing moves by itself: the panel has a constant height per mode; actions stay in place; the sheet scrolls only as an
  answer to a tap. < 800 px: panel fixed at the bottom; ≥ 800 px: two columns.
- Attempt 1 wrong → hint naming what was tapped («Això és …») without the answer; attempt 2 wrong → solution.

### Facts behind the content (checked 2026-12-23)

- **Electricity**: tariff 2.0TD; energy periods punta 10–14/18–22, pla 8–10/14–18/22–24, vall 0–8 + weekends + national
  holidays. Excise 5.11269632 % on power + energy + bo social (not on meter rental). VAT 21 % on everything (the cut
  to 10 % of RDL 25/2026 was not triggered in Nov/Dec 2026: re-check when the date of the bill changes). Bo social
  ≈ 0.0247 €/day, meter 0.81 €/month. Company and prices are invented.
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
document), `repo` (house rules), `tools/versio.py --comprova`. UI checked by hand with Playwright: axe WCAG 2.1 AA light/dark, 320–1366 px, keyboard, CSP.

### Roadmap (David's answers, 2026-12-23)

1. ~~Water bill~~ done.
2. **Next: numbers that differ per pupil**, like `errades`: different for each pupil or the same for the whole class,
   depending on the link. Seeded generator (no `Math.random`) → `model.amb(dades)`. Before that, turn every literal that
   depends on the data into a function of the model: `tria` options of `llum` («5 kWh més alt») and `aigua` («tram 3»),
   `toca` answers (`mesGen`, `preuVall`, `preuAigua3`), «Són dos anys més», «: 2 =», «44 m³».
3. **Realistic sheet as the last level**: the same numbers with the noise of a real bill (CUPS, contract, legal notes).
4. Then gas, mortgage, refinancing.

Still pending in other repositories (ask David first): entry in `step-quiz-commons/comuns.json` (`LICENSE`,
`LLICENCIA.md`; without it `comuns.yml` does nothing) and row in `step-quiz/.github/profile/README.md`.
