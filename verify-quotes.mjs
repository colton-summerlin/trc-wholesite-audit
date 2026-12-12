// Checks that every quote Savant returned in results/audit-result.md appears verbatim in corpus.txt (anti-hallucination check).
import { readFileSync } from "node:fs";
const norm = (s) => s.replace(/\s+/g, " ").trim();
const corpus = norm(readFileSync("corpus.txt", "utf8"));
const raw = readFileSync("results/audit-result.md", "utf8").replace(/<!--[\s\S]*$/, "").replace(/^\s*```(json)?/i, "").replace(/```\s*$/, "");
const data = JSON.parse(raw);
const quotes = [];
for (const x of data.contradictions || []) { quotes.push(x.claim_a?.quote, x.claim_b?.quote); }
for (const x of data.stale_or_uncited || []) quotes.push(x.quote);
const urls = new Set(); JSON.stringify(data).replace(/https:\/\/texasrepaircosts\.com\/[a-z0-9-]+/g, (u) => urls.add(u));
const q = quotes.filter(Boolean);
const ok = q.filter((s) => corpus.includes(norm(s)));
const goodUrls = [...urls].filter((u) => corpus.includes("=== DOCUMENT: " + u + " ==="));
console.log(JSON.stringify({ top_level_quotes: q.length, verbatim_in_corpus: ok.length, cited_urls: urls.size, urls_that_exist: goodUrls.length, sections: { contradictions: (data.contradictions||[]).length, stale_or_uncited: (data.stale_or_uncited||[]).length, range_inconsistencies: (data.cross_page_inconsistencies_in_ranges||[]).length } }));
