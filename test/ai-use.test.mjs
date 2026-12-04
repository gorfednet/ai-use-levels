// scripts/ai-use.mjs and hooks/: the command line, the hook and the installer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { addToMessage, buildTag, commentPrefix, humanForm, partsFrom } from '../scripts/ai-use.mjs';
import { readJson, root } from './lib/spec.mjs';

const spec = readJson('spec.json');
const examples = readJson('examples/examples.json');
const cli = path.join(root, 'scripts', 'ai-use.mjs');
const hook = path.join(root, 'hooks', 'prepare-commit-msg');
const installer = path.join(root, 'hooks', 'install.sh');

function ai(args, options = {}) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', ...options });
}

function tempDir() {
  return mkdtempSync(path.join(tmpdir(), 'ai-use-test-'));
}

function tempRepo() {
  const dir = tempDir();
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' } });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  return { dir, git };
}

// A developer's own global git config (a hooks path, say) must not reach these tests.
const ISOLATED = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };

const L2 = ['--level', 'L2', '--hand', 'made', '--door', 'undo', '--tool', 'Claude Code'];

test('format prints the human form', () => {
  const result = ai(['format', ...L2]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), 'L2 · made · undo · Claude Code');
  assert.equal(ai(['format', ...L2, '--unread']).stdout.trim(), 'L2 · made · undo · unread · Claude Code');
  assert.equal(ai(['format', '--level', 'L0']).stdout.trim(), 'L0');
});

test('add and format agree with every worked example', () => {
  for (const example of examples) {
    const tokens = example.machine.replace(/^AI-Use: /, '');
    const tool = /\((.*)\)/.exec(tokens)?.[1];
    const words = tokens.replace(/\s*\(.*\)/, '').split(' ');
    const flags = { level: words[0], unread: words.includes('unread') };
    flags.hand = words.find((w) => ['touched', 'drafted', 'made'].includes(w));
    flags.door = words.includes('no') ? 'no undo' : words.includes('undo') ? 'undo' : undefined;
    flags.tool = tool;
    assert.equal(buildTag(partsFrom(flags, spec), spec), example.machine);
    assert.equal(humanForm(partsFrom(flags, spec), spec), example.tag.replace('(tool)', 'tool'));
  }
});

test('add with no file prints the line', () => {
  const result = ai(['add', ...L2, '--unread']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), 'AI-Use: L2 made undo unread (Claude Code)');
});

test('add appends once, after Co-Authored-By', () => {
  const dir = tempDir();
  const file = path.join(dir, 'MSG');
  writeFileSync(file, 'Fix the thing\n\nIt was broken.\n\nCo-Authored-By: A Person <a@example.com>\n');
  assert.equal(ai(['add', ...L2, file]).status, 0);
  const once = readFileSync(file, 'utf8');
  assert.equal(once, 'Fix the thing\n\nIt was broken.\n\nCo-Authored-By: A Person <a@example.com>\nAI-Use: L2 made undo (Claude Code)\n');
  assert.equal(ai(['add', ...L2, file]).status, 0);
  assert.equal(readFileSync(file, 'utf8'), once, 'the second add changes nothing');
  assert.equal(ai(['add', '--level', 'L1', '--tool', 'ChatGPT', file]).status, 0);
  assert.equal(readFileSync(file, 'utf8'), once, 'a message with a tag keeps its tag');
  rmSync(dir, { recursive: true });
});

test('add starts a new paragraph when the message has no trailer block, and keeps git comments last', () => {
  const line = 'AI-Use: L1 (ChatGPT)';
  assert.equal(addToMessage('Subject\n', line), 'Subject\n\nAI-Use: L1 (ChatGPT)\n');
  assert.equal(addToMessage('Subject: tidy\n', line), 'Subject: tidy\n\nAI-Use: L1 (ChatGPT)\n');
  assert.equal(
    addToMessage('Subject\n\nBody text.\n\n# Please enter the commit message\n# more\n', line),
    'Subject\n\nBody text.\n\nAI-Use: L1 (ChatGPT)\n\n# Please enter the commit message\n# more\n',
  );
});

