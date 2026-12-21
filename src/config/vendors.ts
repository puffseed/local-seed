export interface AiVendor {
  id: string
  name: string
  baseUrl: string
  defaultModel: string
}

export const AI_VENDORS: AiVendor[] = [
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', defaultModel: 'deepseek-chat' },
  { id: 'zhipu', name: '智谱 GLM', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', defaultModel: 'glm-4.5-air' },
  { id: 'moonshot', name: 'Moonshot Kimi', baseUrl: 'https://api.moonshot.cn/v1', defaultModel: 'moonshot-v1-8k' },
  { id: 'qwen', name: '阿里通义', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', defaultModel: 'qwen-plus' },
  { id: 'custom', name: 'OpenAI 兼容自定义', baseUrl: '', defaultModel: '' },
]

export function findVendor(id: string): AiVendor | undefined {
  return AI_VENDORS.find((v) => v.id === id)
}
