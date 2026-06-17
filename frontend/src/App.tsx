import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

// Lazy load pages (simplified — all directly imported for MVP)
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import TeacherCourseList from '@/pages/teacher/CourseListPage';
import TeacherCourseDetail from '@/pages/teacher/CourseDetailPage';
import TeacherGraphEditor from '@/pages/teacher/GraphEditorPage';
import TeacherQuizManage from '@/pages/teacher/QuizManagePage';
import StudentCourseList from '@/pages/student/CourseListPage';
import StudentCourseLearn from '@/pages/student/CourseLearnPage';
import StudentQuizPage from '@/pages/student/QuizPage';
import LandingPage from '@/pages/LandingPage';

function PrivateRoute({ children, role }: { children: React.ReactNode; role?: 'teacher' | 'student' }) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role && user?.role !== role) {
    const redirectTo = user?.role === 'teacher' ? '/teacher/courses' : '/student/courses';
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { loadUser, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    loadUser();
  }, []);

  const defaultRoute = isAuthenticated
    ? user?.role === 'teacher'
      ? '/teacher/courses'
      : '/student/courses'
    : '/';

  return (
    <Routes>
      {/* 公共页面 */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* 教师端 */}
      <Route
        path="/teacher/courses"
        element={<PrivateRoute role="teacher"><TeacherCourseList /></PrivateRoute>}
      />
      <Route
        path="/teacher/courses/:id"
        element={<PrivateRoute role="teacher"><TeacherCourseDetail /></PrivateRoute>}
      />
      <Route
        path="/teacher/courses/:id/graph"
        element={<PrivateRoute role="teacher"><TeacherGraphEditor /></PrivateRoute>}
      />
      <Route
        path="/teacher/courses/:id/quizzes"
        element={<PrivateRoute role="teacher"><TeacherQuizManage /></PrivateRoute>}
      />

      {/* 学生端 */}
      <Route
        path="/student/courses"
        element={<PrivateRoute role="student"><StudentCourseList /></PrivateRoute>}
      />
      <Route
        path="/student/courses/:id"
        element={<PrivateRoute role="student"><StudentCourseLearn /></PrivateRoute>}
      />
      <Route
        path="/student/courses/:id/quiz"
        element={<PrivateRoute role="student"><StudentQuizPage /></PrivateRoute>}
      />

      {/* 兜底 */}
      <Route path="*" element={<Navigate to={defaultRoute} replace />} />
    </Routes>
  );
}
