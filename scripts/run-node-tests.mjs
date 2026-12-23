#!/usr/bin/env node
/**
 * Runs each <dir>/*.test.mjs as a program of its own, `node <file>`, and judges the sum (row 1.646e).
 *
 * `node --test` reads each file's report from a pipe, and on Node 22 a read that ends in the wrong
 * place can loop for ever. Here the process that runs the tests writes its junit report straight to a
 * file. Not `--test-isolation=none`: it exits 0 on some load-time throws.
 *
 * Fails closed: no test file, a file that exits non-zero or runs past the limit, a missing or
 * unfinished report, a file that ran no test, a failed test, or a total below the floor.
 *
 * Usage: node scripts/run-node-tests.mjs --min <n> [--dir <dir>] [--label <text>] [--timeout-ms <n>]
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { judge, tally } from './assert-node-tests.mjs'

// The slowest file takes seconds, and the CI job's own limit is 10 minutes.
const FILE_TIMEOUT_MS = 120_000

function runFile(file, report, timeout) {
  // Set inside another node:test run, where it would turn the file's report into something else.
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  const args = [
    '--test-reporter=spec', '--test-reporter-destination=stdout',
    '--test-reporter=junit', `--test-reporter-destination=${report}`,
    file,
  ]
  const run = spawnSync(process.execPath, args, { env, stdio: 'inherit', timeout, killSignal: 'SIGKILL' })
  if (run.error?.code === 'ETIMEDOUT') return { problem: `still running after ${timeout} ms, so it was killed` }
  if (run.status !== 0) return { problem: `node exited ${run.status ?? run.signal ?? run.error?.message}` }
  let xml
  try { xml = readFileSync(report, 'utf8') } catch { return { problem: 'no report was written' } }
  if (!xml.trimEnd().endsWith('</testsuites>')) return { problem: 'the report is unfinished, so it quit partway' }
  const { executed, failed } = tally(xml)
  if (executed + failed === 0) return { problem: 'ran no test' }
  return { xml }
}

function main(argv) {
  const args = { dir: 'test', label: 'test job', 'timeout-ms': String(FILE_TIMEOUT_MS) }
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, '')
    if (!['min', 'dir', 'label', 'timeout-ms'].includes(key) || argv[i + 1] === undefined) {
      console.error(`run-node-tests: unknown or empty argument ${argv[i]}`)
      return 1
    }
    args[key] = argv[i + 1]
  }
  const timeout = Number(args['timeout-ms'])
  const min = Number(args.min)
  if (!Number.isInteger(min) || min < 1 || !Number.isInteger(timeout) || timeout < 1) {
    console.error('run-node-tests: --min <n> is required, and --min and --timeout-ms must be at least 1')
    return 1
  }
  const files = readdirSync(args.dir).filter((name) => name.endsWith('.test.mjs')).sort()
  if (files.length === 0) {
    console.error(`✗ run-node-tests: no *.test.mjs in ${args.dir}, so nothing was checked`)
    return 1
  }
  const out = mkdtempSync(join(tmpdir(), 'node-tests-'))
  const reports = []
  const problems = []
  try {
    for (const [i, name] of files.entries()) {
      const file = resolve(args.dir, name)
      // Named before it starts, so a job stopped from outside still shows which file it was in.
      console.log(`# ${name}`)
      const { xml, problem } = runFile(file, join(out, `${i}.xml`), timeout)
      if (problem) {
        problems.push(name)
        console.error(`✗ ${name}: ${problem}`)
      } else reports.push(xml)
    }
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
  const result = judge({ xml: reports.join('\n'), min, label: args.label })
  // The counts leave out a bad file, so the last line says so instead of "0 failed".
  if (problems.length > 0) {
    console.error(`✗ ${args.label}: ${problems.length} of ${files.length} files failed: ${problems.join(', ')}`)
    return 1
  }
  if (result.ok) {
    console.log(`✓ ${result.message}, ${files.length} files`)
    return 0
  }
  console.error(`✗ ${result.message}`)
  return 1
}

process.exitCode = main(process.argv.slice(2))