test('add keeps an empty message empty, so git still aborts the commit', () => {
  const line = 'AI-Use: L1 (ChatGPT)';
  for (const empty of ['', '\n', '\n# only comments\n', '\n\n# c\n# ------------------------ >8 ------------------------\ndiff --git a b\n']) {
    assert.equal(addToMessage(empty, line), empty, JSON.stringify(empty));
  }
});

test('add puts the tag above the scissors line, so git keeps it', () => {
  const line = 'AI-Use: L1 (ChatGPT)';
  const scissors = '# ------------------------ >8 ------------------------\n# Do not modify or remove the line above.\ndiff --git a/x b/x\n+one\n';
  assert.equal(
    addToMessage(`Subject\n\n# Please enter a message\n#\n${scissors}`, line),
    `Subject\n\nAI-Use: L1 (ChatGPT)\n\n# Please enter a message\n#\n${scissors}`,
  );
  assert.equal(addToMessage(`Subject\n${scissors}`, line), `Subject\n\nAI-Use: L1 (ChatGPT)\n\n${scissors}`);
});

test('the hook keeps its tag through git commit -v with an editor', () => {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  const result = spawnSync('git', ['commit', '-v', '-e', '-m', 'Subject'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...ISOLATED, GIT_EDITOR: 'true', AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('log', '-1', '--format=%B').trim(), 'Subject\n\nAI-Use: L1 (ChatGPT)');
  rmSync(dir, { recursive: true });
});

test('the README names an Action reference that exists today', () => {
  const readme = readFileSync(path.join(root, 'README.md'), 'utf8');
  const ref = /uses: gorfednet\/ai-use-levels@(\S+)/.exec(readme)?.[1];
  assert.ok(ref, 'the README has a uses line');
  assert.match(ref, /^[0-9a-f]{40}$/, 'a full commit SHA, not a tag that may not exist');
  // On a branch only, the pin dies when the branch is deleted. It must be in this history.
  const ancestor = spawnSync('git', ['merge-base', '--is-ancestor', ref, 'HEAD'], { cwd: root });
  assert.equal(ancestor.status, 0, `${ref} is not an ancestor of HEAD`);
  const file = execFileSync('git', ['show', `${ref}:action.yml`], { cwd: root, encoding: 'utf8' });
  assert.match(file, /using: composite/);
});

test('add refuses a bad token and a bad combination', () => {
  const dir = tempDir();
  const file = path.join(dir, 'MSG');
  writeFileSync(file, 'Subject\n');
  for (const [args, pattern] of [
    [['--level', 'L9', '--tool', 'X'], /not a token/],
    [['--level', 'L2', '--hand', 'wrote', '--door', 'undo', '--tool', 'X'], /not a token/],
    [['--level', 'L2', '--hand', 'made', '--tool', 'X'], /needs a Door/],
    [['--level', 'L1', '--door', 'undo', '--tool', 'X'], /takes no Door/],
    [['--level', 'L2', '--door', 'undo'], /needs a Tool/],
    [['--level', 'L0', '--tool', 'X'], /takes no Tool/],
    [['--hand', 'made'], /--level is required/],
  ]) {
    const result = ai(['add', ...args, file]);
    assert.notEqual(result.status, 0, args.join(' '));
    assert.match(result.stderr, pattern, args.join(' '));
  }
  assert.equal(readFileSync(file, 'utf8'), 'Subject\n', 'the file is untouched');
  rmSync(dir, { recursive: true });
});

test('usage errors exit 2', () => {
  assert.equal(ai([]).status, 2);
  assert.equal(ai(['nope']).status, 2);
  assert.equal(ai(['check']).status, 2);
  assert.equal(ai(['add', '--bogus']).status, 2);
  assert.equal(ai(['--help']).status, 0);
});

test('the tool reads its tokens from spec.json, not a copy', () => {
  const source = readFileSync(cli, 'utf8');
  for (const token of ['touched', 'drafted', 'undo', 'L3']) {
    assert.ok(!source.includes(`'${token}'`), `${token} is not hard-coded`);
  }
});

test('check passes a range with well-formed and missing tags, and fails a malformed one', () => {
  const { dir, git } = tempRepo();
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  const base = git('rev-parse', 'HEAD').trim();
  writeFileSync(path.join(dir, 'a'), '2');
  git('commit', '-qam', 'no tag');
  writeFileSync(path.join(dir, 'a'), '3');
  git('commit', '-qam', 'tagged\n\nAI-Use: L2 made undo (Claude Code)');
  const good = ai(['check', `${base}..HEAD`], { cwd: dir });
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /2 commit\(s\), 1 tag\(s\), 0 bad/);
  writeFileSync(path.join(dir, 'a'), '4');
  git('commit', '-qam', 'bad\n\nAI-Use: L2 made (Claude Code)');
  const bad = ai(['check', `${base}..HEAD`], { cwd: dir });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /L2 needs a Door/);
  assert.equal(ai(['check', 'main'], { cwd: dir }).status, 2);
  rmSync(dir, { recursive: true });
});

