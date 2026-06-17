import { List, Tag, Button, Typography, Popconfirm } from 'antd';
import {
  FilePdfOutlined, FilePptOutlined, FileTextOutlined,
  DeleteOutlined, CheckCircleOutlined, CloseCircleOutlined,
  LoadingOutlined, ClockCircleOutlined,
} from '@ant-design/icons';

const { Text } = Typography;

interface DocumentItem {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  status: string;
  error_message?: string;
  chunk_count?: number;
  created_at: string;
}

interface Props {
  documents: DocumentItem[];
  loading?: boolean;
  onDelete?: (id: string) => void;
}

const fileIcons: Record<string, React.ReactNode> = {
  pdf: <FilePdfOutlined className="text-red-500 text-lg" />,
  pptx: <FilePptOutlined className="text-orange-500 text-lg" />,
  srt: <FileTextOutlined className="text-purple-500 text-lg" />,
  vtt: <FileTextOutlined className="text-purple-500 text-lg" />,
  txt: <FileTextOutlined className="text-gray-500 text-lg" />,
};

const statusConfig: Record<string, { color: string; icon: React.ReactNode; text: string }> = {
  uploaded: { color: 'default', icon: <ClockCircleOutlined />, text: '待处理' },
  parsing: { color: 'processing', icon: <LoadingOutlined />, text: '解析中' },
  embedding: { color: 'processing', icon: <LoadingOutlined />, text: '向量化中' },
  extracting: { color: 'processing', icon: <LoadingOutlined />, text: '抽取中' },
  completed: { color: 'success', icon: <CheckCircleOutlined />, text: '完成' },
  failed: { color: 'error', icon: <CloseCircleOutlined />, text: '失败' },
};

export default function DocumentList({ documents, loading, onDelete }: Props) {
  return (
    <List
      loading={loading}
      dataSource={documents}
      locale={{ emptyText: '暂无文档' }}
      renderItem={(doc) => {
        const status = statusConfig[doc.status] || statusConfig.uploaded;
        return (
          <List.Item
            actions={[
              <Tag key="status" color={status.color} icon={status.icon}>{status.text}</Tag>,
              onDelete && (
                <Popconfirm
                  key="delete"
                  title="确认删除此文档？"
                  onConfirm={() => onDelete(doc.id)}
                >
                  <Button type="text" danger icon={<DeleteOutlined />} size="small" />
                </Popconfirm>
              ),
            ].filter(Boolean)}
          >
            <List.Item.Meta
              avatar={fileIcons[doc.file_type] || <FileTextOutlined />}
              title={
                <span>
                  {doc.filename}
                  {doc.error_message && (
                    <Text type="danger" className="ml-2 text-xs">{doc.error_message}</Text>
                  )}
                </span>
              }
              description={
                <span>
                  {(doc.file_size / 1024).toFixed(1)} KB
                  {doc.chunk_count ? ` · ${doc.chunk_count} 个文本块` : ''}
                </span>
              }
            />
          </List.Item>
        );
      }}
    />
  );
}
