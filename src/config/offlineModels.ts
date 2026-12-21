/** 本机离线模型目录（GGUF 文件与下载地址；底座通用层，业务无关） */
export interface OfflineModel {
  id: string
  vendorId: string
  name: string
  file: string
  size: string
  minRamGB: number
  url: string
  officialPage: string
  note: string
}

export interface OfflineVendor {
  id: string
  name: string
  logo: string
}

import deepseekLogo from '@/assets/offline-vendors/deepseek.svg'
import qwenLogo from '@/assets/offline-vendors/qwen.svg'
import zhipuLogo from '@/assets/offline-vendors/zhipu.ico'
import hunyuanLogo from '@/assets/offline-vendors/hunyuan.svg'
import minicpmLogo from '@/assets/offline-vendors/minicpm.svg'

export const OFFLINE_VENDORS: OfflineVendor[] = [
  { id: 'deepseek', name: 'DeepSeek', logo: deepseekLogo },
  { id: 'qwen', name: '阿里通义', logo: qwenLogo },
  { id: 'zhipu', name: '智谱 GLM', logo: zhipuLogo },
  { id: 'hunyuan', name: '腾讯混元', logo: hunyuanLogo },
  { id: 'minicpm', name: '面壁 MiniCPM', logo: minicpmLogo },
]

export const DEFAULT_OFFLINE_VENDOR_ID = 'deepseek'
export const DEFAULT_OFFLINE_MODEL_ID = 'qwen3-4B'

export function getOfflineVendor(id: string): OfflineVendor {
  return OFFLINE_VENDORS.find((item) => item.id === id) ?? OFFLINE_VENDORS[0]
}

export const OFFLINE_MODELS: OfflineModel[] = [
  {
    id: 'qwen3-4B',
    vendorId: 'qwen',
    name: 'Qwen3-4B',
    file: 'Qwen3-4B-Q4_K_M.gguf',
    size: '约 2.5 GB',
    minRamGB: 8,
    url: 'https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/Qwen/Qwen3-4B-GGUF',
    note: 'Q4_K_M · 通用问答推荐',
  },
  {
    id: 'deepseek-r1-1.5B',
    vendorId: 'deepseek',
    name: 'DeepSeek-R1-Distill-Qwen-1.5B',
    file: 'DeepSeek-R1-Distill-Qwen-1.5B-Q4_K_M.gguf',
    size: '约 1.12 GB',
    minRamGB: 4,
    url: 'https://huggingface.co/unsloth/DeepSeek-R1-Distill-Qwen-1.5B-GGUF/resolve/main/DeepSeek-R1-Distill-Qwen-1.5B-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/unsloth/DeepSeek-R1-Distill-Qwen-1.5B-GGUF',
    note: 'Q4_K_M · 低内存可用',
  },
  {
    id: 'qwen3-8B',
    vendorId: 'qwen',
    name: 'Qwen3-8B',
    file: 'Qwen3-8B-Q4_K_M.gguf',
    size: '约 5.0 GB',
    minRamGB: 16,
    url: 'https://huggingface.co/Qwen/Qwen3-8B-GGUF/resolve/main/Qwen3-8B-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/Qwen/Qwen3-8B-GGUF',
    note: 'Q4_K_M · 更强推理',
  },
  {
    id: 'glm-4-9B-0414',
    vendorId: 'zhipu',
    name: 'GLM-4-9B-0414',
    file: 'GLM-4-9B-0414-Q4_K_M.gguf',
    size: '约 6.17 GB',
    minRamGB: 16,
    url: 'https://huggingface.co/unsloth/GLM-4-9B-0414-GGUF/resolve/main/GLM-4-9B-0414-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/unsloth/GLM-4-9B-0414-GGUF',
    note: 'Q4_K_M · 社区量化',
  },
  {
    id: 'hunyuan-7B-instruct',
    vendorId: 'hunyuan',
    name: 'Hunyuan-7B-Instruct',
    file: 'Hunyuan-7B-Instruct-Q4_K_M.gguf',
    size: '约 4.62 GB',
    minRamGB: 16,
    url: 'https://huggingface.co/bartowski/tencent_Hunyuan-7B-Instruct-GGUF/resolve/main/Hunyuan-7B-Instruct-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/bartowski/tencent_Hunyuan-7B-Instruct-GGUF',
    note: 'Q4_K_M · 社区量化',
  },
  {
    id: 'minicpm4-8B',
    vendorId: 'minicpm',
    name: 'MiniCPM4-8B',
    file: 'MiniCPM4-8B-Q4_K_M.gguf',
    size: '约 4.97 GB',
    minRamGB: 16,
    url: 'https://huggingface.co/openbmb/MiniCPM4-8B-GGUF/resolve/main/MiniCPM4-8B-Q4_K_M.gguf',
    officialPage: 'https://huggingface.co/openbmb/MiniCPM4-8B-GGUF',
    note: 'Q4_K_M · 官方量化',
  },
]

export function getOfflineModel(id: string): OfflineModel {
  return OFFLINE_MODELS.find((item) => item.id === id) ?? OFFLINE_MODELS[0]
}

/** 按厂商过滤模型目录 */
export function getOfflineModelsByVendor(vendorId: string): OfflineModel[] {
  return OFFLINE_MODELS.filter((item) => item.vendorId === vendorId)
}

/** 按本机内存推荐可运行模型 */
export function recommendOfflineModel(totalMemoryGB: number, vendorId?: string): OfflineModel {
  const pool = vendorId ? getOfflineModelsByVendor(vendorId) : OFFLINE_MODELS
  if (!pool.length) return OFFLINE_MODELS[0]
  return pool.find((item) => item.minRamGB <= totalMemoryGB) ?? pool[0]
}

const PATH_PREFIX = 'senro:localseed:offline-model-path:'
const ACTIVE_KEY = 'senro:localseed:offline-model:active'

export function readOfflineModelPath(id: string): string {
  try {
    return localStorage.getItem(`${PATH_PREFIX}${id}`) || ''
  } catch {
    return ''
  }
}

export function writeOfflineModelPath(id: string, filePath: string): boolean {
  try {
    localStorage.setItem(`${PATH_PREFIX}${id}`, filePath)
    return true
  } catch {
    return false
  }
}

export function setActiveOfflineModel(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id)
  } catch {}
}

export function getActiveOfflineModelId(): string {
  try {
    return localStorage.getItem(ACTIVE_KEY) || ''
  } catch {
    return ''
  }
}

/** 是否已启用本机离线模型（需激活 id 且已登记本机路径） */
export function isLocalModelActive(): boolean {
  const id = getActiveOfflineModelId()
  return Boolean(id && readOfflineModelPath(id))
}
