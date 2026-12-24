// Loaded by scripts/run-node-tests.mjs ahead of each test file (row 1.695): writes the file AFTER_HOOKS_ENDED names once every
// top-level `after` hook has ended. When one never settles, Node 22 and 24 end with exit code 0, no failed test and no
// line in the report, so the runner takes a missing file for that.
//
// Hooks run in the order they were added, and one added while they run goes to the end. This is the first added, and it
// adds the one that writes: that one is last, behind each hook the test file added while loading.
//
// Known gap: a hook added once these have started, below a late top-level `await` or from a timer. One that never settles
// is missed, and with no test below it Node never runs that hook, so a throw is lost too. The other way round, a file that
// calls node:test's own run() is red though its hooks ended.
import { AsyncResource } from 'node:async_hooks'
import { writeFileSync } from 'node:fs'
import { after } from 'node:test'

const mark = process.env.AFTER_HOOKS_ENDED
// Gone before the tests start: a forked child or a worker loads this file too, and must neither write the mark nor open
// the report.
delete process.env.AFTER_HOOKS_ENDED

if (mark) {
  // Made outside every hook. `after` called straight from a hook would add to that hook, not to the file.
  const outside = new AsyncResource('after-hooks-ended')
  after(() => outside.runInAsyncScope(() => after(() => writeFileSync(mark, ''))))
}
