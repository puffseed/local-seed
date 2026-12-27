import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const expected = JSON.parse(readFileSync(join(root, 'toolchain.json'), 'utf8'));

function run(command, args) {
  const result =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', [command, ...args].join(' ')], {
          encoding: 'utf8',
          timeout: 120000,
        })
      : spawnSync(command, args, {
          encoding: 'utf8',
          timeout: 120000,
        });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (result.error || result.status !== 0) {
    return { ok: false, output };
  }
  return { ok: true, output };
}

function fail(lines) {
  console.error('LocalSeed 开发环境版本不匹配，已停止。');
  for (const line of lines) console.error(`- ${line}`);
  console.error('请按仓库根目录《开发说明.md》安装指定版本后再执行。');
  process.exit(1);
}

const problems = [];

const userAgent = process.env.npm_config_user_agent || '';
if (userAgent && !userAgent.startsWith('pnpm/')) {
  problems.push(`当前包管理器不是 pnpm（检测到 ${userAgent.split(' ')[0]}）。本仓库只允许 pnpm@${expected.pnpm}。`);
}

const nodeVersion = process.versions.node;
if (nodeVersion !== expected.node) {
  problems.push(`Node.js 需要 ${expected.node}，当前是 ${nodeVersion}。`);
}

const pnpmResult = run('pnpm', ['-v']);
if (!pnpmResult.ok || !pnpmResult.output) {
  problems.push(`未找到 pnpm。请安装 pnpm@${expected.pnpm}。`);
} else if (pnpmResult.output !== expected.pnpm) {
  problems.push(`pnpm 需要 ${expected.pnpm}，当前是 ${pnpmResult.output}。`);
}

const rustcResult = run('rustc', ['-V']);
if (!rustcResult.ok || !rustcResult.output) {
  const detail = rustcResult.output ? ` 详情：${rustcResult.output}` : '';
  problems.push(`无法确认 Rust ${expected.rust}。请先安装 rustup，并允许仓库拉取该工具链。${detail}`);
} else {
  const rustVersion = rustcResult.output.split(/\s+/)[1];
  if (rustVersion !== expected.rust) {
    problems.push(`Rust 需要 ${expected.rust}，当前是 ${rustVersion || rustcResult.output}。`);
  }
}

if (problems.length) fail(problems);

console.log(`工具链检查通过：Node.js ${expected.node} / pnpm ${expected.pnpm} / Rust ${expected.rust}`);
