import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Typography, Radio, Button, App, Space, Progress, Empty, Spin, Result } from 'antd';
import { ArrowLeftOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as quizService from '@/services/quizService';
import StudentLayout from '@/components/Layout/StudentLayout';
import type { Quiz, QuizResult } from '@/types/quiz';

const { Title, Text } = Typography;

export default function QuizPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ['quizzes', courseId],
    queryFn: () => quizService.listQuizzes(courseId!),
    enabled: !!courseId,
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const answerList = Object.entries(answers).map(([quiz_id, selected_answer]) => ({
        quiz_id,
        selected_answer,
      }));
      const res = await quizService.submitQuiz(courseId!, answerList);
      setResult(res);
      message.success('提交成功！');
    } catch {
      message.error('提交失败');
    }
    setSubmitting(false);
  };

  if (result) {
    return (
      <StudentLayout>
        <Result
          status={result.score >= 60 ? 'success' : 'info'}
          title={`得分：${result.score}分`}
          subTitle={`正确 ${result.correct} / ${result.total} 题`}
          extra={[
            <Button key="back" onClick={() => navigate(`/student/courses/${courseId}`)}>
              返回学习页
            </Button>,
            <Button key="retry" type="primary" onClick={() => { setResult(null); setCurrentIdx(0); setAnswers({}); }}>
              重新作答
            </Button>,
          ]}
        />
        <div className="max-w-2xl mx-auto">
          {result.details.map((d: any) => {
            const quiz = quizzes?.find((q: Quiz) => q.id === d.quiz_id);
            return (
              <Card key={d.quiz_id} className="mb-3" size="small">
                <Text strong>{quiz?.question}</Text>
                <div className="mt-2">
                  {quiz?.options.map((opt: string) => (
                    <div key={opt} className={
                      opt.startsWith(d.correct_answer + '.') ? 'text-green-600 font-bold' :
                      opt.startsWith(d.selected + '.') && !d.is_correct ? 'text-red-600' : ''
                    }>
                      {opt} {opt.startsWith(d.correct_answer + '.') && ' ✓'}
                    </div>
                  ))}
                </div>
                {d.explanation && <Text type="secondary" className="mt-1 block">{d.explanation}</Text>}
              </Card>
            );
          })}
        </div>
      </StudentLayout>
    );
  }

  if (isLoading) return <StudentLayout><div className="text-center py-20"><Spin size="large" /></div></StudentLayout>;
  if (!quizzes?.length) return <StudentLayout><Empty description="暂无测验" /></StudentLayout>;

  const currentQuiz: Quiz = quizzes[currentIdx];
  const progress = Math.round(((currentIdx + 1) / quizzes.length) * 100);

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/student/courses/${courseId}`)}>返回</Button>
          <Text>第 {currentIdx + 1} / {quizzes.length} 题</Text>
        </div>
        <Progress percent={progress} className="mb-4" showInfo={false} />

        <Card>
          <Title level={5} className="!mb-4">{currentQuiz.question}</Title>
          <Radio.Group
            className="w-full"
            value={answers[currentQuiz.id]}
            onChange={(e) => setAnswers({ ...answers, [currentQuiz.id]: e.target.value })}
          >
            <Space direction="vertical" className="w-full">
              {currentQuiz.options.map((opt) => {
                const letter = opt.charAt(0);
                return <Radio key={letter} value={letter} className="block p-2 rounded hover:bg-gray-50">{opt}</Radio>;
              })}
            </Space>
          </Radio.Group>

          <div className="flex justify-between mt-6">
            <Button disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => i - 1)}>上一题</Button>
            {currentIdx < quizzes.length - 1 ? (
              <Button type="primary" disabled={!answers[currentQuiz.id]} onClick={() => setCurrentIdx((i) => i + 1)}>
                下一题
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={handleSubmit}
                loading={submitting}
                disabled={Object.keys(answers).length < quizzes.length}
              >
                提交答案
              </Button>
            )}
          </div>
        </Card>
      </div>
    </StudentLayout>
  );
}
