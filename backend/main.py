"""智课工坊 —— FastAPI 入口"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1 import auth, courses, documents, knowledge, quizzes, chat, explanation


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期"""
    # 启动时：初始化 MinIO bucket
    from app.utils.file_storage import init_minio_bucket
    await init_minio_bucket()
    yield
    # 关闭时清理


app = FastAPI(
    title="智课工坊 API",
    description="面向应用型课程的知识图谱AI助教",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router, prefix="/api/v1/auth", tags=["认证"])
app.include_router(courses.router, prefix="/api/v1/courses", tags=["课程"])
app.include_router(documents.router, prefix="/api/v1/courses", tags=["文档"])
app.include_router(knowledge.router, prefix="/api/v1/courses", tags=["知识点"])
app.include_router(quizzes.router, prefix="/api/v1/courses", tags=["测验"])
app.include_router(chat.router, prefix="/api/v1/courses", tags=["问答"])
app.include_router(explanation.router, prefix="/api/v1/courses", tags=["解释"])


@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok", "service": "智课工坊"}
