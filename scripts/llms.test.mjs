import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import { frontMatter, pageOf, renderFull, renderIndex } from './llms.mjs'

const DOC = path.join(process.cwd(), 'docs/getting-started/quickstart.md')

test('front matter is parsed as strings and the body follows it', () => {
  const source = '---\ntitle: "Quickstart"\nslug: /getting-started/quickstart\n---\n\n# Quickstart\n\nInstall.\n'
  const { data, body } = frontMatter(source)
  assert.equal(data.title, 'Quickstart')
  assert.equal(data.slug, '/getting-started/quickstart')
  assert.equal(body.trim(), '# Quickstart\n\nInstall.')
})

test('a page is its slug and its description, or its path without one', () => {
  const page = pageOf(DOC, '---\ntitle: Quickstart\nslug: /getting-started/quickstart\ndescription: Fifteen minutes.\n---\n\n# Quickstart\n')
  assert.equal(page.url, '/docs/getting-started/quickstart')
  assert.equal(page.title, 'Quickstart')
  assert.equal(page.description, 'Fifteen minutes.')
})

test('the index has a group per folder and one link per page', () => {
  const pages = [
    { title: 'A', description: 'a', url: '/docs/operations/a', body: 'A' },
    { title: 'B', description: '', url: '/docs/getting-started/b', body: 'B' },
  ]
  const index = renderIndex(pages)
  assert.match(index, /^# stardelt documentation\n/)
  assert.match(index, /## Getting started\n\n- \[B\]\(https:\/\/stardelt\.io\/docs\/getting-started\/b\)\n/)
  assert.match(index, /## Operations\n\n- \[A\]\(https:\/\/stardelt\.io\/docs\/operations\/a\): a\n/)
})

test('the full file carries every body', () => {
  const full = renderFull([{ title: 'A', url: '/docs/a', body: 'Hello' }])
  assert.match(full, /## A/)
  assert.match(full, /https:\/\/stardelt\.io\/docs\/a/)
  assert.match(full, /Hello/)
})
