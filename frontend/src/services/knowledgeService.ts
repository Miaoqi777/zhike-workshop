/** 知识点API */

import api from './api';
import type { GraphData } from '@/types/knowledge';

export async function generateKnowledge(courseId: string, documentIds?: string[]) {
  const { data } = await api.post(`/courses/${courseId}/knowledge/generate`, {
    document_ids: documentIds || null,
  });
  return data;
}

export async function listKnowledgePoints(courseId: string) {
  const { data } = await api.get(`/courses/${courseId}/knowledge`);
  return data;
}

export async function getKnowledgeGraph(courseId: string): Promise<GraphData> {
  const { data } = await api.get(`/courses/${courseId}/knowledge/graph`);
  return data;
}

export async function updateKnowledgePoint(courseId: string, kpId: string, payload: Record<string, unknown>) {
  const { data } = await api.put(`/courses/${courseId}/knowledge/${kpId}`, payload);
  return data;
}

export async function deleteKnowledgePoint(courseId: string, kpId: string) {
  await api.delete(`/courses/${courseId}/knowledge/${kpId}`);
}

export async function updateRelations(courseId: string, payload: {
  source_kp_id: string;
  target_kp_id: string;
  relation_type: string;
  weight?: number;
  description?: string;
}) {
  const { data } = await api.put(`/courses/${courseId}/knowledge/graph/relations`, payload);
  return data;
}
