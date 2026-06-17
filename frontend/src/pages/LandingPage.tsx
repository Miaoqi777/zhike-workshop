import { Button, Typography, Row, Col, Card } from 'antd';
import {
  ApartmentOutlined,
  RobotOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text, Paragraph } = Typography;

const features = [
  {
    icon: <FileTextOutlined className="text-3xl text-blue-500" />,
    title: '一键导入课件',
    desc: '支持PDF、PPT、字幕文件上传，AI自动解析文本内容',
  },
  {
    icon: <ApartmentOutlined className="text-3xl text-purple-500" />,
    title: '知识图谱生成',
    desc: '自动抽取知识点并构建网状图谱，学习路径一目了然',
  },
  {
    icon: <RobotOutlined className="text-3xl text-green-500" />,
    title: 'RAG智能问答',
    desc: '基于教材内容的精准回答，杜绝AI胡说八道',
  },
  {
    icon: <ThunderboltOutlined className="text-3xl text-orange-500" />,
    title: '实时选文解释',
    desc: '选中课本里的公式或代码，侧边栏立即弹出通俗解读',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <header className="bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24">
          <nav className="flex justify-between items-center mb-12">
            <Title level={3} className="!text-white !mb-0">🧠 智课工坊</Title>
            <div className="flex gap-3">
              <Button ghost onClick={() => navigate('/login')}>登录</Button>
              <Button type="primary" className="!bg-white !text-blue-600" onClick={() => navigate('/register')}>
                免费注册
              </Button>
            </div>
          </nav>

          <Row gutter={[40, 40]} align="middle">
            <Col xs={24} md={14}>
              <Title className="!text-white !text-4xl md:!text-5xl !mb-4">
                面向应用型课程的
                <br />
                <span className="text-yellow-300">知识图谱AI助教</span>
              </Title>
              <Paragraph className="!text-blue-100 !text-lg !mb-8">
                教师一键生成知识图谱，学生AI问答精准不胡说
                <br />
                以赛促教，让教学更智能
              </Paragraph>
              <div className="flex gap-4 flex-wrap">
                <Button
                  size="large"
                  type="primary"
                  className="!bg-white !text-blue-600 !px-8 !h-12 !text-lg"
                  onClick={() => navigate('/register')}
                >
                  免费试用 <ArrowRightOutlined />
                </Button>
                <Button
                  size="large"
                  ghost
                  className="!px-8 !h-12 !text-lg"
                  onClick={() => navigate('/login')}
                >
                  我有账号
                </Button>
              </div>
            </Col>
            <Col xs={24} md={10} className="text-center">
              <div className="text-8xl md:text-9xl">🧠</div>
              <div className="text-2xl mt-2 opacity-80">Knowledge Graph AI</div>
            </Col>
          </Row>
        </div>
      </header>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16 md:py-24">
        <Title level={2} className="text-center !mb-4">核心功能</Title>
        <Paragraph type="secondary" className="text-center !mb-12 !text-lg">
          从课件上传到知识图谱，从AI问答到随堂测验，覆盖教学全流程
        </Paragraph>

        <Row gutter={[24, 24]}>
          {features.map((f) => (
            <Col xs={24} sm={12} lg={6} key={f.title}>
              <Card hoverable className="text-center h-full" bordered={false}>
                <div className="mb-4">{f.icon}</div>
                <Title level={4}>{f.title}</Title>
                <Text type="secondary">{f.desc}</Text>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      {/* CTA */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <Title level={2} className="!mb-4">准备好开始了吗？</Title>
          <Paragraph type="secondary" className="!mb-8 !text-lg">
            无论您是教师还是学生，智课工坊都能帮您提升教学和学习效率
          </Paragraph>
          <Button
            size="large"
            type="primary"
            className="!px-12 !h-14 !text-lg !rounded-full"
            onClick={() => navigate('/register')}
          >
            立即注册，免费使用 <ArrowRightOutlined />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-8 text-gray-400 text-sm">
        智课工坊 © 2026 | 面向应用型课程的知识图谱AI助教 | 以赛促教
      </footer>
    </div>
  );
}
