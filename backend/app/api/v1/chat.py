"""AI问答 + 选文解释 API"""

import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.chat import ChatMessage
from app.schemas.chat import ChatRequest, ExplanationRequest, ExplanationResponse
from app.services.rag_service import answer_question, stream_answer
from app.services.explanation_service import explain_text

router = APIRouter()


@router.post("/{course_id}/chat")
async def chat(
    course_id: UUID,
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """AI问答（SSE流式返回）"""
    # 保存用户消息
    user_msg = ChatMessage(
        user_id=current_user.id,
        course_id=course_id,
        role="user",
        content=request.question,
    )
    db.add(user_msg)
    await db.flush()

    # 流式返回
    async def generate():
        full_answer = ""
        sources = []

        async for token_data in stream_answer(
            course_id=str(course_id),
            question=request.question,
            history=request.history,
        ):
            if token_data.get("done"):
                sources = token_data.get("sources", [])
            else:
                token = token_data.get("token", "")
                full_answer += token
                yield f"data: {json.dumps({'token': token})}\n\n"

        # 保存AI回复
        ai_msg = ChatMessage(
            user_id=current_user.id,
            course_id=course_id,
            role="assistant",
            content=full_answer,
            sources=sources,
        )
        db.add(ai_msg)
        await db.flush()

        yield f"data: {json.dumps({'done': True, 'sources': sources})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.get("/{course_id}/chat/history")
async def get_chat_history(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 50,
):
    """获取聊天历史"""
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.user_id == current_user.id, ChatMessage.course_id == course_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit * 2)  # user+assistant pairs
    )
    messages = result.scalars().all()

    return [
        {
            "id": str(m.id),
            "role": m.role,
            "content": m.content,
            "sources": m.sources or [],
            "created_at": m.created_at.isoformat(),
        }
        for m in reversed(messages)
    ]


@router.delete("/{course_id}/chat/history")
async def clear_chat_history(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """清空聊天历史"""
    from sqlalchemy import delete as sql_delete
    await db.execute(
        sql_delete(ChatMessage).where(
            ChatMessage.user_id == current_user.id,
            ChatMessage.course_id == course_id,
        )
    )
    await db.flush()
    return {"message": "聊天历史已清空"}


@router.post("/{course_id}/explain", response_model=ExplanationResponse)
async def explain_selected_text(
    course_id: UUID,
    request: ExplanationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """解释选中的文本/代码/公式"""
    try:
        result = await explain_text(
            course_id=str(course_id),
            selected_text=request.selected_text,
            db=db,
        )
        return ExplanationResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"解释失败: {str(e)}")
