import { Layout, Button, Space, Avatar, Dropdown, Typography } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';

const { Header } = Layout;

export default function AppHeader() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const homePath = user?.role === 'teacher' ? '/teacher/courses' : '/student/courses';

  return (
    <Header className="flex items-center justify-between bg-white px-4 shadow-sm border-b border-gray-200 h-14">
      <Space>
        <Button
          type="text"
          icon={sidebarOpen ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
          onClick={toggleSidebar}
          className="hide-on-mobile"
        />
        <Typography.Title
          level={5}
          className="!mb-0 cursor-pointer text-primary-500"
          onClick={() => navigate(homePath)}
        >
          🧠 智课工坊
        </Typography.Title>
      </Space>

      <Space>
        <Button type="text" icon={<HomeOutlined />} onClick={() => navigate(homePath)}>
          首页
        </Button>
        <Dropdown
          menu={{
            items: [
              { key: 'role', label: `角色: ${user?.role === 'teacher' ? '教师' : '学生'}`, disabled: true },
              { type: 'divider' },
              {
                key: 'logout',
                icon: <LogoutOutlined />,
                label: '退出登录',
                danger: true,
                onClick: handleLogout,
              },
            ],
          }}
        >
          <Space className="cursor-pointer">
            <Avatar icon={<UserOutlined />} className="bg-primary-500" />
            <span className="hide-on-mobile">{user?.username}</span>
          </Space>
        </Dropdown>
      </Space>
    </Header>
  );
}
