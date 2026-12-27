#!/usr/bin/env node
/**
 * 开发态桌面壳：不拉起 Vite（由终端 1 常驻），--no-watch 避免文件变化重启窗口，
 * --features reload 让 crates 业务经 localseed-gateway 进程热换载。
 */
import { spawn } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apps = resolve(root, 'apps')
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

const child = spawn(pnpm, ['exec', 'tauri', 'dev', '--no-watch', '--features', 'reload'], {
  cwd: apps,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 1)
})
