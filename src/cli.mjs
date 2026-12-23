#!/usr/bin/env node
// release-tower [--config .release-tower.json] [--repo .] [--out releases.json]
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { convert } from './convert.mjs'

const { values } = parseArgs({ options: {
  repo: { type: 'string', default: '.' },
  config: { type: 'string' },
  out: { type: 'string' },
} })

const config = JSON.parse(readFileSync(values.config ?? resolve(values.repo, '.release-tower.json'), 'utf8'))
const cliff = fileURLToPath(new URL('../cliff.toml', import.meta.url))
const context = execFileSync('git-cliff', ['--config', cliff, '--context'], {
  cwd: values.repo, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'],
})
const data = convert(JSON.parse(context), config)
if (!data.releases.length) {
  console.error('No releases found: push a version tag, or set "history": "month" in the config.')
  process.exit(1)
}
const json = `${JSON.stringify(data, null, 2)}\n`
if (values.out) writeFileSync(values.out, json)
else process.stdout.write(json)
console.error(`${data.name}: ${data.releases.length} releases, ${data.releases.reduce((n, r) => n + r.built, 0)} built, ${data.releases.reduce((n, r) => n + r.fixed, 0)} fixed`)
