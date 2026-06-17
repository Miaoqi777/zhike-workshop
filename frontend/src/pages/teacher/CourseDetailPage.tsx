import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, Upload, Button, List, Tag, Typography, App, Space, Tabs, Empty, Spin, Tree,
} from 'antd';
import {
  UploadOutlined, InboxOutlined, FilePdfOutlined, FilePptOutlined,
  ThunderboltOutlined, ApartmentOutlined, QuestionCircleOutlined,
  DeleteOutlined, CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as documentService from '@/services/documentService';
import * as knowledgeService from '@/services/knowledgeService';
import * as quizService from '@/services/quizService';
import TeacherLayout from '@/components/Layout/TeacherLayout';
import type { KnowledgePoint } from '@/types/knowledge';

const { Title, Text } = Typography;
const { Dragger } = Upload;

export default function CourseDetailPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [generating, setGenerating] = useState(false);

  const { data: documents, isLoading: docsLoading } = useQuery({
    queryKey: ['documents', courseId],
    queryFn: () => documentService.listDocuments(courseId!),
    enabled: !!courseId,
  });

  const { data: knowledgeList } = useQuery({
    queryKey: ['knowledge', courseId],
    queryFn: () => knowledgeService.listKnowledgePoints(courseId!),
    enabled: !!courseId,
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) => documentService.deleteDocument(courseId!, docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', courseId] });
      message.success('文档已删除');
    },
  });

  const handleUpload = async (file: File) => {
    try {
      await documentService.uploadDocument(courseId!, file);
      queryClient.invalidateQueries({ queryKey: ['documents', courseId] });
      message.success(`${file.name} 上传成功，正在处理...`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail || '上传失败');
    }
    return false; // 阻止默认上传行为
  };

  const handleGenerateKnowledge = async () => {
    setGenerating(true);
    try {
      const result = await knowledgeService.generateKnowledge(courseId!);
      if (result.status === 'completed') {
        message.success(`知识图谱生成成功！共抽取 ${result.result?.knowledge_count || 0} 个知识点`);
        queryClient.invalidateQueries({ queryKey: ['knowledge', courseId] });
      } else {
        message.error(`生成失败: ${result.error}`);
      }
    } catch {
      message.error('生成失败，请检查文档是否上传完成');
    }
    setGenerating(false);
  };

  const handleGenerateQuizzes = async () => {
    try {
      const result = await quizService.generateQuizzes(courseId!, 10);
      if (result.status === 'completed') {
        message.success(`测验生成成功！共 ${result.result?.quiz_count || 0} 道题`);
        queryClient.invalidateQueries({ queryKey: ['quizzes', courseId] });
      }
    } catch {
      message.error('生成失败');
    }
  };

  const fileTypeIcon = (type: string) => {
    switch (type) {
      case 'pdf': return <FilePdfOutlined className="text-red-500 text-lg" />;
      case 'pptx': return <FilePptOutlined className="text-orange-500 text-lg" />;
      default: return <FilePdfOutlined className="text-gray-500 text-lg" />;
    }
  };

  const statusTag = (status: string) => {
    const map: Record<string, { color: string; icon: React.ReactNode; text: string }> = {
      uploaded: { color: 'default', icon: <InboxOutlined />, text: '已上传' },
      parsing: { color: 'processing', icon: <LoadingOutlined />, text: '解析中' },
      embedding: { color: 'processing', icon: <LoadingOutlined />, text: '向量化' },
      extracting: { color: 'processing', icon: <LoadingOutlined />, text: '抽取中' },
      completed: { color: 'success', icon: <CheckCircleOutlined />, text: '就绪' },
      failed: { color: 'error', icon: <CloseCircleOutlined />, text: '失败' },
    };
    const s = map[status] || map.uploaded;
    return <Tag color={s.color} icon={s.icon}>{s.text}</Tag>;
  };

  // 构建知识树
  const buildTree = (kps: KnowledgePoint[]): any[] => {
    return kps.map((kp) => ({
      title: (
        <span>
          {kp.name}
          <Tag className="ml-2" color={kp.difficulty > 3 ? 'red' : kp.difficulty > 2 ? 'orange' : 'blue'}>
            L{kp.difficulty}
          </Tag>
          {kp.category && <Tag>{kp.category}</Tag>}
        </span>
      ),
      key: kp.id,
      children: kp.children ? buildTree(kp.children) : [],
    }));
  };

  return (
    <TeacherLayout>
      <div className="flex items-center justify-between mb-6">
        <Title level={4} className="!mb-0">课程管理</Title>
        <Space>
          <Button
            icon={<ThunderboltOutlined />}
            onClick={handleGenerateKnowledge}
            loading={generating}
            disabled={!documents?.length}
          >
            生成知识图谱
          </Button>
          <Button
            icon={<QuestionCircleOutlined />}
            onClick={handleGenerateQuizzes}
            disabled={!knowledgeList?.length}
          >
            生成随堂测验
          </Button>
          <Button
            icon={<ApartmentOutlined />}
            onClick={() => navigate(`/teacher/courses/${courseId}/graph`)}
            disabled={!knowledgeList?.length}
          >
            打开图谱编辑器
          </Button>
        </Space>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 文档管理 */}
        <Card title="📄 教学文档" className="min-h-96">
          <Dragger
            accept=".pdf,.pptx,.srt,.vtt,.txt"
            showUploadList={false}
            beforeUpload={(file) => {
              handleUpload(file);
              return false;
            }}
            className="mb-4 upload-dragger"
          >
            <p className="text-2xl"><InboxOutlined /></p>
            <p className="text-gray-500">点击或拖拽上传 PDF / PPT / 字幕文件</p>
            <p className="text-gray-400 text-sm">支持 .pdf .pptx .srt .vtt .txt</p>
          </Dragger>

          <List
            loading={docsLoading}
            dataSource={documents || []}
            locale={{ emptyText: <Empty description="暂无文档" /> }}
            renderItem={(doc: any) => (
              <List.Item
                actions={[
                  statusTag(doc.status),
                  <Button
                    key="delete"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => deleteDocMutation.mutate(doc.id)}
                  />,
                ]}
              >
                <List.Item.Meta
                  avatar={fileTypeIcon(doc.file_type)}
                  title={doc.filename}
                  description={`${(doc.file_size / 1024).toFixed(1)} KB · ${doc.chunk_count || 0} 个文本块`}
                />
              </List.Item>
            )}
          />
        </Card>

        {/* 知识点管理 */}
        <Card title="🧩 知识点列表" className="min-h-96">
          {knowledgeList?.length ? (
            <Tree
              treeData={buildTree(knowledgeList)}
              defaultExpandAll
              className="bg-transparent"
            />
          ) : (
            <Empty description="暂无知识点，请先上传文档并点击「生成知识图谱」" />
          )}
        </Card>
      </div>
    </TeacherLayout>
  );
}
