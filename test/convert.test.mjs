import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { convert, entryOf } from '../src/convert.mjs'

const at = date => Date.parse(`${date}T12:00:00Z`) / 1000
const commit = (group, message, { scope = null, date = '2026-12-01', footers = [] } = {}) =>
  ({ id: 'abc123', group, message, scope, footers, author: { email: 'me@example.com' }, committer: { email: 'me@example.com', timestamp: at(date) } })
const release = (version, date, commits) => ({ version, timestamp: version ? at(date) : null, commits })
const foot = (token, value) => ({ token, value })

test('built and fixed are split, and untagged work after the last version is left out', () => {
  const d = convert([release(null, '', [commit('add', 'secret')]), release('v1', '2026-12-02', [commit('add', 'a thing.'), commit('fix', 'a bug')])], { name: 'x' })
  assert.deepEqual(d.releases, [{ version: 'v1', date: '2026-12-02', built: 1, fixed: 1,
    changes: [{ type: 'add', scope: 'other', title: 'A thing' }], fixes: [{ scope: 'other', title: 'A bug' }] }])
})

test('nothing private leaves: no emails, hashes or other footers', () => {
  const d = convert([release('v1', '2026-12-02', [commit('add', 'a', { footers: [foot('Claude-Session', 'https://example.com/s')] })])], { name: 'x' })
  assert.doesNotMatch(JSON.stringify(d), /example\.com|abc123/)
})

test('Release-note replaces or skips a title, Since marks an open problem', () => {
  assert.equal(entryOf(commit('add', 'x', { footers: [foot('Release-note', 'Nicer words')] })).title, 'Nicer words')
  assert.equal(entryOf(commit('add', 'x', { footers: [foot('Release-note', 'skip')] })), null)
  assert.equal(entryOf(commit('fix', 'x', { footers: [foot('Since', 'v1')] })).since, 'v1')
})

test('excluded scopes are dropped, areas renamed, removals are changes', () => {
  const config = { exclude: ['server'], areas: { mic: 'listening' } }
  assert.equal(entryOf(commit('add', 'x', { scope: 'server' }), config), null)
  assert.equal(entryOf(commit('add', 'x', { scope: 'mic' }), config).scope, 'listening')
  assert.equal(entryOf(commit('add', 'drop the panel')).type, 'change')
})

test('titles rewords or drops commits that are already pushed', () => {
  const config = { titles: { 'Add a PATCH route': 'Rename a take', 'Pin deps': false } }
  assert.equal(entryOf(commit('add', 'add a PATCH route.'), config).title, 'Rename a take')
  assert.equal(entryOf(commit('fix', 'pin deps'), config), null)
})

test('history by month stops where the first version starts', () => {
  const old = [commit('add', 'nov', { date: '2026-11-05' }), commit('add', 'dec', { date: '2026-12-10' })]
  const versions = context => convert(context, { name: 'x', history: 'month' }).releases.map(r => r.version)
  assert.deepEqual(versions([release(null, '', old)]), ['Dec 2026', 'Nov 2026'])
  assert.deepEqual(versions([release('v1', '2026-12-15', old)]), ['v1', 'Nov 2026'])
})

test('a long release is cut to the limit across areas, with true totals', () => {
  const many = Array.from({ length: 20 }, (_, i) => commit('add', `big ${i}`, { scope: 'big' }))
  const [r] = convert([release('v1', '2026-12-02', [...many, commit('add', 'small', { scope: 'small' })])], { name: 'x', limit: 5 }).releases
  assert.equal(r.built, 21)
  assert.equal(r.changes.length, 5)
  assert.ok(r.changes.some(c => c.scope === 'small'))
})

test('never more than eight areas', () => {
  const list = Array.from({ length: 12 }, (_, i) => commit('add', `t${i}`, { scope: `s${i}` }))
  const [r] = convert([release('v1', '2026-12-02', list)], { name: 'x' }).releases
  assert.equal(new Set(r.changes.map(c => c.scope)).size, 8)
})

test('end to end through git-cliff, with date versions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-tower-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { cwd: dir })
  git('init', '-q')
  for (const [subject, tag] of [['add(zones): group zones', 'V20261104'], ['hotfix(zones): volume jumped', ''], ['build: package it', ''], ['improve: faster', 'V20261215']]) {
    git('commit', '-q', '--allow-empty', '-m', subject)
    if (tag) git('tag', tag)
  }
  writeFileSync(join(dir, '.release-tower.json'), '{ "name": "driver" }')
  const out = execFileSync(process.execPath, [new URL('../src/cli.mjs', import.meta.url).pathname, '--repo', dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  assert.deepEqual(JSON.parse(out).releases.map(r => [r.version, r.changes.map(c => c.title), r.fixes.map(f => f.title)]),
    [['V20261215', ['Faster'], ['Volume jumped']], ['V20261104', ['Group zones'], []]])
})

test('the element imports where there is no DOM', async () => {
  assert.ok((await import('../src/element.js')).ReleaseTower)
})
