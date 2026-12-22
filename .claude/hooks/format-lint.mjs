// PostToolUse hook: runs ESLint (--fix) and Prettier on the file Claude just wrote.
// Exit code 2 sends stderr back to Claude so it can fix what the tools could not.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

const LINTABLE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const FORMATTABLE = /\.(ts|tsx|js|jsx|mjs|cjs|css|json)$/;

const root = realpathSync(
  process.env.CLAUDE_PROJECT_DIR ?? path.join(import.meta.dirname, '../..'),
);
const input = JSON.parse(readFileSync(0, 'utf8'));
const filePath = input.tool_input?.file_path;

if (!filePath || !FORMATTABLE.test(filePath)) process.exit(0);

const absolute = path.resolve(root, filePath);
if (!existsSync(absolute)) process.exit(0);

const file = path.relative(root, realpathSync(absolute));
if (file.startsWith('..') || path.isAbsolute(file)) process.exit(0);

const failures = [];

function run(tool, args) {
  const bin = path.join(root, 'node_modules', '.bin', tool);
  const result = spawnSync(bin, [...args, '--', file], {
    cwd: root,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    const output = [result.error?.message, result.stdout, result.stderr]
      .filter(Boolean)
      .join('\n')
      .trim();
    failures.push(`${tool} failed on ${file}:\n${output}`);
  }
}

if (LINTABLE.test(file)) run('eslint', ['--fix', '--no-warn-ignored']);
// Prettier goes last so its formatting wins.
run('prettier', ['--write', '--ignore-unknown']);

if (failures.length > 0) {
  console.error(failures.join('\n\n'));
  process.exit(2);
}
