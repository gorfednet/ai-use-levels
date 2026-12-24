import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/run-node-tests.mjs', import.meta.url))
const head = "import { test } from 'node:test'\n"
const passing = `${head}test('a', () => {})\ntest('b', () => {})\n`

function run(files, ...extra) {
  const dir = mkdtempSync(join(tmpdir(), 'rnt-'))
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body)
  return spawnSync(process.execPath, [script, '--dir', dir, ...extra], { encoding: 'utf8' })
}

test('sums the tests of every file and passes at the floor', () => {
  const r = run({ 'x.test.mjs': passing, 'y.test.mjs': passing }, '--min', '4')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /4 executed, 0 skipped, 0 failed \(floor 4\), 2 files/)
})

test('fails one below the floor, and without a floor', () => {
  assert.equal(run({ 'x.test.mjs': passing }, '--min', '3').status, 1)
  assert.equal(run({ 'x.test.mjs': passing }).status, 1)
})

// Writes a report with no end to the path the runner gave this file, then exits 0.
const unfinished = `import { writeFileSync } from 'node:fs'
const flag = '--test-reporter-destination='
const report = process.execArgv.filter((a) => a.startsWith(flag)).at(-1).slice(flag.length)
process.on('exit', () => writeFileSync(report, '<testsuites><testcase name="c"/>'))
`

// Row 1.695: Node 22 ends these with exit code 0 and no failed test. The timer in `held` ends by itself.
const hooks = "import { after, afterEach, before, beforeEach, describe, test } from 'node:test'\n"
const boom = "throw new Error('planted')"
const held = 'new Promise(() => { setTimeout(() => {}, 300) })'
const inDescribe = (body) => `describe('d', () => {\n${body}\n})\n`
const withAfter = (hook) => `after(${hook})\ntest('one', () => {})\n`
// Node 24 exits 1 for a hook that fails in a describe, so there the exit code catches it.
const notOk = /a test, a hook or a describe is `not ok`|node exited 1/
// In a describe Node 22 reports the hook that never settles; Node 24 waits on it, so there the limit ends it.
const notOkOrLimit = /a test, a hook or a describe is `not ok`|still running/
// Forks a child that ends its own hooks, then never ends its own.
const forks = `${hooks}import { fork } from 'node:child_process'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'
test('starts one', async () => {
  const kid = new URL('./kid.mjs', import.meta.url)
  writeFileSync(kid, '')
  await once(fork(kid), 'exit')
})
after(() => new Promise(() => {}))
`

// Each bad file sits beside a good one that meets the floor alone, so only the bad file turns it red.
const bad = {
  'a load-time throw before any test': [`throw new Error('load')\n`, /node exited/],
  'a load-time throw after the first test': [`${passing}throw new Error('load')\n`, /node exited/],
  'a failing test': [`${head}test('c', () => { throw new Error('no') })\n`, /node exited/],
  'an exit 0 partway through': [`${head}test('c', () => process.exit(0))\n`, /report|ran no test/],
  'an unfinished report': [unfinished, /the report is unfinished/],
  'a file with no test': ['export {}\n', /no report was written|ran no test/],
  'a file of skipped tests only': [`${head}test.skip('c', () => {})\n`, /ran no test/],
  'an after hook that throws': [hooks + withAfter(`() => { ${boom} }`), /not ok/],
  'an after hook that never settles': [hooks + withAfter('() => new Promise(() => {})'), /a top-level after hook never ended/],
  'an after hook that never settles while a timer holds the process': [hooks + withAfter(`() => ${held}`), /a top-level after hook never ended/],
  'an after hook that never settles, in a file whose child ended its own hooks': [forks, /a top-level after hook never ended/],
  'an after hook that throws, in a describe': [hooks + inDescribe(withAfter(`() => { ${boom} }`)), notOk],
  'an after hook that throws, in a describe in a describe': [hooks + inDescribe(inDescribe(withAfter(`() => { ${boom} }`))), notOk],
  'an after hook that passes its own timeout, in a describe': [hooks + inDescribe(withAfter(`() => ${held}, { timeout: 50 }`)), notOk],
  'an after hook that never settles, in a describe': [hooks + inDescribe(withAfter('() => new Promise(() => {})')), notOkOrLimit],
  'an after hook that never settles while a timer holds the process, in a describe': [hooks + inDescribe(withAfter(`() => ${held}`)), notOkOrLimit],
}
for (const [what, [body, why]] of Object.entries(bad)) {
  test(`${what} is red`, () => {
    const r = run({ 'good.test.mjs': passing, 'bad.test.mjs': body }, '--min', '2', '--timeout-ms', '10000')
    assert.equal(r.status, 1, r.stdout + r.stderr)
    assert.match(r.stderr, new RegExp(`bad\\.test\\.mjs: .*(?:${why.source})`))
    assert.match(r.stderr, /1 of 2 files failed/)
  })
}

test('near-miss: hooks that end, and "not ok" in what a test prints, its name or its diagnostics, pass', () => {
  const line = `not ok 2 - x\\n  ---\\n  failureType: 'hookFailed'\\n  ...\\nnot ok 3 - y`
  const noisy = `${hooks}
for (const hook of [before, beforeEach, afterEach, after]) hook(async () => { console.log("${line}") })
test("${line}", (t) => { t.diagnostic("${line}"); console.log("${line}"); console.error("${line}") })
describe("${line}", () => { after(() => {}); test("    ${line}", () => {}) })
test("d\u2028not ok 1", () => {})
`
  const r = run({ 'x.test.mjs': noisy }, '--min', '3')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /3 executed, 0 skipped, 0 failed/)
})

test('a file that hangs is killed and named', () => {
  const r = run({ 'hang.test.mjs': 'setInterval(() => {}, 1000)\n' }, '--min', '1', '--timeout-ms', '2000')
  assert.equal(r.status, 1)
  assert.match(r.stderr, /hang\.test\.mjs: still running/)
})

test('a directory with no test file is red', () => {
  assert.equal(run({ 'readme.txt': '' }, '--min', '1').status, 1)
})
