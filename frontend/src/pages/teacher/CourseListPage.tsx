import { useState } from 'react';
import { Card, Button, Modal, Form, Input, Typography, Row, Col, Tag, Empty, App, Space } from 'antd';
import { PlusOutlined, BookOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as courseService from '@/services/courseService';
import TeacherLayout from '@/components/Layout/TeacherLayout';
import type { Course } from '@/types/course';

const { Title, Text } = Typography;

export default function CourseListPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => courseService.listCourses(),
  });

  const createMutation = useMutation({
    mutationFn: (values: { name: string; description?: string }) =>
      courseService.createCourse(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
      message.success('课程创建成功！');
      setModalOpen(false);
      form.resetFields();
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      message.error(err?.response?.data?.detail || '创建失败');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
      message.success('课程已删除');
    },
  });

  const courses: Course[] = data?.items || [];

  return (
    <TeacherLayout>
      <div className="flex justify-between items-center mb-6">
        <Title level={4} className="!mb-0">我的课程</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          创建课程
        </Button>
      </div>

      {courses.length === 0 && !isLoading ? (
        <Empty
          description="还没有课程，点击上方按钮创建第一门课程"
          className="mt-20"
        >
          <Button type="primary" onClick={() => setModalOpen(true)}>
            创建课程
          </Button>
        </Empty>
      ) : (
        <Row gutter={[16, 16]}>
          {courses.map((course) => (
            <Col xs={24} sm={12} lg={8} key={course.id}>
              <Card
                hoverable
                onClick={() => navigate(`/teacher/courses/${course.id}`)}
                actions={[
                  <EditOutlined
                    key="edit"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/teacher/courses/${course.id}`);
                    }}
                  />,
                  <DeleteOutlined
                    key="delete"
                    className="text-red-500"
                    onClick={(e) => {
                      e.stopPropagation();
                      Modal.confirm({
                        title: '确认删除',
                        content: `确定要删除课程"${course.name}"吗？`,
                        okText: '删除',
                        okType: 'danger',
                        cancelText: '取消',
                        onOk: () => deleteMutation.mutate(course.id),
                      });
                    }}
                  />,
                ]}
              >
                <Card.Meta
                  avatar={<BookOutlined className="text-2xl text-blue-500" />}
                  title={course.name}
                  description={
                    <Space direction="vertical" size={4} className="w-full">
                      <Text type="secondary" ellipsis>
                        {course.description || '暂无描述'}
                      </Text>
                      <div className="flex gap-3">
                        <Tag color="blue">{course.knowledge_count} 个知识点</Tag>
                        <Tag>{course.student_count} 名学生</Tag>
                        <Tag color={course.status === 'published' ? 'green' : 'default'}>
                          {course.status === 'published' ? '已发布' : course.status === 'draft' ? '草稿' : '已归档'}
                        </Tag>
                      </div>
                    </Space>
                  }
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Modal
        title="创建新课程"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(values) => createMutation.mutate(values)}>
          <Form.Item name="name" label="课程名称" rules={[{ required: true, message: '请输入课程名称' }]}>
            <Input placeholder="例如：C语言程序设计" />
          </Form.Item>
          <Form.Item name="description" label="课程描述">
            <Input.TextArea placeholder="简要描述课程内容..." rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </TeacherLayout>
  );
}
