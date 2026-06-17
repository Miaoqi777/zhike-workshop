import { Tag } from 'antd';
import {
  CheckCircleOutlined, CloseCircleOutlined,
  LoadingOutlined, ClockCircleOutlined, SyncOutlined,
} from '@ant-design/icons';

interface Props {
  status: string;
}

const config: Record<string, { color: string; icon: React.ReactNode; text: string }> = {
  uploaded: { color: 'default', icon: <ClockCircleOutlined />, text: '待处理' },
  parsing: { color: 'processing', icon: <SyncOutlined spin />, text: '解析中' },
  embedding: { color: 'processing', icon: <LoadingOutlined />, text: '向量化' },
  extracting: { color: 'processing', icon: <LoadingOutlined />, text: '抽取知识点' },
  completed: { color: 'success', icon: <CheckCircleOutlined />, text: '就绪' },
  failed: { color: 'error', icon: <CloseCircleOutlined />, text: '失败' },
};

export default function ProcessingStatus({ status }: Props) {
  const s = config[status] || config.uploaded;
  return <Tag color={s.color} icon={s.icon}>{s.text}</Tag>;
}
