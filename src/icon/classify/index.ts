/**
 * 业务说明：图标分类汇总入口（按语义拆分，便于定位与增量维护）
 *
 * - navigation  导航 / 折叠 / 菜单 / 更多
 * - action      通用操作
 * - document    文档 / 文件类型
 * - media       预览 / 扫描
 * - trash       删除 / 回收站
 * - workspace   工作台业务入口
 * - system      系统 / 窗口 / 设置 / 资源
 * - marketing   首页卖点图标
 *
 * 对外请优先从 @/icon 引入；新增图标请放入对应分类文件。
 */
export * from './navigation'
export * from './action'
export * from './document'
export * from './media'
export * from './trash'
export * from './workspace'
export * from './system'
export * from './marketing'
