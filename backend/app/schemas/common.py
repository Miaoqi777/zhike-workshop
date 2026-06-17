"""通用 Schema"""

from typing import Generic, List, Optional, TypeVar
from uuid import UUID

from pydantic import BaseModel, Field

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """分页响应"""
    items: List[T]
    total: int
    page: int
    page_size: int


class TaskStatusResponse(BaseModel):
    """异步任务状态"""
    task_id: str
    status: str = Field(..., description="pending | processing | completed | failed")
    progress: Optional[int] = Field(None, description="进度百分比 0-100")
    result: Optional[dict] = None
    error: Optional[str] = None


class MessageResponse(BaseModel):
    """消息响应"""
    message: str
