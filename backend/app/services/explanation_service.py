"""选文解释服务"""

import hashlib
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.chat import ExplanationCache
from app.services.llm_client import llm_client
from app.services.rag_service import retrieve_relevant_chunks
from app.utils.text_utils import detect_text_type

CODE_EXPLAIN_PROMPT = """你是一个编程启蒙老师，负责向初学者解释代码。

## 要求
1. 用通俗易懂的语言解释这段代码的作用
2. 逐行解释关键语句（如果代码较短）
3. 给出一个简单的生活类比帮助理解
4. 指出这是哪个知识点相关的代码
5. 限制在200字以内
6. 回答语言：中文

## 要解释的代码
{text}

## 教材相关内容（供参考）
{context}"""

FORMULA_EXPLAIN_PROMPT = """你是一个数学/公式解释专家，负责向学生解释公式的含义。

## 要求
1. 用通俗的语言解释这个公式是什么
2. 解释公式中每个符号的含义
3. 给出一个公式应用的简单实例
4. 限制在200字以内
5. 回答语言：中文

## 要解释的公式
{text}

## 教材相关内容（供参考）
{context}"""

GENERAL_EXPLAIN_PROMPT = """你是一个学习助教，负责用通俗的语言解释教材中的内容。

## 要求
1. 用简单易懂的语言解释选中的内容
2. 如果涉及专业术语，给出解释
3. 结合上下文帮助理解
4. 限制在200字以内
5. 回答语言：中文

## 要解释的内容
{text}

## 教材相关内容（供参考）
{context}"""


async def explain_text(
    course_id: str,
    selected_text: str,
    db: AsyncSession,
) -> dict:
    """解释选中的文本/代码/公式"""
    # 1. 计算哈希，检查缓存
    content_hash = hashlib.sha256(selected_text.encode()).hexdigest()
    result = await db.execute(
        select(ExplanationCache).where(
            ExplanationCache.course_id == UUID(course_id),
            ExplanationCache.content_hash == content_hash,
        )
    )
    cached = result.scalar_one_or_none()

    if cached:
        cached.hit_count += 1
        await db.flush()
        return {
            "explanation": cached.explanation,
            "cached": True,
        }

    # 2. 检测文本类型
    text_type = detect_text_type(selected_text)

    # 3. 检索上下文
    chunks = await retrieve_relevant_chunks(course_id, selected_text, top_k=2)
    context = "\n\n".join([c["content"] for c in chunks]) if chunks else "（暂无教材上下文）"

    # 4. 选择Prompt并生成解释
    if text_type == "code":
        prompt = CODE_EXPLAIN_PROMPT.format(text=selected_text, context=context)
    elif text_type == "formula":
        prompt = FORMULA_EXPLAIN_PROMPT.format(text=selected_text, context=context)
    else:
        prompt = GENERAL_EXPLAIN_PROMPT.format(text=selected_text, context=context)

    messages = [
        {"role": "system", "content": "你是一个专业的教学助手。请按照要求解释用户选中的内容。"},
        {"role": "user", "content": prompt},
    ]

    explanation = await llm_client.chat(messages, temperature=0.5, max_tokens=512)

    # 5. 写入缓存
    cache_entry = ExplanationCache(
        course_id=UUID(course_id),
        content_hash=content_hash,
        original_text=selected_text[:500],
        explanation=explanation,
    )
    db.add(cache_entry)
    await db.flush()

    return {
        "explanation": explanation,
        "cached": False,
    }
