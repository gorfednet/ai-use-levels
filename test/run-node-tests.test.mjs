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

// Each bad file sits beside a good one that meets the floor alone, so only the bad file turns it red.
const bad = {
  'a load-time throw before any test': `throw new Error('load')\n`,
  'a load-time throw after the first test': `${passing}throw new Error('load')\n`,
  'a failing test': `${head}test('c', () => { throw new Error('no') })\n`,
  'an exit 0 partway through': `${head}test('c', () => process.exit(0))\n`,
  'a file with no test': 'export {}\n',
  'a file of skipped tests only': `${head}test.skip('c', () => {})\n`,
}
for (const [what, body] of Object.entries(bad)) {
  test(`${what} is red`, () => {
    const r = run({ 'good.test.mjs': passing, 'bad.test.mjs': body }, '--min', '2')
    assert.equal(r.status, 1, r.stdout + r.stderr)
    assert.match(r.stderr, /bad\.test\.mjs/)
  })
}

test('a file that hangs is killed and named', () => {
  const r = run({ 'hang.test.mjs': 'setInterval(() => {}, 1000)\n' }, '--min', '1', '--timeout-ms', '2000')
  assert.equal(r.status, 1)
  assert.match(r.stderr, /hang\.test\.mjs: still running/)
})

test('a directory with no test file is red', () => {
  assert.equal(run({ 'readme.txt': '' }, '--min', '1').status, 1)
})
