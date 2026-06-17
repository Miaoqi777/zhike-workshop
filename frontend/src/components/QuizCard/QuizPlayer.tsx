import { useState } from 'react';
import { Radio, Button, Space, Progress, Typography, Card } from 'antd';
import { LeftOutlined, RightOutlined, CheckOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

interface QuizItem {
  id: string;
  question: string;
  options: string[];
}

interface Props {
  quizzes: QuizItem[];
  onSubmit: (answers: Record<string, string>) => void;
  loading?: boolean;
}

export default function QuizPlayer({ quizzes, onSubmit, loading }: Props) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const current = quizzes[currentIdx];
  const progress = Math.round(((currentIdx + 1) / quizzes.length) * 100);
  const allAnswered = Object.keys(answers).length === quizzes.length;

  return (
    <div className="max-w-2xl mx-auto">
      <Progress percent={progress} className="mb-4" showInfo={false} />
      <Text type="secondary" className="block mb-4">
        第 {currentIdx + 1} / {quizzes.length} 题
      </Text>

      <Card className="mb-4">
        <Title level={5} className="!mb-4">{current.question}</Title>
        <Radio.Group
          className="w-full"
          value={answers[current.id]}
          onChange={(e) => setAnswers({ ...answers, [current.id]: e.target.value })}
        >
          <Space direction="vertical" className="w-full">
            {current.options.map((opt) => {
              const letter = opt.charAt(0);
              return (
                <Radio key={letter} value={letter} className="block p-2 rounded hover:bg-gray-50 w-full">
                  {opt}
                </Radio>
              );
            })}
          </Space>
        </Radio.Group>
      </Card>

      <div className="flex justify-between">
        <Button
          icon={<LeftOutlined />}
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => i - 1)}
        >
          上一题
        </Button>
        {currentIdx < quizzes.length - 1 ? (
          <Button
            type="primary"
            icon={<RightOutlined />}
            disabled={!answers[current.id]}
            onClick={() => setCurrentIdx((i) => i + 1)}
          >
            下一题
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<CheckOutlined />}
            onClick={() => onSubmit(answers)}
            loading={loading}
            disabled={!allAnswered}
          >
            提交答案
          </Button>
        )}
      </div>
    </div>
  );
}
