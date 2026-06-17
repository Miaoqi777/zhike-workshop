import { Typography, Tag, Spin } from 'antd';
import { RobotOutlined, UserOutlined } from '@ant-design/icons';
import type { ChatMessage as ChatMessageType } from '@/types/chat';

const { Text, Paragraph } = Typography;

interface Props {
  message: ChatMessageType;
  loading?: boolean;
}

export default function ChatMessageBubble({ message, loading }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
          <RobotOutlined className="text-blue-500" />
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
          isUser ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-800'
        }`}
      >
        {loading && !message.content ? (
          <Spin size="small" />
        ) : (
          <>
            <Paragraph className="!mb-0 whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </Paragraph>
            {message.sources?.length ? (
              <div className="mt-2 pt-2 border-t border-gray-200">
                <Text type="secondary" className="text-xs">📚 引用来源：</Text>
                <div className="flex gap-1 flex-wrap mt-1">
                  {message.sources.map((src, i) => (
                    <Tag key={i} color="blue" className="text-xs m-0">{src.document}</Tag>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
          <UserOutlined className="text-white" />
        </div>
      )}
    </div>
  );
}
