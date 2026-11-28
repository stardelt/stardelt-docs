// Publishes the update feed an instance reads when an administrator presses
// "Check for updates": static/releases.json, served at https://stardelt.io/releases.json.
// Generated at build time from the product's GitHub releases. A failed fetch is not a failed
// build: the committed copy stays, so the site always answers with a valid feed.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const REPO = 'stardelt/stardelt';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const OUT = path.resolve('static/releases.json');
const TAG = /^v(\d+)\.(\d+)\.(\d+)(-.+)?$/;

// Semver precedence of two prerelease strings: -1 when a is lower than b.
function comparePrerelease(a, b) {
  const left = a.split('.');
  const right = b.split('.');
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    if (i >= left.length) return -1;
    if (i >= right.length) return 1;
    const leftNumeric = /^\d+$/.test(left[i]);
    const rightNumeric = /^\d+$/.test(right[i]);
    if (leftNumeric && rightNumeric) {
      const diff = Number(left[i]) - Number(right[i]);
      if (diff !== 0) return diff < 0 ? -1 : 1;
      continue;
    }
    if (leftNumeric) return -1;
    if (rightNumeric) return 1;
    if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  }
  return 0;
}

// Semver precedence of two tags: -1 when a is lower than b.
function compareTags(a, b) {
  const left = TAG.exec(a);
  const right = TAG.exec(b);
  for (let i = 1; i <= 3; i += 1) {
    const diff = Number(left[i]) - Number(right[i]);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  const leftPre = left[4] ? left[4].slice(1) : null;
  const rightPre = right[4] ? right[4].slice(1) : null;
  if (leftPre === null && rightPre === null) return 0;
  if (leftPre === null) return 1;
  if (rightPre === null) return -1;
  return comparePrerelease(leftPre, rightPre);
}

export function feed(releases) {
  const entries = releases
    .filter((release) => !release.draft && TAG.test(release.tag_name || ''))
    .map((release) => {
      const tag = release.tag_name;
      return {
        tag,
        entry: {
          version: tag.slice(1),
          releasedAt: release.published_at,
          notesUrl: release.html_url,
          versionsUrl: `https://github.com/${REPO}/releases/download/${tag}/versions.yaml`,
          prerelease: Boolean(release.prerelease) || /-.+$/.test(tag),
        },
      };
    });
  entries.sort((a, b) => {
    const order = compareTags(a.tag, b.tag);
    return order === 0 ? 0 : -order;
  });
  return {schema: 1, releases: entries.map((entry) => entry.entry)};
}

async function main() {
  let releases;
  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'stardelt-docs-build',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const response = await fetch(API, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status}`);
    }
    releases = await response.json();
    if (!Array.isArray(releases)) {
      throw new Error('no release list in the answer');
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`release-feed: could not read the releases (${reason}); the committed copy stays`);
    return;
  }

  const result = feed(releases);
  if (result.releases.length === 0) {
    console.warn('release-feed: no product release in the answer; the committed copy stays');
    return;
  }
  await fs.mkdir(path.dirname(OUT), {recursive: true});
  await fs.writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
  console.log(`release-feed: ${result.releases.length} release(s), newest ${result.releases[0].version}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  await main().catch((error) => {
    // Never fail the build over the feed: the committed copy is still valid.
    console.warn(`release-feed: ${error instanceof Error ? error.message : String(error)}`);
  });
}
