import { useState } from 'react';
import { Form, Input, Button, Card, Typography, App, Radio } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

const { Title, Text, Link } = Typography;

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const { message } = App.useApp();

  const onFinish = async (values: { username: string; email: string; password: string; role: string }) => {
    setLoading(true);
    try {
      await register(values.username, values.email, values.password, values.role);
      message.success('注册成功！');
      const path = values.role === 'teacher' ? '/teacher/courses' : '/student/courses';
      navigate(path, { replace: true });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4">
      <Card className="w-full max-w-md shadow-lg" bordered={false}>
        <div className="text-center mb-6">
          <Title level={2} className="!mb-1">🧠 智课工坊</Title>
          <Text type="secondary">创建您的账号</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} size="large" initialValues={{ role: 'student' }}>
          <Form.Item
            name="role"
            label="选择身份"
            rules={[{ required: true }]}
          >
            <Radio.Group className="w-full">
              <Radio.Button value="teacher" className="w-1/2 text-center">👩‍🏫 我是教师</Radio.Button>
              <Radio.Button value="student" className="w-1/2 text-center">👨‍🎓 我是学生</Radio.Button>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            name="username"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 2, max: 50, message: '用户名长度2-50个字符' },
            ]}
          >
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="邮箱" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6个字符' },
            ]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              注 册
            </Button>
          </Form.Item>
        </Form>

        <div className="text-center">
          <Text type="secondary">已有账号？</Text>{' '}
          <Link onClick={() => navigate('/login')}>去登录</Link>
        </div>
      </Card>
    </div>
  );
}
