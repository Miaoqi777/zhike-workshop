import { Card, Typography, Spin, Tag, Empty } from 'antd';
import { BulbOutlined, CodeOutlined, FunctionOutlined, FileTextOutlined } from '@ant-design/icons';

const { Text, Paragraph } = Typography;

interface Props {
  selectedText: string;
  explanation: string;
  loading: boolean;
}

function detectIcon(text: string) {
  if (/\b(int|var|let|const|def|class|function|return|if|for|while)\b/.test(text)) {
    return <CodeOutlined className="text-green-500" />;
  }
  if (/[=+\-*/^∑∫√∂αβπ]/.test(text)) {
    return <FunctionOutlined className="text-red-500" />;
  }
  return <FileTextOutlined className="text-blue-500" />;
}

export default function ExplanationPanel({ selectedText, explanation, loading }: Props) {
  if (!selectedText) {
    return (
      <Card className="h-full">
        <Empty
          image={<BulbOutlined className="text-4xl text-gray-300" />}
          description="选中课本中的代码、公式或文本，这里会显示通俗解读"
        />
      </Card>
    );
  }

  return (
    <Card
      title={
        <span>
          {detectIcon(selectedText)}
          <span className="ml-2">智能解释</span>
        </span>
      }
      size="small"
      className="shadow-sm"
    >
      {/* 选中内容 */}
      <div className="bg-gray-50 rounded p-3 mb-3 max-h-24 overflow-auto">
        <Text className="text-xs text-gray-400 block mb-1">选中内容：</Text>
        <Text className="text-sm" code>{selectedText.slice(0, 300)}</Text>
      </div>

      {/* 解释 */}
      {loading ? (
        <div className="text-center py-6">
          <Spin tip="AI正在解读..." />
        </div>
      ) : explanation ? (
        <>
          <Tag color="green" className="mb-2">💡 通俗解读</Tag>
          <Paragraph className="text-sm leading-relaxed !mb-0">
            {explanation}
          </Paragraph>
        </>
      ) : (
        <Text type="secondary" className="text-sm">解释生成中，请稍候...</Text>
      )}
    </Card>
  );
}
