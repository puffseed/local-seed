/** 宿主垫片（预览应用）：AI 客户端（testChatCompletion 空实现） */
export async function testChatCompletion(): Promise<never> {
  throw new Error('预览应用无 AI 客户端')
}

export default {
  testChatCompletion,
}
