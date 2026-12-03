#!/usr/bin/env node
/**
 * Fails when a `node --test` run did not execute the tests it claims to run.
 *
 * A fully skipped or empty suite exits 0, so an exit code proves nothing. This reads the junit
 * report and asserts an executed floor (verification floor, rule 1). It stands in for the kit's
 * assert-tests-executed, which reads only Playwright and Vitest JSON.
 *
 * Usage: node scripts/assert-node-tests.mjs --report <junit.xml> --min <n> [--label <text>]
 *
 * Executed means a testcase that produced a result: not skipped, not todo. A failed testcase
 * fails the assertion too, so the step is right even when the test step before it was cut off.
 */
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function tally(xml) {
  const counts = { executed: 0, skipped: 0, failed: 0 }
  // Split on each testcase start, not a tag-matching regex: a test name can hold a ">".
  const [, ...cases] = xml.split(/<testcase\b/)
  for (const c of cases) {
    if (/<(?:failure|error)\b/.test(c)) counts.failed += 1
    else if (/<skipped\b/.test(c)) counts.skipped += 1
    else counts.executed += 1
  }
  return counts
}

export function judge({ xml, min, label = 'test job' }) {
  if (!Number.isInteger(min) || min < 1) return { ok: false, message: 'assert-node-tests: --min <n> is required and must be at least 1' }
  const { executed, skipped, failed } = tally(xml)
  const line = `${label}: ${executed} executed, ${skipped} skipped, ${failed} failed (floor ${min})`
  if (failed > 0) return { ok: false, message: `${line}. A failed test.` }
  if (executed < min) return { ok: false, message: `${line}. Fewer tests ran than the floor: a skipped or shrunken suite looks exactly like a green one.` }
  return { ok: true, message: line }
}

function main(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i] === '--report') args.report = argv[i + 1]
    else if (argv[i] === '--min') args.min = Number.parseInt(argv[i + 1] ?? '', 10)
    else if (argv[i] === '--label') args.label = argv[i + 1]
    else { console.error(`assert-node-tests: unknown argument ${argv[i]}`); return 1 }
  }
  if (!args.report) { console.error('assert-node-tests: --report <junit.xml> is required'); return 1 }
  let xml
  try { xml = readFileSync(args.report, 'utf8') } catch (cause) {
    console.error(`✗ assert-node-tests: cannot read ${args.report} (${cause.message}). A missing report means the run did not happen.`)
    return 1
  }
  const result = judge({ xml, min: args.min, label: args.label })
  if (result.ok) console.log(`✓ ${result.message}`)
  else console.error(`✗ ${result.message}`)
  return result.ok ? 0 : 1
}

// Compare real paths: a symlinked or percent-encoded argv[1] must not turn the CLI into a silent green.
const invoked = process.argv[1] ? realpathSync(process.argv[1]) : ''
if (invoked === realpathSync(fileURLToPath(import.meta.url))) process.exit(main(process.argv.slice(2)))
