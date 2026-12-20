/**
 * 业务说明：应用图标资产生成脚本（构建期维护工具，非运行时代码）
 * - 数据源：public/favicon.svg（品牌 LOGO 矢量源）
 * - 产物（统一输出 electron/assets/，窗口 / 托盘 / Dock 图标与打包嵌入共用）：
 *   1. icon.png（512×512 透明底）——BrowserWindow 任务栏图标 / mac Dock 图标 / 托盘图标，
 *      electron-builder mac / linux 图标源
 *   2. icon.ico（256×256，PNG 封装进 ICO 容器）——Windows 专属：
 *      开始菜单身份快捷方式（.lnk 图标仅接受 ico/exe/dll，不支持 PNG）与 exe 内嵌图标
 * - 运行：npm run icons:generate（SVG 变更后重跑一次即可）
 */
const fs = require('node:fs')
const path = require('node:path')
const { Resvg } = require('@resvg/resvg-js')

const SVG_PATH = path.join(__dirname, '../public/favicon.svg')
const OUT_DIR = path.join(__dirname, '../electron/assets')

/** SVG → 指定宽度透明底 PNG Buffer */
function renderPng(width) {
  const resvg = new Resvg(fs.readFileSync(SVG_PATH, 'utf8'), {
    fitTo: { mode: 'width', value: width },
    background: 'rgba(0,0,0,0)',
  })
  return resvg.render().asPng()
}

/** PNG Buffer → ICO 容器（Vista+ 支持 PNG 压缩帧；尺寸必须 ≤ 256）
    布局：ICONDIR 6 字节 + ICONDIRENTRY 16 字节 + PNG 帧 */
function pngToIco(png) {
  const header = Buffer.alloc(22)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(1, 4) // 帧数
  header.writeUInt8(0, 6) // width 256 → 0
  header.writeUInt8(0, 7) // height 256 → 0
  header.writeUInt8(0, 8) // 调色板色数
  header.writeUInt8(0, 9) // reserved
  header.writeUInt16LE(1, 10) // 色彩平面
  header.writeUInt16LE(32, 12) // 位深
  header.writeUInt32LE(png.length, 14) // 帧数据长度
  header.writeUInt32LE(22, 18) // 帧数据偏移
  return Buffer.concat([header, png])
}

fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(path.join(OUT_DIR, 'icon.png'), renderPng(512))
fs.writeFileSync(path.join(OUT_DIR, 'icon.ico'), pngToIco(renderPng(256)))
console.log(`icons generated: ${path.join(OUT_DIR, 'icon.png')} / ${path.join(OUT_DIR, 'icon.ico')}`)
