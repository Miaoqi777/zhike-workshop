/** 测验相关类型 */

export interface Quiz {
  id: string;
  course_id: string;
  knowledge_point_id?: string;
  question: string;
  options: string[];
  correct_answer?: string; // 教师端可见
  explanation?: string;
  difficulty: number;
  created_by: 'ai' | 'teacher';
  created_at: string;
}

export interface QuizSubmitAnswer {
  quiz_id: string;
  selected_answer: string;
}

export interface QuizResult {
  total: number;
  correct: number;
  score: number;
  details: QuizResultDetail[];
}

export interface QuizResultDetail {
  quiz_id: string;
  selected: string;
  correct_answer: string;
  is_correct: boolean;
  explanation?: string;
}
