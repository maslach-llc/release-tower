// git-cliff's `--context` JSON in, the tower's release list out. Pure: no git, no files.
//
// Only titles, areas, versions and dates leave this function. Authors, emails, hashes, commit
// bodies and other footers never do, because the result is published.

const ORDER = ['add', 'improve', 'change']
const MAX_AREAS = 8 // the element has eight area colours
const OTHER = 'other'

const day = ts => new Date(ts * 1000).toISOString().slice(0, 10)
const monthName = key => new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function footer(commit, token) {
  return commit.footers?.find(f => f.token.toLowerCase() === token)?.value.trim()
}

function tidy(title) {
  const t = title.split('\n')[0].trim().replace(/\.$/, '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** One commit as a tower entry, or null when it must not be shown. */
export function entryOf(commit, { exclude = [], areas = {}, titles = {} } = {}) {
  const note = footer(commit, 'release-note')
  if (note?.toLowerCase() === 'skip') return null
  const title = tidy(note || commit.message)
  const reworded = titles[title] ?? title
  if (reworded === false) return null
  if (commit.scope && exclude.includes(commit.scope)) return null
  const since = footer(commit, 'since')
  // "add: drop the old panel" takes something away, so it is a change, not something new
  const type = commit.group === 'add' && /^(drop|remove|hide)\b/i.test(commit.message) ? 'change' : commit.group
  return {
    type,
    scope: commit.scope ? (areas[commit.scope] ?? commit.scope) : OTHER,
    title: reworded,
    ...(since && { since }),
  }
}

// At most `limit` entries, taken from each area in turn so one busy area cannot fill the list.
// Within an area new things come before better ones, then newest first.
function pick(entries, limit) {
  if (entries.length <= limit) return entries
  const byArea = new Map()
  for (const e of [...entries].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type)))
    byArea.set(e.scope, [...(byArea.get(e.scope) ?? []), e])
  const queues = [...byArea.values()].sort((a, b) => b.length - a.length)
  const out = []
  for (let i = 0; out.length < limit; i++)
    for (const q of queues) if (q[i] && out.length < limit) out.push(q[i])
  return out
}

function byMonth(commits) {
  const months = new Map()
  for (const c of commits) {
    const key = day(c.committer.timestamp).slice(0, 7)
    months.set(key, [...(months.get(key) ?? []), c])
  }
  return [...months].sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, list]) => ({ key, version: monthName(key), date: key, commits: list }))
}

// Newest first. Work after the newest tag is not released yet, so it is left out. With
// `history: 'month'`, work from before the first tag is grouped by month.
function group(context, history) {
  const tagged = context.filter(r => r.version).map(r => ({ version: r.version, date: day(r.timestamp), commits: r.commits }))
  if (history !== 'month') return tagged
  if (!tagged.length) return byMonth(context.flatMap(r => r.commits))
  const first = tagged.at(-1)
  const month = first.date.slice(0, 7)
  const earlier = byMonth(first.commits).filter(m => m.key < month)
  const moved = new Set(earlier.flatMap(m => m.commits))
  first.commits = first.commits.filter(c => !moved.has(c))
  return [...tagged, ...earlier]
}

/**
 * @param {object[]} context `git cliff --context`
 * @param {{ name: string, history?: 'tags' | 'month', limit?: number, exclude?: string[], areas?: Record<string, string>, titles?: Record<string, string | false> }} config
 */
export function convert(context, config) {
  const { name, history = 'tags', limit = 12 } = config
  if (!name) throw new Error('config needs a name')
  const releases = group(context, history).map((r) => {
    const entries = r.commits.map(c => entryOf(c, config)).filter(Boolean)
    return { version: r.version, date: r.date, built: entries.filter(e => e.type !== 'fix'), fixed: entries.filter(e => e.type === 'fix') }
  }).filter(r => r.built.length || r.fixed.length)

  const count = new Map()
  for (const e of releases.flatMap(r => r.built)) count.set(e.scope, (count.get(e.scope) ?? 0) + 1)
  const named = [...count].filter(([a]) => a !== OTHER).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([a]) => a)
  const keep = new Set(named.length + (count.has(OTHER) ? 1 : 0) <= MAX_AREAS ? named : named.slice(0, MAX_AREAS - 1))
  const area = e => ({ ...e, scope: keep.has(e.scope) ? e.scope : OTHER })

  return {
    name,
    releases: releases.map(r => ({
      version: r.version,
      date: r.date,
      built: r.built.length,
      fixed: r.fixed.length,
      changes: pick(r.built.map(area), limit),
      fixes: pick(r.fixed.map(area), limit).map(({ type, ...f }) => f),
    })),
  }
}
