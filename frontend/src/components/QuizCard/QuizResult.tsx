import { Result, Button, Typography, Card, Tag, Space } from 'antd';
import { TrophyOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

interface QuizResultData {
  total: number;
  correct: number;
  score: number;
  details: Array<{
    quiz_id: string;
    selected: string;
    correct_answer: string;
    is_correct: boolean;
    explanation?: string;
  }>;
}

interface Props {
  result: QuizResultData;
  questions: Array<{ id: string; question: string; options: string[] }>;
  onRetry: () => void;
  onBack: () => void;
}

export default function QuizResult({ result, questions, onRetry, onBack }: Props) {
  const isPassed = result.score >= 60;

  return (
    <div className="max-w-2xl mx-auto">
      <Result
        status={isPassed ? 'success' : 'info'}
        icon={isPassed ? <TrophyOutlined className="text-yellow-500" /> : undefined}
        title={`得分：${result.score} 分`}
        subTitle={
          <span>
            答对 <Text strong className="text-green-500">{result.correct}</Text> /
            共 <Text strong>{result.total}</Text> 题
          </span>
        }
        extra={[
          <Button key="back" onClick={onBack}>返回学习</Button>,
          <Button key="retry" type="primary" onClick={onRetry}>重新作答</Button>,
        ]}
      />

      <Title level={5} className="!mb-3">答题详情</Title>
      <Space direction="vertical" className="w-full">
        {result.details.map((d, idx) => {
          const quiz = questions.find((q) => q.id === d.quiz_id);
          if (!quiz) return null;
          return (
            <Card key={d.quiz_id} size="small" className={
              d.is_correct ? 'border-green-200' : 'border-red-200'
            }>
              <div className="flex items-center gap-2 mb-2">
                <Tag color={d.is_correct ? 'green' : 'red'}>
                  {d.is_correct ? '✓ 正确' : '✗ 错误'}
                </Tag>
                <Text strong className="text-sm">{idx + 1}. {quiz.question}</Text>
              </div>
              <div className="text-sm">
                {quiz.options.map((opt) => {
                  const letter = opt.charAt(0);
                  return (
                    <div key={letter} className={
                      letter === d.correct_answer ? 'text-green-600 font-bold' :
                      letter === d.selected && !d.is_correct ? 'text-red-600 line-through' : ''
                    }>
                      {opt}
                      {letter === d.correct_answer ? ' ✓' : ''}
                    </div>
                  );
                })}
              </div>
              {d.explanation && (
                <Text type="secondary" className="text-xs mt-1 block">
                  💡 {d.explanation}
                </Text>
              )}
            </Card>
          );
        })}
      </Space>
    </div>
  );
}
