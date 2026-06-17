import { useState, useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Tabs, Card, Typography, App, Spin, Empty, Button, Drawer, Space } from 'antd';
import { ApartmentOutlined, MessageOutlined, BulbOutlined, CloseOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import * as knowledgeService from '@/services/knowledgeService';
import * as chatService from '@/services/chatService';
import GraphCanvas from '@/components/KnowledgeGraph/GraphCanvas';
import ChatWindow from '@/components/ChatBot/ChatWindow';
import ChatInput from '@/components/ChatBot/ChatInput';
import ExplanationPanel from '@/components/Sidebar/ExplanationPanel';
import StudentLayout from '@/components/Layout/StudentLayout';
import { useUIStore } from '@/store/uiStore';
import type { GraphNode } from '@/types/knowledge';
import type { ChatMessage } from '@/types/chat';

const { Title } = Typography;

export default function CourseLearnPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const { message } = App.useApp();
  const { explanationPanelOpen, closeExplanationPanel } = useUIStore();
  const [activeTab, setActiveTab] = useState('graph');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [explanation, setExplanation] = useState('');
  const [explainLoading, setExplainLoading] = useState(false);

  const { data: graphData, isLoading } = useQuery({
    queryKey: ['graph', courseId],
    queryFn: () => knowledgeService.getKnowledgeGraph(courseId!),
    enabled: !!courseId,
  });

  // 加载历史聊天记录
  useEffect(() => {
    if (courseId) {
      chatService.getChatHistory(courseId).then(setChatMessages).catch(() => {});
    }
  }, [courseId]);

  // 选文解释
  useEffect(() => {
    // 桌面端：监听鼠标选中文本
    let timer: ReturnType<typeof setTimeout>;
    const handleMouseUp = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const selection = window.getSelection()?.toString().trim();
        if (selection && selection.length >= 3 && selection.length <= 500) {
          setSelectedText(selection);
          setExplainLoading(true);
          chatService
            .explainText(courseId!, selection)
            .then((res) => {
              setExplanation(res.explanation);
              setExplainLoading(false);
            })
            .catch(() => setExplainLoading(false));
        }
      }, 800);
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      clearTimeout(timer);
    };
  }, [courseId]);

  const handleSendMessage = async (question: string) => {
    if (!courseId || !question.trim()) return;

    const userMsg: ChatMessage = { role: 'user', content: question };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatLoading(true);

    let aiContent = '';
    const aiMsg: ChatMessage = { role: 'assistant', content: '', sources: [] };
    setChatMessages((prev) => [...prev, aiMsg]);

    const controller = chatService.chatStream(
      courseId,
      question,
      chatMessages.map((m) => ({ role: m.role, content: m.content })),
      (token) => {
        aiContent += token;
        setChatMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { ...aiMsg, content: aiContent };
          return updated;
        });
      },
      (sources) => {
        setChatMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: aiContent,
            sources,
          };
          return updated;
        });
        setChatLoading(false);
      },
      (error) => {
        message.error('对话失败: ' + error.message);
        setChatLoading(false);
      }
    );

    setAbortController(controller);
  };

  const handleNodeClick = useCallback((node: GraphNode) => {
    setActiveTab('chat');
  }, []);

  const courseTitle = '课程学习';

  return (
    <StudentLayout>
      <Title level={4} className="mb-4">{courseTitle}</Title>

      <div className="flex gap-4 flex-col lg:flex-row">
        {/* 主内容区 */}
        <div className="flex-1">
          <Tabs activeKey={activeTab} onChange={setActiveTab}>
            <Tabs.TabPane tab={<span><ApartmentOutlined /> 知识图谱</span>} key="graph">
              <Card bodyStyle={{ padding: 0, height: 'calc(100vh - 300px)', minHeight: 500 }}>
                {isLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <Spin size="large" tip="加载知识图谱..." />
                  </div>
                ) : graphData?.nodes?.length ? (
                  <GraphCanvas
                    nodes={graphData.nodes}
                    links={graphData.links}
                    onNodeClick={handleNodeClick}
                  />
                ) : (
                  <Empty description="教师尚未生成知识图谱" className="mt-20" />
                )}
              </Card>
            </Tabs.TabPane>

            <Tabs.TabPane tab={<span><MessageOutlined /> AI问答</span>} key="chat">
              <Card bodyStyle={{ padding: 0, height: 'calc(100vh - 300px)', minHeight: 500 }}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 overflow-auto p-4">
                    <ChatWindow
                      messages={chatMessages}
                      loading={chatLoading}
                    />
                  </div>
                  <div className="border-t p-4">
                    <ChatInput
                      onSend={handleSendMessage}
                      disabled={chatLoading}
                      onStop={() => abortController?.abort()}
                    />
                  </div>
                </div>
              </Card>
            </Tabs.TabPane>
          </Tabs>
        </div>

        {/* 侧边栏（桌面端） */}
        <div className="hidden xl:block w-80 flex-shrink-0">
          {selectedText && (
            <ExplanationPanel
              selectedText={selectedText}
              explanation={explanation}
              loading={explainLoading}
            />
          )}
        </div>
      </div>

      {/* 移动端解释面板（Drawer） */}
      <Drawer
        title={<span><BulbOutlined /> 智能解释</span>}
        placement="bottom"
        open={explanationPanelOpen && !!selectedText}
        onClose={closeExplanationPanel}
        height={300}
        extra={<Button type="text" icon={<CloseOutlined />} onClick={closeExplanationPanel} />}
        className="show-on-mobile"
      >
        {selectedText && (
          <ExplanationPanel
            selectedText={selectedText}
            explanation={explanation}
            loading={explainLoading}
          />
        )}
      </Drawer>
    </StudentLayout>
  );
}
