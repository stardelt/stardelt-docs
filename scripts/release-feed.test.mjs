// Tests for scripts/release-feed.mjs. Run with: node scripts/release-feed.test.mjs
import assert from 'node:assert/strict';
import {feed} from './release-feed.mjs';

const releases = [
  {
    tag_name: 'v0.0.4',
    published_at: '2026-11-26T07:56:56Z',
    html_url: 'https://github.com/stardelt/stardelt/releases/tag/v0.0.4',
    prerelease: false,
    draft: false,
  },
  {
    tag_name: 'v0.0.5-rc1',
    published_at: '2026-11-27T09:00:00Z',
    html_url: 'https://github.com/stardelt/stardelt/releases/tag/v0.0.5-rc1',
    prerelease: true,
    draft: false,
  },
  {
    tag_name: 'v0.0.5',
    published_at: '2026-11-27T12:00:00Z',
    html_url: 'https://github.com/stardelt/stardelt/releases/tag/v0.0.5',
    prerelease: false,
    draft: false,
  },
  {
    tag_name: 'v0.0.6',
    published_at: '2026-11-27T15:00:00Z',
    html_url: 'https://github.com/stardelt/stardelt/releases/tag/v0.0.6',
    prerelease: false,
    draft: true,
  },
  {
    tag_name: 'python/jupyterlab-v0.2.0',
    published_at: '2026-11-25T08:00:00Z',
    html_url: 'https://github.com/stardelt/stardelt/releases/tag/python/jupyterlab-v0.2.0',
    prerelease: false,
    draft: false,
  },
];

const result = feed(releases);

assert.equal(result.schema, 1, 'schema is 1');
assert.deepEqual(
  result.releases.map((release) => release.version),
  ['0.0.5', '0.0.5-rc1', '0.0.4'],
  'newest first, a final release before its own prereleases, draft and non-product tags gone',
);
assert.deepEqual(result.releases[0], {
  version: '0.0.5',
  releasedAt: '2026-11-27T12:00:00Z',
  notesUrl: 'https://github.com/stardelt/stardelt/releases/tag/v0.0.5',
  versionsUrl: 'https://github.com/stardelt/stardelt/releases/download/v0.0.5/versions.yaml',
  prerelease: false,
});
assert.equal(result.releases[1].prerelease, true, 'a prerelease tag is marked');
assert.equal(result.releases[2].prerelease, false, 'a final release is not marked');
assert.equal(
  result.releases[2].versionsUrl,
  'https://github.com/stardelt/stardelt/releases/download/v0.0.4/versions.yaml',
  'the asset URL names the tag',
);
assert.deepEqual(feed([]), {schema: 1, releases: []}, 'an empty list is an empty feed');

console.log('ok: release-feed tests');
