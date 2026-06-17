/** 对话API */

import api from './api';
import type { ChatMessage, ExplanationResult } from '@/types/chat';

// SSE流式聊天（不使用axios，直接fetch）
export function chatStream(
  courseId: string,
  question: string,
  history: { role: string; content: string }[],
  onToken: (token: string) => void,
  onDone: (sources: ChatMessage['sources']) => void,
  onError: (error: Error) => void,
): AbortController {
  const controller = new AbortController();
  const token = localStorage.getItem('zhike_token');

  fetch(`${api.defaults.baseURL}/courses/${courseId}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ question, history }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) {
                onDone(data.sources || []);
              } else if (data.token) {
                onToken(data.token);
              }
            } catch { /* ignore parse errors */ }
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== 'AbortError') {
        onError(err);
      }
    });

  return controller;
}

export async function getChatHistory(courseId: string, limit = 50) {
  const { data } = await api.get(`/courses/${courseId}/chat/history`, { params: { limit } });
  return data.messages || [];
}

export async function clearChatHistory(courseId: string) {
  await api.delete(`/courses/${courseId}/chat/history`);
}

export async function explainText(courseId: string, selectedText: string): Promise<ExplanationResult> {
  const { data } = await api.post(`/courses/${courseId}/explain`, {
    selected_text: selectedText,
  });
  return data;
}
