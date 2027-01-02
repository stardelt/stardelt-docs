// Publishes the docs as one index for assistants (https://llmstxt.org) and one full-text file:
// build/llms.txt and build/llms-full.txt, served at https://stardelt.io/llms.txt and
// https://stardelt.io/llms-full.txt. Generated after `docusaurus build`, so it cannot be stale.
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const DOCS = path.resolve('docs')
const BUILD = path.resolve('build')
const ORIGIN = 'https://stardelt.io'
const RELEASE_KEYS = ['tag', 'version', 'python', 'ref']
const LITERAL_RELEASE_WORD = /@(tag|version|python|ref)@/

/** The release words `@tag@`, `@version@`, `@python@` and `@ref@`, from docs/_release.json, as src/remark/release-words.mjs reads them. */
export async function releaseWords(file = path.join(DOCS, '_release.json')) {
  const words = JSON.parse(await fs.readFile(file, 'utf8'))
  for (const key of RELEASE_KEYS) {
    if (typeof words[key] !== 'string' || words[key] === '') throw new Error(`${file}: "${key}" is missing`)
  }
  return words
}

/** Fill the release words in a string. */
export function fillReleaseWords(text, words) {
  return text.replace(/@(tag|version|python|ref)@/g, (_, key) => words[key])
}

/** The front matter of one Markdown file, as a flat map of strings, and the body after it. */
export function frontMatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  if (!match) return { data: {}, body: source }
  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z_]+):\s*(.*)$/)
    if (pair) data[pair[1]] = pair[2].replace(/^["']|["']$/g, '')
  }
  return { data, body: source.slice(match[0].length) }
}

/** One docs page as the two files read it. */
export function pageOf(file, source) {
  const { data, body } = frontMatter(source)
  const relative = path.relative(DOCS, file).replace(/\\/g, '/').replace(/\.mdx?$/, '')
  const fallback = relative.replace(/\/index$/, '')
  const slug = data.slug ?? `/${fallback}`
  const h1 = body.match(/^#\s+(.+)$/m)
  return {
    title: data.title ?? (h1 ? h1[1] : path.basename(relative)),
    description: data.description ?? '',
    url: path.posix.join('/docs', slug),
    body: body.trim(),
    file,
    draft: data.draft === 'true' || data.unlisted === 'true',
  }
}

/** Every page under `docs/`, sorted by URL; drafts and unlisted pages stay out. */
export async function pages(dir = DOCS) {
  const out = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await pages(full)))
    else if (/\.mdx?$/.test(entry.name)) out.push(pageOf(full, await fs.readFile(full, 'utf8')))
  }
  return out.filter((page) => !page.draft).sort((a, b) => a.url.localeCompare(b.url))
}

/** `Getting started` from `getting-started`. */
function groupName(url) {
  const segment = url.split('/')[2] || 'general'
  return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ')
}

export function renderIndex(pages, words = null) {
  const lines = [
    '# stardelt documentation',
    '',
    '> stardelt is an open-source data platform that runs in your own Kubernetes cluster:',
    '> Trino, Iceberg, Lakekeeper, Airflow, Superset and Nova, with a governed path to the data.',
    '',
  ]
  const groups = new Map()
  for (const page of pages) {
    const group = groupName(page.url)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(page)
  }
  for (const group of [...groups.keys()].sort()) {
    lines.push(`## ${group}`, '')
    for (const page of groups.get(group)) {
      const title = words ? fillReleaseWords(page.title, words) : page.title
      const description = page.description ? `: ${words ? fillReleaseWords(page.description, words) : page.description}` : ''
      lines.push(`- [${title}](${ORIGIN}${page.url})${description}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

export function renderFull(pages, words = null) {
  // A page link that names a file is relative for the versioned build; the flat file has no base
  // URL, so resolve it to the page's absolute URL (or leave it alone when it names no page).
  const byFile = new Map(pages.filter((page) => page.file).map((page) => [path.resolve(page.file), page]));
  const resolve = (page, body) => body.replace(
    /\]\((?!\/|#|[a-z][a-z0-9+.-]*:)([^)\s#]+\.mdx?)(#[^)\s]*)?\)/gi,
    (match, target, anchor = '') => {
      const hit = byFile.get(path.resolve(path.dirname(page.file), target));
      return hit ? `](${ORIGIN}${hit.url}${anchor})` : match;
    },
  );
  const fill = (text) => (words ? fillReleaseWords(text, words) : text);
  const parts = ['# stardelt documentation', ''];
  for (const page of pages) {
    const body = fill(page.body);
    parts.push('---', '', `## ${fill(page.title)}`, '', `${ORIGIN}${page.url}`, '', page.file ? resolve(page, body) : body, '');
  }
  return parts.join('\n');
}

async function main() {
  await fs.access(BUILD).catch(() => {
    console.error('llms: build/ is missing — run this after `docusaurus build`')
    process.exit(1)
  })
  const all = await pages()
  const words = await releaseWords()
  const index = renderIndex(all, words)
  const full = renderFull(all, words)
  if (LITERAL_RELEASE_WORD.test(index) || LITERAL_RELEASE_WORD.test(full)) {
    console.error('llms: unexpanded release word left in the generated files (docs/_release.json)')
    process.exit(1)
  }
  await fs.writeFile(path.join(BUILD, 'llms.txt'), index)
  await fs.writeFile(path.join(BUILD, 'llms-full.txt'), full)
  console.log(`llms: ${all.length} pages`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
