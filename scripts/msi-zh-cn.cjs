/**
 * 业务说明：MSI WiX 工程生成后钩子 —— 切到简体中文
 * - electron-builder 模板写死 Language=1033（美式英语）+ Codepage=65001
 * - 配合 msi.additionalLightArgs: -cultures:zh-CN，WixUI 向导文案走 WixUI_zh-CN
 * - Product Language=2052（zh-CN）、Codepage=936（GBK），避免中文串 LGHT0311
 * 参考：FireGiant WixUI Localization、electron-builder additionalLightArgs（#7853 / #8120）
 */
const fs = require('node:fs')
const path = require('node:path')

/** @param {string} projectFile electron-builder 传入的 project.wxs 绝对路径 */
module.exports = async function msiProjectCreated(projectFile) {
  const wxsPath =
    projectFile.endsWith('.wxs') && fs.existsSync(projectFile)
      ? projectFile
      : path.join(projectFile, 'project.wxs')

  if (!fs.existsSync(wxsPath)) {
    console.warn(`· msi-zh-cn: 未找到 ${wxsPath}`)
    return
  }

  let xml = fs.readFileSync(wxsPath, 'utf8')
  xml = xml
    .replace(/Language="1033"/g, 'Language="2052"')
    .replace(/Codepage="65001"/g, 'Codepage="936"')
    .replace(
      'Windows 7 and above is required',
      '需要 Windows 7 或更高版本',
    )
    .replace(
      /A newer version of "\[ProductName\]" is already installed\./g,
      '已安装更新版本的「[ProductName]」，无法继续安装。',
    )
    // 完成页勾选：Run Xxx → 运行 Xxx（electron-builder 模板硬编码英文）
    .replace(
      /WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT" Value="Run ([^"]+)"/g,
      'WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT" Value="运行 $1"',
    )

  fs.writeFileSync(wxsPath, xml, 'utf8')
  console.log('· msi-zh-cn: 已切换 Product 语言为简体中文（2052 / GBK 936），完成页勾选已汉化')
}
