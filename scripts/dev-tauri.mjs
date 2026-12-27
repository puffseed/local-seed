#!/usr/bin/env node
/**
 * 一键开发态：若 2026 端口尚无 Vite，则先拉起前端，再启动 Tauri（带文件监视，改 Rust 会重编译并重启壳）。
 * 日常三终端开发请分别使用 pnpm dev:vite / pnpm watch:lib / pnpm dev:shell。
 */
import { spawn } from 'node:child_process'
import net from 'node:net'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apps = resolve(root, 'apps')
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
const win = process.platform === 'win32'
const PORT = 2026

function portOpen(port) {
  return new Promise((resolvePort) => {
    const socket = net.connect({ port, host: '127.0.0.1' }, () => {
      socket.end()
      resolvePort(true)
    })
    socket.on('error', () => resolvePort(false))
  })
}

async function waitPort(port, timeoutMs) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await portOpen(port)) return true
    await new Promise((r) => setTimeout(r, 200))
  }
  return false
}

const children = []

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exit(code)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

if (!(await portOpen(PORT))) {
  const vite = spawn(pnpm, ['--filter', '@localseed/desktop', 'dev'], {
    cwd: root,
    stdio: 'inherit',
    shell: win,
  })
  children.push(vite)
  vite.on('exit', (code) => {
    if (code && code !== 0) shutdown(code)
  })
}

if (!(await waitPort(PORT, 30_000))) {
  console.error(`[dev-tauri] Vite 未在 http://localhost:${PORT} 就绪。`)
  shutdown(1)
}

const tauri = spawn(pnpm, ['exec', 'tauri', 'dev'], {
  cwd: apps,
  stdio: 'inherit',
  shell: win,
})
children.push(tauri)
tauri.on('exit', (code) => shutdown(code ?? 1))
