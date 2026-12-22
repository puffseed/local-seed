export interface KnowledgeBase {
  id: string
  name: string
  embedModel: string
  dim: number
  createdAt: number
}

export interface RagHit {
  chunkId: string
  docId: string
  title: string
  text: string
  page?: number
  heading?: string
  score: number
}
