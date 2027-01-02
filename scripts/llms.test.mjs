import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { frontMatter, pageOf, pages, renderFull, renderIndex } from './llms.mjs'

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

test('the full file resolves a relative page link to an absolute URL', () => {
  const pages = [
    { title: 'A', url: '/docs/a', file: path.join(process.cwd(), 'docs/a.md'), body: 'See [B](b.md#top).' },
    { title: 'B', url: '/docs/b', file: path.join(process.cwd(), 'docs/b.md'), body: 'B' },
  ]
  assert.match(renderFull(pages), /\[B\]\(https:\/\/stardelt\.io\/docs\/b#top\)/)
})

test('the docs root page lands in a named group, not an empty heading', () => {
  const index = renderIndex([{ title: 'Documentation', description: '', url: '/docs/', body: '' }])
  assert.match(index, /## General\n/)
})

test('a page under an index.md gets the folder route, not /index', () => {
  const page = pageOf(path.join(process.cwd(), 'docs/reference/resources/index.md'), '# Resources\n')
  assert.equal(page.url, '/docs/reference/resources')
})

test('drafts and unlisted pages stay out of the index', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'llms-pages-'))
  try {
    await fs.writeFile(path.join(dir, 'a.md'), '---\ntitle: A\n---\n# A\n')
    await fs.writeFile(path.join(dir, 'b.md'), '---\ntitle: B\ndraft: true\n---\n# B\n')
    await fs.writeFile(path.join(dir, 'c.md'), '---\ntitle: C\nunlisted: true\n---\n# C\n')
    const got = await pages(dir)
    assert.deepEqual(got.map((page) => page.title), ['A'])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('release words are filled in the full file and the index', () => {
  const words = { tag: 'v9.9.9', version: '9.9.9', python: '9.9.9', ref: 'main' }
  const pages = [{ title: 'Install @tag@', description: 'uses @python@', url: '/docs/a', body: 'See https://github.com/stardelt/stardelt/blob/@ref@/README.md for @tag@.' }]
  const full = renderFull(pages, words)
  assert.match(full, /## Install v9\.9\.9/)
  assert.match(full, /blob\/main\/README\.md for v9\.9\.9/)
  assert.doesNotMatch(full, /@(tag|version|python|ref)@/)
  const index = renderIndex(pages, words)
  assert.match(index, /Install v9\.9\.9.*uses 9\.9\.9/)
})
