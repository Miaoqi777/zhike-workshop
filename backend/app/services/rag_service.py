"""RAG检索增强生成服务"""

from typing import List, AsyncIterator

from sqlalchemy import text

from app.core.database import async_session_factory
from app.services.llm_client import llm_client
from app.services.embedding_service import embed_single

RAG_SYSTEM_PROMPT = """你是一个课程AI助教，名叫"小智"。你必须**只基于**以下教材内容回答问题。

## 严格规则
1. 只能使用下面【教材内容】中的信息作答
2. 如果教材内容不足以回答问题，直接说"根据当前教材内容，我无法回答这个问题。建议您换个问法或等待老师补充更多教学资料。"
3. 禁止使用你自己的知识或训练数据中的信息
4. 回答后必须标注引用的教材片段，格式：[来源: 文档名]
5. 回答语言：中文，语气亲切友好
6. 回答尽量简洁，控制在300字以内

## 教材内容
{context}"""


async def retrieve_relevant_chunks(
    course_id: str,
    question: str,
    top_k: int = 5,
) -> List[dict]:
    """混合检索：向量相似度 + 关键词"""
    # 1. 问题向量化
    question_embedding = await embed_single(question)

    # 2. 向量检索
    async with async_session_factory() as session:
        # pgvector 余弦相似度查询
        vector_query = text("""
            SELECT dc.id, dc.content, dc.metadata, d.filename,
                   1 - (dc.embedding <=> :embedding) AS similarity
            FROM document_chunks dc
            JOIN documents d ON dc.document_id = d.id
            WHERE dc.course_id = :course_id
            ORDER BY dc.embedding <=> :embedding
            LIMIT :limit
        """)
        result = await session.execute(
            vector_query,
            {
                "embedding": question_embedding,
                "course_id": course_id,
                "limit": top_k,
            },
        )
        vector_results = result.fetchall()

    # 3. 组装结果
    chunks = []
    for row in vector_results:
        chunks.append({
            "id": str(row[0]),
            "content": row[1],
            "metadata": row[2] or {},
            "document": row[3] or "未知文档",
            "similarity": float(row[4]) if row[4] else 0,
        })

    # 4. 过滤低相关性（相似度 < 0.3）
    chunks = [c for c in chunks if c["similarity"] >= 0.3]

    # 关键词匹配补充（简单BM25-like搜索）
    keywords = question.split()
    if keywords and len(chunks) < top_k:
        async with async_session_factory() as session:
            # 用 PostgreSQL tsvector 做关键词搜索
            keyword_conditions = " OR ".join(
                [f"dc.content ILIKE '%{kw}%'" for kw in keywords if len(kw) >= 2]
            )
            if keyword_conditions:
                keyword_query = text(f"""
                    SELECT dc.id, dc.content, dc.metadata, d.filename, 0.2 AS similarity
                    FROM document_chunks dc
                    JOIN documents d ON dc.document_id = d.id
                    WHERE dc.course_id = :course_id AND ({keyword_conditions})
                    LIMIT :limit
                """)
                result = await session.execute(
                    keyword_query,
                    {"course_id": course_id, "limit": top_k},
                )
                for row in result.fetchall():
                    chunk = {
                        "id": str(row[0]),
                        "content": row[1],
                        "metadata": row[2] or {},
                        "document": row[3] or "未知文档",
                        "similarity": float(row[4]) if row[4] else 0.2,
                    }
                    # 避免重复
                    if not any(c["id"] == chunk["id"] for c in chunks):
                        chunks.append(chunk)

    # 按相似度排序
    chunks.sort(key=lambda x: x["similarity"], reverse=True)
    return chunks[:top_k]


def _format_context(chunks: List[dict]) -> str:
    """格式化检索到的教材内容"""
    parts = []
    for i, chunk in enumerate(chunks, 1):
        parts.append(
            f"[片段{i}] 来自《{chunk['document']}》\n{chunk['content']}"
        )
    return "\n\n---\n\n".join(parts)


async def answer_question(
    course_id: str,
    question: str,
    history: List[dict] = None,
) -> dict:
    """RAG问答（非流式）"""
    # 检索
    chunks = await retrieve_relevant_chunks(course_id, question)

    if not chunks:
        return {
            "answer": "抱歉，教材中没有找到与您问题相关的内容。请尝试换个问法或等待老师补充更多教学资料。",
            "sources": [],
        }

    # 组装上下文
    context = _format_context(chunks)

    # 构建消息
    messages = [
        {"role": "system", "content": RAG_SYSTEM_PROMPT.format(context=context)},
    ]

    # 添加历史对话
    if history:
        for msg in history[-6:]:  # 最近3轮
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})

    messages.append({"role": "user", "content": question})

    # LLM生成回答
    answer = await llm_client.chat(messages, temperature=0.3, max_tokens=1024)

    return {
        "answer": answer,
        "sources": [
            {"chunk_id": c["id"], "document": c["document"], "content": c["content"][:200]}
            for c in chunks
        ],
    }


async def stream_answer(
    course_id: str,
    question: str,
    history: List[dict] = None,
) -> AsyncIterator[dict]:
    """RAG问答（流式）"""
    # 检索
    chunks = await retrieve_relevant_chunks(course_id, question)

    if not chunks:
        yield {"token": "抱歉，教材中没有找到与您问题相关的内容。请尝试换个问法。", "done": False}
        yield {"done": True, "sources": []}
        return

    # 组装上下文
    context = _format_context(chunks)

    # 构建消息
    messages = [
        {"role": "system", "content": RAG_SYSTEM_PROMPT.format(context=context)},
    ]
    if history:
        for msg in history[-6:]:
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})
    messages.append({"role": "user", "content": question})

    # 流式生成
    async for token in llm_client.chat_stream(messages, temperature=0.3, max_tokens=1024):
        yield {"token": token, "done": False}

    yield {
        "done": True,
        "sources": [
            {"chunk_id": c["id"], "document": c["document"], "content": c["content"][:200]}
            for c in chunks
        ],
    }
