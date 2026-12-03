import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { tally, judge } from '../scripts/assert-node-tests.mjs'

const ok = '<testsuites><testsuite name="a"><testcase name="x" classname="t"/><testcase name="y" classname="t"/></testsuite></testsuites>'
const skipped = '<testsuites><testsuite name="a"><testcase name="x"><skipped type="skip" message="s"/></testcase><testcase name="y"><skipped type="skip" message="s"/></testcase></testsuite></testsuites>'
const failed = '<testsuites><testsuite name="a"><testcase name="x"/><testcase name="y"><failure type="x" message="m">boom</failure></testcase></testsuite></testsuites>'

test('counts executed, skipped and failed testcases separately', () => {
  assert.deepEqual(tally(ok), { executed: 2, skipped: 0, failed: 0 })
  assert.deepEqual(tally(skipped), { executed: 0, skipped: 2, failed: 0 })
  assert.deepEqual(tally(failed), { executed: 1, skipped: 0, failed: 1 })
})

test('passes at the floor and fails one below it', () => {
  assert.equal(judge({ xml: ok, min: 2 }).ok, true)
  assert.equal(judge({ xml: ok, min: 3 }).ok, false)
})

test('a fully skipped suite fails even though node exits 0', () => {
  assert.equal(judge({ xml: skipped, min: 1 }).ok, false)
})

test('an empty report or a missing floor fails closed', () => {
  assert.equal(judge({ xml: '', min: 1 }).ok, false)
  assert.equal(judge({ xml: ok, min: NaN }).ok, false)
})

test('a failed testcase fails the assertion above the floor', () => {
  assert.equal(judge({ xml: failed, min: 1 }).ok, false)
})

const script = new URL('../scripts/assert-node-tests.mjs', import.meta.url).pathname
const cli = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })

test('the CLI exits 1 on an all-skipped report and on a missing report', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ant-'))
  writeFileSync(join(dir, 'skipped.xml'), skipped)
  assert.equal(cli('--report', join(dir, 'skipped.xml'), '--min', '1').status, 1)
  assert.equal(cli('--report', join(dir, 'nope.xml'), '--min', '1').status, 1)
})

test('the CLI still runs when started through a symlink (no silent green)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ant-'))
  writeFileSync(join(dir, 'skipped.xml'), skipped)
  symlinkSync(script, join(dir, 'link.mjs'))
  const r = spawnSync(process.execPath, [join(dir, 'link.mjs'), '--report', join(dir, 'skipped.xml'), '--min', '1'], { encoding: 'utf8' })
  assert.equal(r.status, 1)
})