function commitWithHook(env, message = 'Subject\n\nCo-Authored-By: A Person <a@example.com>') {
  const { dir, git } = tempRepo();
  const hooks = path.join(dir, '.git', 'hooks');
  execFileSync('cp', [hook, path.join(hooks, 'prepare-commit-msg')]);
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  const result = spawnSync('git', ['commit', '-q', '-m', message], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', AI_USE_CLI: cli, ...env },
  });
  const log = result.status === 0 ? git('log', '-1', '--format=%B').trim() : '';
  rmSync(dir, { recursive: true });
  return { result, log };
}

const NO_AI_USE = { AI_USE_LEVEL: '', AI_USE_HAND: '', AI_USE_DOOR: '', AI_USE_TOOL: '', AI_USE_UNREAD: '' };

test('the hook adds the tag from the environment, after Co-Authored-By', () => {
  const { result, log } = commitWithHook({ ...NO_AI_USE, AI_USE_LEVEL: 'L2', AI_USE_HAND: 'made', AI_USE_DOOR: 'undo', AI_USE_TOOL: 'Claude Code', AI_USE_UNREAD: '1' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(log, 'Subject\n\nCo-Authored-By: A Person <a@example.com>\nAI-Use: L2 made undo unread (Claude Code)');
});

test('the hook does nothing when AI_USE_LEVEL is unset', () => {
  const { result, log } = commitWithHook({ ...NO_AI_USE, AI_USE_TOOL: 'Claude Code' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(log, 'Subject\n\nCo-Authored-By: A Person <a@example.com>');
});

test('the hook leaves a message that already has a tag alone', () => {
  const message = 'Subject\n\nAI-Use: L1 (ChatGPT)';
  const { result, log } = commitWithHook({ ...NO_AI_USE, AI_USE_LEVEL: 'L2', AI_USE_DOOR: 'undo', AI_USE_TOOL: 'Claude Code' }, message);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(log, message);
});

test('the hook fails the commit on a bad token', () => {
  const { result } = commitWithHook({ ...NO_AI_USE, AI_USE_LEVEL: 'L7', AI_USE_TOOL: 'Claude Code' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not a token/);
});

test('the hook leaves cherry-picked and rebased commits alone', () => {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  const write = (name) => writeFileSync(path.join(dir, name), name);
  write('a');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', 'topic');
  write('b');
  git('add', '.');
  git('commit', '-qm', 'topic work');
  git('checkout', '-q', 'main');
  write('c');
  git('add', '.');
  git('commit', '-qm', 'main work');
  const env = { ...ISOLATED, AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' };
  const sh = (...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8', env });
  assert.equal(sh('cherry-pick', 'topic').status, 0);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/, 'a cherry-pick');
  git('checkout', '-q', 'topic');
  assert.equal(sh('rebase', 'main').status, 0);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/, 'a rebase');
  write('d');
  git('add', '.');
  assert.equal(sh('commit', '-qm', 'own work').status, 0);
  assert.match(git('log', '-1', '--format=%B'), /AI-Use: L1 \(ChatGPT\)/, 'a plain commit is still tagged');
  rmSync(dir, { recursive: true });
});

test('the hook leaves a conflicted merge alone, even when it ends with git commit -m', () => {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  const write = (text) => writeFileSync(path.join(dir, 'a'), text);
  write('base\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', 'topic');
  write('topic\n');
  git('commit', '-qam', 'topic work');
  git('checkout', '-q', 'main');
  write('main\n');
  git('commit', '-qam', 'main work');
  const env = { ...ISOLATED, AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' };
  const sh = (...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8', env });
  assert.notEqual(sh('merge', 'topic').status, 0, 'the merge conflicts');
  write('resolved\n');
  git('add', 'a');
  assert.equal(sh('commit', '-m', 'Merge topic').status, 0);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/);
  rmSync(dir, { recursive: true });
});

// A repository with the hook, a base commit and a topic branch, for the replay tests below.
function replayRepo() {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  const write = (name, text = name) => writeFileSync(path.join(dir, name), text);
  write('a');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', 'topic');
  write('b');
  git('add', '.');
  git('commit', '-qm', 'topic work');
  git('checkout', '-q', 'main');
  const env = { ...ISOLATED, AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' };
  const sh = (...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8', env });
  return { dir, git, sh, write };
}

test('the hook leaves a revert alone: clean, and --no-commit finished with -m', () => {
  const { dir, git, sh } = replayRepo();
  assert.equal(sh('merge', '-q', '--ff-only', 'topic').status, 0);
  assert.equal(sh('revert', '--no-edit', 'HEAD').status, 0);
  assert.match(git('log', '-1', '--format=%B'), /This reverts commit/);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/, 'a clean revert');
  assert.equal(sh('revert', '--no-commit', 'HEAD').status, 0);
  assert.equal(sh('commit', '-qm', 'Reapply topic work').status, 0);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/, 'a --no-commit revert');
  rmSync(dir, { recursive: true });
});

test('the hook leaves a squash merge alone, even when it ends with git commit -m', () => {
  const { dir, git, sh } = replayRepo();
  assert.equal(sh('merge', '--squash', 'topic').status, 0);
  assert.ok(existsSync(path.join(dir, '.git', 'SQUASH_MSG')));
  assert.equal(sh('commit', '-qm', 'Squash topic').status, 0);
  assert.doesNotMatch(git('log', '-1', '--format=%B'), /AI-Use/);
  rmSync(dir, { recursive: true });
});

test('add reads the comment prefix from the message when core.commentChar is auto, and keeps the tag above the scissors line', () => {
  const line = 'AI-Use: L1 (ChatGPT)';
  const scissors = '; ------------------------ >8 ------------------------\n; Do not modify or remove the line above.\ndiff --git a/x b/x\n';
  assert.equal(
    addToMessage(`Subject\n\n; Please enter a message\n${scissors}`, line, ';'),
    `Subject\n\nAI-Use: L1 (ChatGPT)\n\n; Please enter a message\n${scissors}`,
  );
  assert.equal(commentPrefix(`Subject\n${scissors}`, 'auto'), ';');
  assert.equal(commentPrefix('Subject\n', 'auto'), '#');
  assert.equal(commentPrefix('Subject\n', undefined), '#');
  assert.equal(commentPrefix('Subject\n', '//'), '//');
});

test('the hook keeps its tag through git commit -v when core.commentChar is not #', () => {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  git('config', 'core.commentChar', ';');
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  const result = spawnSync('git', ['commit', '-v', '-e', '-m', 'Subject'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...ISOLATED, GIT_EDITOR: 'true', AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('log', '-1', '--format=%B').trim(), 'Subject\n\nAI-Use: L1 (ChatGPT)');
  rmSync(dir, { recursive: true });
});

test('install.sh refuses a clone path it cannot bake in safely', () => {
  const base = tempDir();
  const clone = path.join(base, "o'brien & co");
  execFileSync('mkdir', ['-p', path.join(clone, 'scripts'), path.join(clone, 'hooks')]);
  writeFileSync(path.join(clone, 'scripts', 'ai-use.mjs'), '');
  execFileSync('cp', [installer, hook, path.join(clone, 'hooks')]);
  const { dir } = tempRepo();
  const result = spawnSync('sh', [path.join(clone, 'hooks', 'install.sh')], { cwd: dir, encoding: 'utf8', env: ISOLATED });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /can't bake/);
  assert.ok(!existsSync(path.join(dir, '.git', 'hooks', 'prepare-commit-msg')), 'nothing installed');
  rmSync(base, { recursive: true });
  rmSync(dir, { recursive: true });
});

test('the hook leaves a commit.template message alone, so an untouched editor still aborts', () => {
  const { dir, git } = tempRepo();
  execFileSync('cp', [hook, path.join(dir, '.git', 'hooks', 'prepare-commit-msg')]);
  writeFileSync(path.join(dir, 'template.txt'), 'Subject: \n\nWhat changed and why.\n');
  git('config', 'commit.template', 'template.txt');
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  const result = spawnSync('git', ['commit'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...ISOLATED, GIT_EDITOR: 'true', AI_USE_CLI: cli, AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' },
  });
  assert.notEqual(result.status, 0, 'git aborts an untouched template');
  assert.match(result.stderr, /did not edit the message/);
  rmSync(dir, { recursive: true });
});

test('install.sh installs the hook, bakes the path, and will not replace a different hook', () => {
  const { dir, git } = tempRepo();
  const run = (...args) => spawnSync('sh', [installer, ...args], { cwd: dir, encoding: 'utf8', env: ISOLATED });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const installed = path.join(dir, '.git', 'hooks', 'prepare-commit-msg');
  assert.ok(existsSync(installed));
  assert.ok(statSync(installed).mode & 0o100, 'the hook is executable');
  assert.ok(readFileSync(installed, 'utf8').includes(`baked='${cli}'`), 'the path is baked in');
  assert.equal(run().status, 0, 'a second run on the same hook passes');
  writeFileSync(installed, '#!/bin/sh\necho mine\n');
  const refused = run();
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /--force/);
  assert.match(readFileSync(installed, 'utf8'), /echo mine/);
  assert.equal(run('--force').status, 0);
  // the installed hook works without AI_USE_CLI
  writeFileSync(path.join(dir, 'a'), '1');
  git('add', '.');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', AI_USE_LEVEL: 'L1', AI_USE_TOOL: 'ChatGPT' };
  delete env.AI_USE_CLI;
  const commit = spawnSync('git', ['commit', '-q', '-m', 'Subject'], { cwd: dir, encoding: 'utf8', env });
  assert.equal(commit.status, 0, commit.stderr);
  assert.match(git('log', '-1', '--format=%B'), /AI-Use: L1 \(ChatGPT\)/);
  rmSync(dir, { recursive: true });
});

test('install.sh refuses outside a git repository', () => {
  const dir = tempDir();
  const result = spawnSync('sh', [installer], { cwd: dir, encoding: 'utf8', env: { ...ISOLATED, GIT_CEILING_DIRECTORIES: path.dirname(dir) } });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /git repository/);
  rmSync(dir, { recursive: true });
});

test('action.yml runs ai-use check and CI uses it on its own range', () => {
  const action = readFileSync(path.join(root, 'action.yml'), 'utf8');
  assert.match(action, /using: composite/);
  assert.match(action, /scripts\/ai-use\.mjs" check "\$INPUT_BASE\.\.\$INPUT_HEAD"/);
  const ci = readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.match(ci, /uses: \.\/\s*$/m);
});
