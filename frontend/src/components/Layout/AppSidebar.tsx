import { Layout, Menu } from 'antd';
import {
  BookOutlined,
  ApartmentOutlined,
  QuestionCircleOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';

const { Sider } = Layout;

export default function AppSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { sidebarOpen } = useUIStore();

  const isTeacher = user?.role === 'teacher';
  const courseId = location.pathname.split('/')[3]; // Extract course ID from URL

  const teacherItems = [
    { key: '/teacher/courses', icon: <BookOutlined />, label: '我的课程' },
    ...(courseId
      ? [
          { key: `/teacher/courses/${courseId}`, icon: <UploadOutlined />, label: '课程管理' },
          { key: `/teacher/courses/${courseId}/graph`, icon: <ApartmentOutlined />, label: '知识图谱' },
          { key: `/teacher/courses/${courseId}/quizzes`, icon: <QuestionCircleOutlined />, label: '随堂测验' },
        ]
      : []),
  ];

  const studentItems = [
    { key: '/student/courses', icon: <BookOutlined />, label: '课程广场' },
    ...(courseId
      ? [
          { key: `/student/courses/${courseId}`, icon: <ApartmentOutlined />, label: '课程学习' },
          { key: `/student/courses/${courseId}/quiz`, icon: <QuestionCircleOutlined />, label: '随堂测验' },
        ]
      : []),
  ];

  const items = isTeacher ? teacherItems : studentItems;

  return (
    <Sider
      trigger={null}
      collapsible
      collapsed={!sidebarOpen}
      width={200}
      className="border-r border-gray-200 bg-white !min-h-screen"
      breakpoint="lg"
    >
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={items}
        onClick={({ key }) => navigate(key)}
        className="mt-4 border-r-0"
      />
    </Sider>
  );
}
