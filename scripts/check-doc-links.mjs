// Every cross-doc link inside docs/ is a relative file link, so a versioned build keeps it inside
// its own version (stardelt/stardelt-docs#1145). `project/` and `src/` are not versioned and may
// keep absolute `/docs/...` links.
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2] || 'docs';

// Static files are served from static/ and are not versioned: an absolute `/docs/...` link to one
// is allowed. Follow the filesystem, not the URL suffix: a page may have a slug ending in `.json`.
const isStatic = (url) => fs.existsSync(path.join('static', url));

// An absolute `/docs` link in the page source: an inline markdown link, an MDX `to`/`href` prop or
// a reference definition. The URL stops at a space, a quote or the closing bracket.
const ABSOLUTE = [
  /\]\(\/docs(\/[^)\s"']*)?/g,
  /\b(?:to|href)=["']\/docs(\/[^"']*)?["']/g,
  /^\s*\[[^\]]+\]:\s*\/docs(\/[^\s]*)?/g,
];

// A link to a page file must name a file that exists; a typo would otherwise only fail the build.
const RELATIVE = /\]\((?!\/|#|[a-z][a-z0-9+.-]*:)([^)\s#]+\.mdx?)(#[^)\s]*)?\)/gi;

let pages = 0;
const bad = [];
const badTargets = [];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
  const p = path.join(dir, entry.name);
  if (entry.isDirectory()) return walk(p);
  if (!/\.mdx?$/.test(entry.name)) return;
  pages += 1;
  fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
    for (const pattern of ABSOLUTE) {
      for (const match of line.matchAll(pattern)) {
        const url = `/docs${match[1] || ''}`;
        const clean = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/docs';
        if (!isStatic(clean)) bad.push(`${p}:${i + 1}: ${url}`);
      }
    }
    for (const match of line.matchAll(RELATIVE)) {
      if (!fs.existsSync(path.resolve(path.dirname(p), match[1]))) {
        badTargets.push(`${p}:${i + 1}: ${match[1]}`);
      }
    }
  });
});

walk(root);
if (bad.length || badTargets.length) {
  bad.forEach((b) => console.error(b));
  badTargets.forEach((b) => console.error(b));
  if (bad.length) {
    console.error(`FAIL ${bad.length} absolute /docs link(s) in ${pages} pages: use the relative page file`);
  }
  if (badTargets.length) {
    console.error(`FAIL ${badTargets.length} relative link(s) in ${pages} pages that name no file`);
  }
  process.exit(1);
}
console.log(`ok: ${pages} pages, no absolute /docs links`);
