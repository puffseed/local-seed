export const ErrorCode = {
  AUTH_INVALID_KEY: 'LS-AUTH-001',
  AUTH_INSUFFICIENT: 'LS-AUTH-002',
  NET_UNREACHABLE: 'LS-NET-001',
  NET_TIMEOUT: 'LS-NET-002',
  NET_OFFLINE_MODE: 'LS-NET-003',
  MODEL_NOT_FOUND: 'LS-MODEL-001',
  MODEL_OVERLOADED: 'LS-MODEL-002',
  CTX_TOO_LONG: 'LS-CTX-001',
  RAG_PARSE_FAILED: 'LS-RAG-001',
  VAULT_UNAVAILABLE: 'LS-VAULT-001',
  PROVIDER_UNSUPPORTED: 'LS-PROVIDER-001',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export interface LocalSeedErrorPayload {
  code: ErrorCode | string
  message: string
  retryable: boolean
}

export const ERROR_HINTS: Record<ErrorCode, { title: string; hint: string; action?: string }> = {
  'LS-AUTH-001': { title: '密钥无效', hint: '请到设置页重新填写该厂商的 API Key', action: '打开厂商设置' },
  'LS-AUTH-002': { title: '额度不足', hint: '当前 Key 额度或配额已用尽', action: '更换密钥' },
  'LS-NET-001': { title: '网络不可达', hint: '请检查网络或厂商服务状态', action: '重试' },
  'LS-NET-002': { title: '请求超时', hint: '厂商响应超时，可稍后重试', action: '重试' },
  'LS-NET-003': { title: '硬离线已开启', hint: '当前禁止一切出网请求', action: '关闭硬离线' },
  'LS-MODEL-001': { title: '模型不存在', hint: '请确认模型 ID 或重新拉取模型列表' },
  'LS-MODEL-002': { title: '本地资源不足', hint: '显存或内存不足，可改用更小量化模型' },
  'LS-CTX-001': { title: '上下文超限', hint: '会话过长，已尝试裁剪仍超出模型窗口' },
  'LS-RAG-001': { title: '文档解析失败', hint: '请确认文件格式后重新导入' },
  'LS-VAULT-001': { title: '凭据库不可用', hint: '系统凭据服务异常，密钥无法安全保存' },
  'LS-PROVIDER-001': { title: '厂商不受支持', hint: '当前运行时无法使用该 Provider' },
}
