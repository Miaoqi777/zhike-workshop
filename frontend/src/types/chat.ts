/** 对话相关类型 */

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  created_at?: string;
}

export interface ChatSource {
  chunk_id: string;
  document: string;
  content: string;
}

export interface ExplanationResult {
  explanation: string;
  cached: boolean;
  related_knowledge?: string;
}
