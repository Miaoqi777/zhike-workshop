import { useRef, useEffect } from 'react';
import { Typography, Empty, Spin, Tag } from 'antd';
import { RobotOutlined, UserOutlined } from '@ant-design/icons';
import type { ChatMessage, ChatSource } from '@/types/chat';

const { Text, Paragraph } = Typography;

interface Props {
  messages: ChatMessage[];
  loading: boolean;
}

function SourceCitation({ sources }: { sources?: ChatSource[] }) {
  if (!sources?.length) return null;
  return (
    <div className="mt-2 pt-2 border-t border-gray-100">
      <Text type="secondary" className="text-xs">📚 引用来源：</Text>
      <div className="flex gap-1 flex-wrap mt-1">
        {sources.map((src, i) => (
          <Tag key={i} color="blue" className="text-xs m-0">
            {src.document}
          </Tag>
        ))}
      </div>
    </div>
  );
}

export default function ChatWindow({ messages, loading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!messages.length && !loading) {
    return (
      <Empty
        description="👋 你好！我是小智，基于老师上传的教材回答你的问题。选中文中的代码或公式，我还能帮你解释哦！"
        className="mt-16"
      />
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((msg, idx) => (
        <div
          key={idx}
          className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          {msg.role === 'assistant' && (
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <RobotOutlined className="text-blue-500" />
            </div>
          )}

          <div
            className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
              msg.role === 'user'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {msg.role === 'assistant' && !msg.content && loading ? (
              <Spin size="small" /> // Updated from "正在思考..."
            ) : (
              <>
                <Paragraph className="!mb-0 whitespace-pre-wrap text-sm leading-relaxed">
                  {msg.content}
                  {msg.role === 'assistant' && loading && idx === messages.length - 1 && (
                    <span className="typing-cursor" />
                  )}
                </Paragraph>
                <SourceCitation sources={msg.sources} />
              </>
            )}
          </div>

          {msg.role === 'user' && (
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
              <UserOutlined className="text-white" />
            </div>
          )}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
