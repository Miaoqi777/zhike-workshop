"""知识点 Schema"""

from typing import List, Optional
from pydantic import BaseModel, Field


class KnowledgePointCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = None
    content: Optional[str] = None
    difficulty: int = Field(default=1, ge=1, le=5)
    category: Optional[str] = Field(None, pattern="^(concept|formula|code|case|procedure)$")
    parent_id: Optional[str] = None
    source_doc_id: Optional[str] = None
    order_index: int = 0


class KnowledgePointUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=300)
    description: Optional[str] = None
    content: Optional[str] = None
    difficulty: Optional[int] = Field(None, ge=1, le=5)
    category: Optional[str] = Field(None, pattern="^(concept|formula|code|case|procedure)$")
    parent_id: Optional[str] = None
    order_index: Optional[int] = None


class KnowledgePointResponse(BaseModel):
    id: str
    course_id: str
    name: str
    description: Optional[str]
    content: Optional[str]
    difficulty: int
    category: Optional[str]
    parent_id: Optional[str]
    source_doc_id: Optional[str]
    order_index: int
    children: List["KnowledgePointResponse"] = []
    created_at: str


class KnowledgeRelationResponse(BaseModel):
    id: str
    source_kp_id: str
    target_kp_id: str
    relation_type: str
    weight: float
    description: Optional[str]


class GraphResponse(BaseModel):
    """知识图谱完整数据"""
    nodes: List[dict]  # [{id, name, category, difficulty, description, ...}]
    links: List[dict]  # [{source, target, relation_type, weight, ...}]


class RelationUpdate(BaseModel):
    source_kp_id: str
    target_kp_id: str
    relation_type: str = Field(..., pattern="^(prerequisite|related|contains|extends|applies)$")
    weight: float = 1.0
    description: Optional[str] = None


class GenerateKnowledgeRequest(BaseModel):
    """AI生成知识点请求"""
    document_ids: Optional[List[str]] = None  # 指定文档，不指定则处理课程下所有文档
