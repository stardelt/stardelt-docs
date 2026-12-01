// Every cross-doc link inside docs/ is a relative file link, so a versioned build keeps it inside
// its own version (stardelt/stardelt-docs#1145). `project/` and `src/` are not versioned and may
// keep absolute `/docs/...` links.
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2] || 'docs';
// A static asset is not a page and is not versioned by `docs:version`; it stays an absolute URL.
const asset = /\.(json|ya?ml|txt|csv|parquet|png|svg|ipynb)$/;
let pages = 0;
const bad = [];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
  const p = path.join(dir, entry.name);
  if (entry.isDirectory()) return walk(p);
  if (!/\.mdx?$/.test(entry.name)) return;
  pages += 1;
  fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
    for (const match of line.matchAll(/\]\(\/docs\/([^)\s#]+)/g)) {
      if (!asset.test(match[1])) bad.push(`${p}:${i + 1}: /docs/${match[1]}`);
    }
  });
});

walk(root);
if (bad.length) {
  bad.forEach((b) => console.error(b));
  console.error(`FAIL ${bad.length} absolute /docs link(s) in ${pages} pages: use the relative page file`);
  process.exit(1);
}
console.log(`ok: ${pages} pages, no absolute /docs links`);

