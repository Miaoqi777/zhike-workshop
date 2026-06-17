import { useNavigate, useLocation } from 'react-router-dom';
import { BookOutlined, ApartmentOutlined, QuestionCircleOutlined, HomeOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

export default function MobileBottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();

  const isTeacher = user?.role === 'teacher';
  // Extract course ID from URL (e.g., /teacher/courses/123 -> 123)
  const parts = location.pathname.split('/');
  const courseId = parts.length > 3 ? parts[3] : null;

  const tabs = isTeacher
    ? [
        { key: '/teacher/courses', icon: <HomeOutlined />, label: '课程' },
        ...(courseId
          ? [
              { key: `/teacher/courses/${courseId}`, icon: <BookOutlined />, label: '管理' },
              { key: `/teacher/courses/${courseId}/graph`, icon: <ApartmentOutlined />, label: '图谱' },
              { key: `/teacher/courses/${courseId}/quizzes`, icon: <QuestionCircleOutlined />, label: '测验' },
            ]
          : []),
      ]
    : [
        { key: '/student/courses', icon: <HomeOutlined />, label: '课程' },
        ...(courseId
          ? [
              { key: `/student/courses/${courseId}`, icon: <ApartmentOutlined />, label: '学习' },
              { key: `/student/courses/${courseId}/quiz`, icon: <QuestionCircleOutlined />, label: '测验' },
            ]
          : []),
      ];

  const currentKey = location.pathname;

  return (
    <nav className="show-on-mobile mobile-bottom-nav">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => navigate(tab.key)}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-colors ${
            currentKey === tab.key
              ? 'text-primary-500 bg-blue-50'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <span className="text-lg">{tab.icon}</span>
          <span className="text-xs">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
