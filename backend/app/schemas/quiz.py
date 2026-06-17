"""测验 Schema"""

from typing import List, Optional
from pydantic import BaseModel, Field


class QuizGenerateRequest(BaseModel):
    count: int = Field(default=10, ge=1, le=50)
    knowledge_point_ids: Optional[List[str]] = None  # 指定知识点范围


class QuizResponse(BaseModel):
    id: str
    course_id: str
    knowledge_point_id: Optional[str]
    question: str
    options: List[str]
    difficulty: int
    created_by: str
    created_at: str


class QuizSubmitRequest(BaseModel):
    answers: List[dict]  # [{"quiz_id": "...", "selected_answer": "A"}]


class QuizSubmitResponse(BaseModel):
    total: int
    correct: int
    score: float  # 百分比
    details: List[dict]  # [{quiz_id, selected, correct_answer, is_correct, explanation}]


class QuizUpdateRequest(BaseModel):
    question: Optional[str] = None
    options: Optional[List[str]] = None
    correct_answer: Optional[str] = Field(None, pattern="^[ABCD]$")
    explanation: Optional[str] = None
    difficulty: Optional[int] = Field(None, ge=1, le=5)
