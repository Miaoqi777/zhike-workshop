import { useState } from 'react';
import { Input, Button, Space } from 'antd';
import { SendOutlined, StopOutlined } from '@ant-design/icons';

const { TextArea } = Input;

interface Props {
  onSend: (question: string) => void;
  disabled: boolean;
  onStop?: () => void;
}

export default function ChatInput({ onSend, disabled, onStop }: Props) {
  const [value, setValue] = useState('');

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex gap-2 items-end">
      <TextArea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="请输入你的问题… (Enter 发送)"
        autoSize={{ minRows: 1, maxRows: 4 }}
        disabled={disabled}
        className="flex-1"
      />
      <Space>
        {disabled && onStop && (
          <Button icon={<StopOutlined />} onClick={onStop} danger>
            停止
          </Button>
        )}
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSend}
          disabled={disabled || !value.trim()}
        >
          发送
        </Button>
      </Space>
    </div>
  );
}
