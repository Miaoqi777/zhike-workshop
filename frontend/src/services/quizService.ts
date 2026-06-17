/** 测验API */

import api from './api';
import type { Quiz, QuizSubmitAnswer, QuizResult } from '@/types/quiz';

export async function generateQuizzes(courseId: string, count = 10) {
  const { data } = await api.post(`/courses/${courseId}/quizzes/generate`, { count });
  return data;
}

export async function listQuizzes(courseId: string): Promise<Quiz[]> {
  const { data } = await api.get(`/courses/${courseId}/quizzes`);
  return data;
}

export async function updateQuiz(courseId: string, quizId: string, payload: Record<string, unknown>) {
  const { data } = await api.put(`/courses/${courseId}/quizzes/${quizId}`, payload);
  return data;
}

export async function submitQuiz(courseId: string, answers: QuizSubmitAnswer[]): Promise<QuizResult> {
  const { data } = await api.post(`/courses/${courseId}/quizzes/submit`, { answers });
  return data;
}
