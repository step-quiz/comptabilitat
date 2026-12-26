# comptabilitat

Factures, hipoteques, descomptes, préstecs

**Comptes clars** (`comptabilitat.step-quiz.net`): static web (HTML, CSS, vanilla JS; no build, no server, no network) that
teaches pupils and adults to read supermarket receipts, utility bills, payslips, bank offers (loans, mortgages) and debts (quick loans,
paying in 3, credit cards, joining debts).

- **Cold start**: read [`CLAUDE.md`](CLAUDE.md): architecture, document schema, UI rules, facts behind the content, roadmap.
- **Run**: open `index.html` (works from `file://`) or serve the root with any static server.
- **Test**: `node tests/run-all.js` (Node and Python 3, nothing to install). GitHub runs it on every push (`tests.yml`).
- **After editing any CSS or JS**: `python3 tools/versio.py` refreshes the `?v=` hashes of `index.html`; the tests fail if
  one is stale.
- **Links for a class**: `#prestec-investiga?nivell=2&pregunta=8` opens an activity of a paper at a level (1 ESO, 2 Batxillerat, 3 university)
  and at a question. The screen «Enllaç per a la classe», on the cover of each paper, writes them. Every paper has the three levels, except `tiquet`: no
  Batxillerat.
- **Review of the texts**: `/?frases=1` puts a box under each sentence of the board, to change it there; `node tools/frases.js` finds the changes in the code.
- **Upload**: a ZIP whose root is the repository root goes into `_uploads/`; `unzip-upload.yml` unpacks and commits it.
- **Deploy**: Cloudflare Pages on every commit to `main`: no build command, output directory `/`.
- **License**: code MIT, content CC BY-NC-SA 4.0 ([`LLICENCIA.md`](LLICENCIA.md)).
