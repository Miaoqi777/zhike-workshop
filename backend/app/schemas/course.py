"""课程 Schema"""

from typing import Optional
from pydantic import BaseModel, Field


class CourseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    cover_image: Optional[str] = None


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    cover_image: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(draft|published|archived)$")


class CourseResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    cover_image: Optional[str]
    teacher_id: str
    teacher_name: Optional[str] = None
    status: str
    student_count: int = 0
    knowledge_count: int = 0
    created_at: str
    updated_at: str


class EnrollRequest(BaseModel):
    course_id: str
