import { Card, Tag, Descriptions, Typography, Rate } from 'antd';
import type { GraphNode } from '@/types/knowledge';

const { Text } = Typography;

const categoryLabels: Record<string, { label: string; color: string }> = {
  concept: { label: '概念', color: 'blue' },
  formula: { label: '公式', color: 'red' },
  code: { label: '代码', color: 'green' },
  case: { label: '案例', color: 'gold' },
  procedure: { label: '流程', color: 'purple' },
};

interface Props {
  node: GraphNode;
  onClose?: () => void;
}

export default function NodeDetailCard({ node, onClose }: Props) {
  return (
    <Card
      size="small"
      title={node.name}
      extra={onClose && <a onClick={onClose}>关闭</a>}
      className="shadow-md"
    >
      <div className="flex items-center gap-2 mb-3">
        <Tag color={categoryLabels[node.category]?.color}>
          {categoryLabels[node.category]?.label || node.category}
        </Tag>
        <Rate disabled value={node.difficulty} count={5} style={{ fontSize: 14 }} />
      </div>
      {node.description && (
        <Text type="secondary">{node.description}</Text>
      )}
    </Card>
  );
}
