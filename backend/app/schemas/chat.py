"""对话 Schema"""

from typing import List, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    history: Optional[List[dict]] = None  # [{role, content}] 最近N轮对话


class ChatResponse(BaseModel):
    answer: str
    sources: List[dict] = []  # [{chunk_id, document, content}]


class ChatHistoryResponse(BaseModel):
    messages: List[dict]  # [{role, content, sources, created_at}]


class ExplanationRequest(BaseModel):
    selected_text: str = Field(..., min_length=1, max_length=2000)


class ExplanationResponse(BaseModel):
    explanation: str
    cached: bool = False
    related_knowledge: Optional[str] = None  # 关联知识点名称
