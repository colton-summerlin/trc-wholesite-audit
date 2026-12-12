// Builds corpus.txt: every published page of texasrepaircosts.com as plain text, one document per page.
// Usage: node build-corpus.mjs <dir-of-html-pages>   (default ./pages)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2] || "./pages";
const strip = (h) => h
  .replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<(br|\/p|\/h[1-6]|\/li|\/tr|\/div)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
const files = readdirSync(dir).filter((f) => f.endsWith(".html")).sort();
let out = "", chars = 0;
for (const f of files) {
  const t = strip(readFileSync(join(dir, f), "utf8"));
  out += `\n\n=== DOCUMENT: https://texasrepaircosts.com/${f.replace(/\.html$/, "")} ===\n${t}`;
  chars += t.length;
}
writeFileSync("corpus.txt", out);
console.log(`${files.length} pages, ${chars} chars, ~${Math.round(chars / 4)} tokens -> corpus.txt`);
