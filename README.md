# TRC Whole-Site Audit (built on SubQ Savant)

**Audits an entire website, all 134 pages / ~319,000 tokens, in ONE request. No chunking, no RAG.**

[Texas Repair Costs](https://texasrepaircosts.com) publishes 120+ guides of cited Texas home-repair prices (28 trades x 23 cities). The hard QA problem is that errors live *between* pages: a Dallas roof range that disagrees with the statewide guide, the same repair priced three ways across six city pages, a "2026" figure that is really a 2025 estimate. Chunked retrieval cannot find these because the model has to hold many pages at once. This project loads the whole corpus into SubQ Savant's long context and asks it to find them, and to check a homeowner's contractor quote against every guide at the same time.

## How it uses SubQ Savant
- Model: `subq-savant-1.4` via the OpenAI-compatible endpoint `https://api.subq.ai/v1` (free key from console.subq.ai).
- `build-corpus.mjs` turns every published page into plain text with a `=== DOCUMENT: <url> ===` header and concatenates them (~1.28M characters).
- `audit.mjs` streams that entire corpus as **one** prompt to Savant (prompt_tokens: **319,021**) with a task:
  - **Audit mode:** JSON of cross-page contradictions, stale/uncited figures and range inconsistencies, each with exact quotes and URLs.
  - **Quote mode:** `node audit.mjs --quote 'Roof repair, Dallas, 400 sq ft, quoted $9,800'` returns LOW / TYPICAL / HIGH with the guides cited and the contradictions that affect the verdict.
- `verify-quotes.mjs` is an anti-hallucination check: it confirms every quote Savant returned really appears verbatim in the corpus and every cited URL is a real document.

## Real results (live run, Dec 12, 2026)
| Run | Prompt tokens | Completion tokens | Wall time |
|---|---|---|---|
| Whole-site audit | 319,021 | 22,438 | 466 s |
| Quote check (Roof repair, Dallas, 400 sq ft, $9,800) | 318,993 | 1,586 | 42 s |

- Audit found **3 stale/uncited figures** and **4 cross-page range inconsistencies** (e.g. pressed-concrete-pier pricing quoted as $300-$600, $450-$800 and "from $360" across six DFW foundation pages; capacitor prices from $75 to $500 across seven DFW AC pages). Savant reported 0 hard contradictions in the site.
- `verify-quotes.mjs`: **3/3 quotes verbatim in the corpus, 17/17 cited URLs exist** (`results/verification.json`).
- Quote check verdict: **HIGH**, citing the Dallas, statewide and hail guides, and noting that $9,800 would be typical for a *replacement* (Dallas replacement average $10,054), so the verdict depends on job scope.
- Full outputs: [`results/audit-result.md`](results/audit-result.md), [`results/quote-result.md`](results/quote-result.md).

## Run it
~~~
export SUBQ_API_KEY=...          # free key at console.subq.ai
node build-corpus.mjs ./pages    # folder of saved site HTML -> corpus.txt
node audit.mjs                   # writes results/audit-result.md
node verify-quotes.mjs           # checks quotes against the corpus
node audit.mjs --quote 'AC compressor replacement, Houston, quoted $3,900'
~~~
Notes: Node 18+. Requests are streamed (a 1.3 MB non-streamed request can be dropped by the connection) and use `reasoning_effort: "low"` so the token budget goes to the answer rather than hidden reasoning. `corpus.txt` is generated locally and not committed; bring any folder of HTML pages.

## Credits
Data: texasrepaircosts.com (author's own site). Model: SubQ Savant. License: MIT.
