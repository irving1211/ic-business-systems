// Builds dist/ for Cloudflare Pages:  node _src/deploy.mjs   (run `node _src/build.mjs` first)
//   - copies the published site into dist/ (everything except source, tooling and dot-folders;
//     only .well-known ships), so _src/, tests, functions/ and git state are never served as files
//   - writes dist/_headers from _src/headers.tmpl, filling in the CSP script hashes
//   - fails if any page needs something the CSP does not allow
// Deploy:
//   XDG_CONFIG_HOME=C:/Users/Irving/.wrangler-icbs CLOUDFLARE_ACCOUNT_ID=9d8bcb4c50ce3f7397cb0e131c966b62 \
//     npx wrangler pages deploy dist --project-name icbusinesssystems --branch <branch>
// (run from the repo root: wrangler bundles ./functions next to dist/).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE_PDF_FILE, GUIDE_PDF_PATH } from "./links.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const SKIP_TOP = new Set(["_src", "b2", "design", "qa", "functions", "test", "dist", "node_modules", "CNAME", "_config.yml", "package.json", "package-lock.json", "wrangler.toml", "README-CLOUDFLARE.md"]);
// Hosts a page may reference in script/link/img/iframe sources (anchors to other sites are not checked).
const ALLOWED_HOSTS = new Set([
  "www.googletagmanager.com", "plausible.io", "fonts.googleapis.com", "fonts.gstatic.com", "icbusinesssystems.com",
]);

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const name of readdirSync(ROOT)) {
  if (SKIP_TOP.has(name)) continue;
  if (name.startsWith(".") && name !== ".well-known") continue;   // .git .claude .tmp .wrangler .gitignore
  cpSync(join(ROOT, name), join(DIST, name), { recursive: true, filter: (src) => !/[\/]\.(git|claude|tmp|wrangler)([\/]|$)/.test(src) && !src.endsWith(".tmp") });
}

const htmlFiles = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith(".html")) htmlFiles.push(p);
  }
})(DIST);

const hashes = new Map();
const problems = [];
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const rel = relative(DIST, file).split(sep).join("/");
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(m[1])) continue;
    if (/type="application\/ld\+json"/.test(m[1])) continue;     // data block, not executed
    hashes.set("'sha256-" + createHash("sha256").update(m[2]).digest("base64") + "'", rel);
  }
  if (/<style[\s>]/i.test(html)) problems.push(`${rel}: <style> block (style-src has no 'unsafe-inline')`);
  if (/<[a-z][^>]*\sstyle\s*=/i.test(html)) problems.push(`${rel}: inline style="" attribute`);
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(html)) problems.push(`${rel}: inline event handler attribute`);
  if (/<[a-z][^>]*\shref\s*=\s*"javascript:/i.test(html)) problems.push(`${rel}: javascript: URL`);
  for (const m of html.matchAll(/<(script|img|iframe|source|video|audio|embed|object|link)\b([^>]*)>/gi)) {
    const tag = m[1].toLowerCase(), attrs = m[2];
    if (tag === "link" && /rel="(canonical|alternate)"/.test(attrs)) continue;
    const ref = attrs.match(/\b(?:src|href|data)="([^"]+)"/);
    if (!ref || /^(data:|\/|#|mailto:|\.)/.test(ref[1])) continue;
    let host;
    try { host = new URL(ref[1]).host; } catch { continue; }
    if (!ALLOWED_HOSTS.has(host)) problems.push(`${rel}: <${tag}> loads ${ref[1]} (host not in the CSP)`);
  }
}
// Gated guide PDF: it must ship, under its unguessable name only, and nothing public may point at it except the guide
// page's reveal panel (data-file). The old guessable name must not ship at all.
{
  const GUIDE_PAGE = "guides/google-profile-checklist.html";
  if (!existsSync(join(DIST, "guides", GUIDE_PDF_FILE))) problems.push(`guides/${GUIDE_PDF_FILE} missing (run node _src/guide-pdf.mjs)`);
  if (existsSync(join(DIST, "guides", "google-profile-checklist.pdf"))) problems.push("the old guessable guides/google-profile-checklist.pdf still ships (delete it)");
  for (const file of [...htmlFiles, join(DIST, "sitemap.xml"), join(DIST, "robots.txt"), join(DIST, "llms.txt")]) {
    if (!existsSync(file)) continue;
    const rel = relative(DIST, file).split(sep).join("/");
    const text = readFileSync(file, "utf8");
    if (rel !== GUIDE_PAGE && text.includes(GUIDE_PDF_FILE)) problems.push(`${rel}: mentions the gated guide PDF (only ${GUIDE_PAGE} may)`);
    if (/google-profile-checklist\.pdf/.test(text)) problems.push(`${rel}: mentions the old guessable guide PDF name`);
  }
}
if (problems.length) {
  console.error("CSP inventory failed:\n  " + [...new Set(problems)].join("\n  "));
  process.exit(1);
}

const tmpl = readFileSync(join(ROOT, "_src", "headers.tmpl"), "utf8").replace(/\r\n/g, "\n");
const out = tmpl.replace("{{SCRIPT_HASHES}}", [...hashes.keys()].sort().join(" ")).replace("{{GUIDE_PDF_PATH}}", GUIDE_PDF_PATH);
if (/\{\{/.test(out)) throw new Error("unfilled placeholder in headers template");
writeFileSync(join(DIST, "_headers"), out);

const count = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(join(d, e.name)) : 1), 0);
console.log(`dist/: ${count(DIST)} files, ${htmlFiles.length} pages, ${hashes.size} inline-script hashes`);
for (const [h, f] of hashes) console.log("  ", h.slice(0, 24) + "...", "first seen in", f);
