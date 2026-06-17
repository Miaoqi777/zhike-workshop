import { useParams, useNavigate } from 'react-router-dom';
import { Card, Typography, Button, List, Tag, Space, App, Empty, Spin } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import * as quizService from '@/services/quizService';
import TeacherLayout from '@/components/Layout/TeacherLayout';
import type { Quiz } from '@/types/quiz';

const { Title, Text } = Typography;

export default function QuizManagePage() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const { data: quizzes, isLoading, refetch } = useQuery({
    queryKey: ['quizzes', courseId],
    queryFn: () => quizService.listQuizzes(courseId!),
    enabled: !!courseId,
  });

  const diffColors: Record<number, string> = { 1: 'green', 2: 'cyan', 3: 'blue', 4: 'orange', 5: 'red' };

  return (
    <TeacherLayout>
      <div className="flex items-center justify-between mb-4">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/teacher/courses/${courseId}`)}>
            返回
          </Button>
          <Title level={4} className="!mb-0">随堂测验管理</Title>
        </Space>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>刷新</Button>
      </div>

      <Card>
        {isLoading ? (
          <div className="text-center py-12"><Spin size="large" /></div>
        ) : !quizzes?.length ? (
          <Empty description="暂无测验题目，请先回到课程页面点击「生成随堂测验」">
            <Button type="primary" onClick={() => navigate(`/teacher/courses/${courseId}`)}>
              返回课程页
            </Button>
          </Empty>
        ) : (
          <List
            dataSource={quizzes}
            renderItem={(quiz: Quiz) => (
              <List.Item>
                <List.Item.Meta
                  avatar={
                    <Tag color={diffColors[quiz.difficulty]}>
                      {'⭐'.repeat(quiz.difficulty)}
                    </Tag>
                  }
                  title={quiz.question}
                  description={
                    <div>
                      <Space wrap className="mb-2">
                        {quiz.options.map((opt, i) => (
                          <Tag key={i} color={opt.startsWith(quiz.correct_answer + '.') ? 'green' : 'default'}>
                            {opt}
                          </Tag>
                        ))}
                      </Space>
                      {quiz.explanation && (
                        <div>
                          <Text type="secondary">解析：</Text>
                          <Text>{quiz.explanation}</Text>
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </TeacherLayout>
  );
}
