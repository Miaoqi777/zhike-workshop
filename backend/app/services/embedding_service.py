"""文本向量嵌入服务"""

from typing import List
from sentence_transformers import SentenceTransformer

from app.core.config import settings

# 全局嵌入模型（懒加载）
_embedding_model: SentenceTransformer | None = None


def get_embedding_model() -> SentenceTransformer:
    """获取嵌入模型（单例）"""
    global _embedding_model
    if _embedding_model is None:
        _embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
    return _embedding_model


async def embed_texts(texts: List[str]) -> List[List[float]]:
    """批量文本向量化（同步调用在线程池中执行）"""
    import asyncio
    model = get_embedding_model()
    # sentence-transformers 是同步的，在线程中运行
    embeddings = await asyncio.to_thread(
        model.encode,
        texts,
        normalize_embeddings=True,
        show_progress_bar=False,
    )
    return embeddings.tolist()


async def embed_single(text: str) -> List[float]:
    """单文本向量化"""
    results = await embed_texts([text])
    return results[0]
