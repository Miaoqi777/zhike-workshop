/** 课程API */

import api from './api';
import type { Course, CourseCreate } from '@/types/course';

export async function listCourses(params?: { page?: number; page_size?: number }) {
  const { data } = await api.get('/courses', { params });
  return data;
}

export async function createCourse(payload: CourseCreate) {
  const { data } = await api.post('/courses', payload);
  return data;
}

export async function getCourse(id: string) {
  const { data } = await api.get(`/courses/${id}`);
  return data;
}

export async function updateCourse(id: string, payload: Partial<CourseCreate & { status: string }>) {
  const { data } = await api.put(`/courses/${id}`, payload);
  return data;
}

export async function deleteCourse(id: string) {
  await api.delete(`/courses/${id}`);
}

export async function enrollCourse(id: string) {
  const { data } = await api.post(`/courses/${id}/enroll`);
  return data;
}
