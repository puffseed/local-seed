/**
 * 业务说明：资源占用采样模块
 * - 系统内存：os.totalmem / freemem（本应用工作集单列，其余占用并入「其他程序」）
 * - 进程分组：app.getAppMetrics 按 type 归组聚合（进程数 / 内存 / CPU 合计），
 *   CPU 个别进程拿不到时该组以 null 标记（展示「不可用」，合计偏低）
 * - 供 IPC desktop:app-metrics（资源占用弹窗）调用
 */
const { app } = require('electron')
const os = require('node:os')
const { PROCESS_GROUP_LABELS } = require('./config.cjs')

function collectAppMetrics() {
  const groups = new Map()
  let appWorkingKB = 0
  for (const metric of app.getAppMetrics()) {
    const label = PROCESS_GROUP_LABELS[metric.type] ?? '其他'
    const group = groups.get(label) ?? { label, count: 0, memoryKB: 0, cpuSum: 0, cpuKnown: false }
    group.count += 1
    const workingKB = metric.memory?.workingSetSize ?? 0
    group.memoryKB += workingKB
    appWorkingKB += workingKB
    const cpu = metric.cpu?.percentCPUUsage
    if (typeof cpu === 'number' && Number.isFinite(cpu)) {
      group.cpuSum += cpu
      group.cpuKnown = true
    }
    groups.set(label, group)
  }

  const totalBytes = os.totalmem()
  const freeBytes = os.freemem()
  const processes = [...groups.values()]
    .map((group) => ({
      label: group.label,
      count: group.count,
      memoryBytes: group.memoryKB * 1024,
      cpuPercent: group.cpuKnown ? group.cpuSum : null,
    }))
    .sort((a, b) => b.memoryBytes - a.memoryBytes)

  return {
    system: { totalBytes, freeBytes, usedBytes: totalBytes - freeBytes },
    app: {
      workingSetBytes: appWorkingKB * 1024,
      cpuPercent: processes.reduce((sum, p) => (p.cpuPercent === null ? sum : sum + p.cpuPercent), 0),
      processes,
    },
  }
}

module.exports = {
  collectAppMetrics,
}
