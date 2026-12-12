// Sends the WHOLE corpus to SubQ Savant in a single streamed request.
//   node audit.mjs            -> cross-page audit (contradictions, stale claims, uncited figures)
//   node audit.mjs --quote "Roof repair, Dallas, quote $9,800, 400 sq ft"  -> checks a quote against every guide at once
// Env: SUBQ_API_KEY (console.subq.ai). OpenAI-compatible endpoint: https://api.subq.ai/v1. SUBQ_MODEL defaults to subq-savant-1.4.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const key = process.env.SUBQ_API_KEY;
if (!key) { console.error("Set SUBQ_API_KEY (free key at console.subq.ai)"); process.exit(1); }
const base = "https://api.subq.ai/v1";
const model = process.env.SUBQ_MODEL || "subq-savant-1.4";
const corpus = readFileSync("corpus.txt", "utf8");
const qi = process.argv.indexOf("--quote");
const task = qi > -1
  ? `A Texas homeowner has this contractor quote: "${process.argv[qi + 1]}". Using ONLY the documents above, say whether it is LOW, TYPICAL or HIGH, cite every guide URL you used (statewide AND city guides AND any related trade), and list contradictions between guides that affect the verdict. Be concise.`
  : `Audit this whole site. Return JSON only: {"contradictions":[{"claim_a":{"url","quote"},"claim_b":{"url","quote"},"why_it_conflicts"}], "stale_or_uncited":[{"url","quote","problem"}], "cross_page_inconsistencies_in_ranges":[{"trade","city","urls","details"}]}. Only report issues that need two or more pages to see. Quote exact text. Report at most 10 items per list.`;
const t0 = Date.now();
const res = await fetch(base + "/chat/completions", {
  method: "POST",
  headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
  body: JSON.stringify({ model, stream: true, stream_options: { include_usage: true }, max_tokens: 24000, reasoning_effort: "low", messages: [
    { role: "system", content: "You are a meticulous fact auditor. Use only the provided documents." },
    { role: "user", content: corpus + "\n\n=== TASK ===\n" + task } ] }),
});
if (!res.ok) { console.error("API error", res.status, (await res.text()).slice(0, 500)); process.exit(1); }
let answer = "", usage, buf = "";
const dec = new TextDecoder();
for await (const chunk of res.body) {
  buf += dec.decode(chunk, { stream: true });
  let i;
  while ((i = buf.indexOf("\n")) > -1) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
    try { const d = JSON.parse(line.slice(5)); answer += d.choices?.[0]?.delta?.content ?? ""; if (d.usage) usage = d.usage; } catch {}
  }
}
const stats = { model, seconds: (Date.now() - t0) / 1000, usage };
mkdirSync("results", { recursive: true });
writeFileSync(qi > -1 ? "results/quote-result.md" : "results/audit-result.md", answer + "\n\n<!-- " + JSON.stringify(stats) + " -->\n");
console.log(answer.slice(0, 3000)); console.log(stats);
