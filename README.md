# 🧠 智课工坊 — 知识图谱AI助教

面向应用型课程的知识图谱AI助教Web端，契合"以赛促教"理念。

## ✨ 核心功能

### 📚 教师端
- **一键导入课件**：支持上传PDF、PPT、视频字幕文件，AI自动解析
- **知识图谱生成**：LLM自动抽取知识点，构建网状可视化知识图谱
- **随堂测验生成**：AI根据知识点自动生成选择题，一键发布

### 🎓 学生端
- **RAG智能问答**：基于教材内容的精准回答，杜绝AI胡说八道
- **选文实时解释**：选中代码/公式/文本，侧边栏立即弹出通俗解读
- **知识图谱学习**：可视化浏览课程知识结构，按图索骥

## 🏗️ 技术架构

```
React + Vite + TypeScript  →  FastAPI + PostgreSQL(pgvector) + Redis
        前端 SPA                    后端 API (RESTful)
```

- 前端：React 18 + Ant Design 5 + Tailwind CSS 3 + ECharts 5 + Zustand
- 后端：Python FastAPI + SQLAlchemy + pgvector + LangChain + JWT
- AI：DeepSeek API + bge-large-zh-v1.5嵌入模型 + RAG混合检索
- 存储：PostgreSQL 16 + pgvector + MinIO + Redis
- 部署：Docker Compose 一键启动（6个服务）

## 🚀 快速启动

### 1. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env`，填入你的 API Key：

```env
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxx
LLM_PROVIDER=deepseek
```

### 2. Docker Compose 启动

```bash
docker-compose up -d
```

### 3. 访问

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost:5173 |
| 后端API文档 | http://localhost:8000/docs |
| MinIO控制台 | http://localhost:9001 |

## 📖 使用流程

### 教师
1. 注册教师账号 → 创建课程
2. 上传教学文档（PDF/PPT/字幕）
3. 点击「生成知识图谱」→ AI自动抽取知识点
4. 点击「生成随堂测验」→ 发布测验
5. 打开图谱编辑器查看和调整知识图谱

### 学生
1. 注册学生账号 → 浏览课程广场 → 加入课程
2. 查看知识图谱了解课程结构
3. 使用AI问答（基于教材内容）
4. 选中课本里的代码/公式，查看实时解释
5. 完成随堂测验

## 📁 项目结构

```
智科工坊/
├── docker-compose.yml          # Docker 服务编排
├── nginx/                      # Nginx 反向代理配置
├── backend/                    # Python FastAPI 后端
│   ├── app/
│   │   ├── api/v1/             # RESTful API 路由
│   │   ├── core/               # 核心配置
│   │   ├── models/             # SQLAlchemy ORM 模型
│   │   ├── schemas/            # Pydantic 数据校验
│   │   ├── services/           # 业务逻辑 + AI 服务
│   │   └── utils/              # 工具函数
│   └── requirements.txt
└── frontend/                   # React + Vite 前端
    ├── src/
    │   ├── pages/              # 页面组件
    │   ├── components/         # 通用组件
    │   ├── services/           # API 调用层
    │   ├── store/              # 状态管理
    │   └── types/              # TypeScript 类型
    └── package.json
```

## 🛠️ 技术选型

| 层次 | 技术 | 理由 |
|------|------|------|
| 前端框架 | React 18 + Vite | 快速HMR，适合比赛开发 |
| UI库 | Ant Design 5 + Tailwind | 中文支持好，响应式成熟 |
| 知识图谱 | ECharts 5 | 力导向图，中文文档完善 |
| 后端框架 | FastAPI | 异步支持，自动API文档 |
| 数据库 | PostgreSQL + pgvector | 关系+向量一体化 |
| LLM | DeepSeek API | 中文能力强，成本低 |
| 嵌入模型 | bge-large-zh-v1.5 | 中文语义检索SOTA |

## 🔑 环境变量说明

| 变量 | 说明 | 默认值 |
|------|------|--------|
| DEEPSEEK_API_KEY | DeepSeek API密钥 | - |
| LLM_PROVIDER | LLM提供商 | deepseek |
| POSTGRES_USER/PASSWORD/DB | 数据库配置 | zhike/zhike123/zhike_workshop |
| SECRET_KEY | JWT签名密钥 | 请修改为随机字符串 |
| MINIO_ROOT_USER/PASSWORD | MinIO管理员 | minioadmin/minioadmin |

## 📝 License

MIT
