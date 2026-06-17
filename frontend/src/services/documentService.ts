/** 文档API */

import api from './api';

export async function uploadDocument(courseId: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(`/courses/${courseId}/documents/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  return data;
}

export async function listDocuments(courseId: string) {
  const { data } = await api.get(`/courses/${courseId}/documents`);
  return data;
}

export async function getDocument(courseId: string, docId: string) {
  const { data } = await api.get(`/courses/${courseId}/documents/${docId}`);
  return data;
}

export async function deleteDocument(courseId: string, docId: string) {
  await api.delete(`/courses/${courseId}/documents/${docId}`);
}
