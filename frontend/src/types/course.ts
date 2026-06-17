/** 课程相关类型 */

export interface Course {
  id: string;
  name: string;
  description?: string;
  cover_image?: string;
  teacher_id: string;
  teacher_name?: string;
  status: 'draft' | 'published' | 'archived';
  student_count: number;
  knowledge_count: number;
  created_at: string;
  updated_at: string;
}

export interface CourseCreate {
  name: string;
  description?: string;
  cover_image?: string;
}
