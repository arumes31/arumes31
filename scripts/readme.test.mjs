import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cut, derive, pictures, readme, streaks } from './readme.mjs';

const days = (counts, start = '2026-01-01') => counts.map((count, i) => ({ date: new Date(Date.parse(start) + i * 864e5).toISOString().slice(0, 10), count }));
const repo = (name, extra = {}) => ({
  name, url: `https://github.com/arumes31/${name}`, description: 'Does <things> & more', createdAt: '2026-02-03T00:00:00Z', isArchived: false, stargazerCount: 1,
  primaryLanguage: { name: 'Go' }, languages: { edges: [{ size: 1000, node: { name: 'Go' } }] }, pullRequests: { totalCount: 2 },
  defaultBranchRef: { target: { history: { totalCount: 10 } } }, ...extra,
});
const data = (repos, counts = Array(370).fill(3)) => derive({ repos, calendar: days(counts), history: days(counts), pullRequests: 5, merged: 4 }, [{ label: 'tools', projects: { known: 'A known tool' } }]);

const monitor = (d) => Object.values(pictures(d)).join('');

test('streaks: an empty last day does not end the run, an empty day before it does', () => {
  assert.deepEqual(streaks(days([1, 1, 1, 0, 1, 1, 0])), { current: 2, longest: 3 });
  assert.deepEqual(streaks(days([1, 1, 0, 0])), { current: 0, longest: 2 });
  assert.deepEqual(streaks(days([1, 0, 1]).reverse()), { current: 1, longest: 1 });
});

test('cut keeps short text and shortens long text at a word', () => {
  assert.equal(cut('short', 10), 'short');
  assert.equal(cut('one two three four', 12), 'one two…');
});

test('a repository missing from projects.json is listed as new; the profile and empty repositories are not listed', () => {
  const d = data([repo('known'), repo('unlisted'), repo('arumes31'), repo('empty', { defaultBranchRef: null })]);
  assert.deepEqual(d.projects.map((p) => [p.name, p.group]), [['known', 'tools'], ['unlisted', 'new']]);
  assert.deepEqual(d.groups, ['tools', 'new']);
  assert.match(readme(d), /<b>new<\/b>\n {3}└─ <a href="https:\/\/github\.com\/arumes31\/unlisted">/);
});

test('the unfinished current day counts for the streak only', () => {
  const d = data([repo('known')], [...Array(369).fill(3), 1]);
  assert.equal(d.asOf, '2027-01-04');
  assert.equal(d.total, 369 * 3);
  assert.equal(d.streak.current, 370);
});

test('long words and names stay inside their columns', () => {
  const d = data([repo('n'.repeat(90), { description: `See https://example.com/${'x'.repeat(120)}` })]);
  const lines = [...monitor(d).matchAll(/<text x="28" y="\d+" font-size="12">([^<]*)</g)].map((m) => m[1].length);
  assert.ok(lines.length > 2 && Math.max(...lines) <= 50);
  assert.match(readme(d), /<\/a> {2}See/);
});

test('sorting moves every row to its place by pull requests and by name, with archived projects always last', () => {
  const d = data([repo('b', { pullRequests: { totalCount: 1 } }), repo('c', { pullRequests: { totalCount: 9 } }), repo('a', { pullRequests: { totalCount: 5 } }),
    repo('A', { isArchived: true, stargazerCount: 99, pullRequests: { totalCount: 99 }, defaultBranchRef: { target: { history: { totalCount: 99 } } } })]);
  const rows = [...monitor(d).matchAll(/class="row" style="--prs:(-?\d+)px;--name:(-?\d+)px">.*?font-weight="700">(\w+)</g)];
  const order = (k) => rows.map((m, i) => [i + m[k] / 17, m[3]]).sort((x, y) => x[0] - y[0]).map(([, name]) => name).join('');
  assert.equal(rows.at(-1)[3], 'A');
  assert.equal(order(1), 'cabA');
  assert.equal(order(2), 'abcA');
});

test('age is in days, and never negative for a repository created today', () => {
  const d = data([repo('old'), repo('today', { createdAt: '2027-01-05T09:00:00Z' })]);
  assert.equal(d.asOf, '2027-01-04');
  assert.deepEqual([...monitor(d).matchAll(/>(-?\d+)d</g)].map((m) => m[1]).slice(-2), ['335', '0']);
});

test('each card links to its own repository and is a file that exists', () => {
  const d = data(['a', 'b', 'c'].map((name, i) => repo(name, { stargazerCount: 9 - i }))), files = pictures(d);
  const links = [...readme(d).matchAll(/<a href="[^"]*\/(\w+)"><img src="assets\/(card-\d\.svg)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(links, [['a', 'card-1.svg'], ['b', 'card-2.svg'], ['c', 'card-3.svg']]);
  for (const [name, file] of links) assert.match(files[file], new RegExp(`aria-label="${name}"`));
});

test('output is complete and escaped, also without activity, language or description', () => {
  const bare = repo('bare', { description: null, primaryLanguage: null, languages: { edges: [] }, isArchived: true });
  for (const d of [data([repo('known'), bare]), data([bare], Array(370).fill(0))]) {
    const out = monitor(d) + readme(d);
    assert.doesNotMatch(out, /NaN|undefined|null|Infinity|<things>/);
    assert.doesNotMatch(readme(d).trimEnd(), /\n\s*\n/, 'a blank line would end the HTML block');
  }
});
