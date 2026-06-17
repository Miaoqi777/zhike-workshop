import { Card, Button, Typography, Row, Col, Tag, Empty, App, Input, Space } from 'antd';
import { SearchOutlined, BookOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import * as courseService from '@/services/courseService';
import StudentLayout from '@/components/Layout/StudentLayout';
import type { Course } from '@/types/course';

const { Title, Text } = Typography;

export default function CourseListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [search, setSearch] = useState('');

  const { data } = useQuery({
    queryKey: ['student-courses'],
    queryFn: () => courseService.listCourses(),
  });

  const enrollMutation = useMutation({
    mutationFn: (id: string) => courseService.enrollCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-courses'] });
      message.success('加入成功！');
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      message.error(err?.response?.data?.detail || '加入失败');
    },
  });

  const courses: Course[] = data?.items || [];
  const filtered = courses.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <StudentLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <Title level={4} className="!mb-0">课程广场</Title>
        <Input
          prefix={<SearchOutlined />}
          placeholder="搜索课程..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
          allowClear
        />
      </div>

      {filtered.length === 0 ? (
        <Empty description="暂无可加入的课程" className="mt-20" />
      ) : (
        <Row gutter={[16, 16]}>
          {filtered.map((course) => (
            <Col xs={24} sm={12} lg={8} key={course.id}>
              <Card
                hoverable
                onClick={() => navigate(`/student/courses/${course.id}`)}
              >
                <Card.Meta
                  avatar={<BookOutlined className="text-2xl text-blue-500" />}
                  title={course.name}
                  description={
                    <div>
                      <Text type="secondary" ellipsis className="block mb-2">
                        {course.description || '暂无描述'}
                      </Text>
                      <Space wrap>
                        <Tag icon={<UserOutlined />}>{course.teacher_name}</Tag>
                        <Tag color="blue">{course.knowledge_count} 知识点</Tag>
                        <Tag>{course.student_count} 名同学</Tag>
                      </Space>
                    </div>
                  }
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </StudentLayout>
  );
}
