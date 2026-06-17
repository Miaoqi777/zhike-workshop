import { useParams } from 'react-router-dom';
import { Card, Typography, Button, Space, App, Spin, Empty, Drawer, Descriptions, Tag } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import * as knowledgeService from '@/services/knowledgeService';
import GraphCanvas from '@/components/KnowledgeGraph/GraphCanvas';
import TeacherLayout from '@/components/Layout/TeacherLayout';
import type { GraphNode } from '@/types/knowledge';

const { Title } = Typography;

export default function GraphEditorPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: graphData, isLoading, refetch } = useQuery({
    queryKey: ['graph', courseId],
    queryFn: () => knowledgeService.getKnowledgeGraph(courseId!),
    enabled: !!courseId,
  });

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node);
    setDrawerOpen(true);
  }, []);

  const handleRefresh = () => {
    refetch();
    message.success('图谱已刷新');
  };

  const categoryLabels: Record<string, string> = {
    concept: '概念',
    formula: '公式',
    code: '代码',
    case: '案例',
    procedure: '流程',
  };

  return (
    <TeacherLayout>
      <div className="flex items-center justify-between mb-4">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/teacher/courses/${courseId}`)}>
            返回
          </Button>
          <Title level={4} className="!mb-0">知识图谱编辑器</Title>
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh}>刷新</Button>
        </Space>
      </div>

      <Card className="h-[calc(100vh-200px)]" bodyStyle={{ height: '100%', padding: 0 }}>
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Spin tip="加载知识图谱..." size="large" />
          </div>
        ) : graphData?.nodes?.length ? (
          <GraphCanvas
            nodes={graphData.nodes}
            links={graphData.links}
            onNodeClick={handleNodeClick}
            height="100%"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Empty description="暂无知识图谱数据，请先生成知识点" />
          </div>
        )}
      </Card>

      {/* 节点详情抽屉 */}
      <Drawer
        title="知识点详情"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={400}
      >
        {selectedNode && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="名称">
              <strong>{selectedNode.name}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="分类">
              <Tag color={selectedNode.itemStyle?.color}>
                {categoryLabels[selectedNode.category] || selectedNode.category}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="难度">
              {'⭐'.repeat(selectedNode.difficulty)}
            </Descriptions.Item>
            <Descriptions.Item label="描述">
              {selectedNode.description || '暂无描述'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </TeacherLayout>
  );
}
