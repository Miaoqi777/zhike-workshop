"""课程 API"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_teacher_user
from app.models.user import User
from app.models.course import Course, CourseEnrollment
from app.schemas.course import CourseCreate, CourseUpdate, CourseResponse
from app.schemas.common import PaginatedResponse

router = APIRouter()


async def _build_course_response(course: Course, db: AsyncSession) -> CourseResponse:
    """构建课程响应"""
    # 统计学生数
    count_result = await db.execute(
        select(func.count(CourseEnrollment.id)).where(CourseEnrollment.course_id == course.id)
    )
    student_count = count_result.scalar() or 0

    # 统计知识点数
    from app.models.knowledge import KnowledgePoint
    kp_result = await db.execute(
        select(func.count(KnowledgePoint.id)).where(KnowledgePoint.course_id == course.id)
    )
    knowledge_count = kp_result.scalar() or 0

    # 获取教师名
    teacher_result = await db.execute(select(User.username).where(User.id == course.teacher_id))
    teacher_name = teacher_result.scalar_one_or_none()

    return CourseResponse(
        id=str(course.id),
        name=course.name,
        description=course.description,
        cover_image=course.cover_image,
        teacher_id=str(course.teacher_id),
        teacher_name=teacher_name,
        status=course.status,
        student_count=student_count,
        knowledge_count=knowledge_count,
        created_at=course.created_at.isoformat(),
        updated_at=course.updated_at.isoformat(),
    )


@router.get("", response_model=PaginatedResponse[CourseResponse])
async def list_courses(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取课程列表"""
    if current_user.role == "teacher":
        stmt = select(Course).where(Course.teacher_id == current_user.id)
    else:
        stmt = (
            select(Course)
            .join(CourseEnrollment, CourseEnrollment.course_id == Course.id)
            .where(CourseEnrollment.student_id == current_user.id, Course.status == "published")
        )

    # 计数
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    # 分页
    stmt = stmt.order_by(Course.updated_at.desc()).offset((page - 1) * page_size).limit(page_size)
    courses = (await db.execute(stmt)).scalars().all()

    items = [await _build_course_response(c, db) for c in courses]

    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
async def create_course(
    request: CourseCreate,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """创建课程（仅教师）"""
    course = Course(
        name=request.name,
        description=request.description,
        cover_image=request.cover_image,
        teacher_id=current_user.id,
    )
    db.add(course)
    await db.flush()
    await db.refresh(course)

    return await _build_course_response(course, db)


@router.get("/{course_id}", response_model=CourseResponse)
async def get_course(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取课程详情"""
    course = await db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="课程不存在")

    return await _build_course_response(course, db)


@router.put("/{course_id}", response_model=CourseResponse)
async def update_course(
    course_id: UUID,
    request: CourseUpdate,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """更新课程（仅教师）"""
    course = await db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="课程不存在")
    if course.teacher_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权限修改此课程")

    if request.name is not None:
        course.name = request.name
    if request.description is not None:
        course.description = request.description
    if request.cover_image is not None:
        course.cover_image = request.cover_image
    if request.status is not None:
        course.status = request.status

    await db.flush()
    await db.refresh(course)

    return await _build_course_response(course, db)


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: UUID,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """删除课程（仅教师）"""
    course = await db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="课程不存在")
    if course.teacher_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权限删除此课程")

    await db.delete(course)


@router.post("/{course_id}/enroll", status_code=status.HTTP_200_OK)
async def enroll_course(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """学生加入课程"""
    if current_user.role != "student":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="仅学生可加入课程")

    course = await db.get(Course, course_id)
    if not course or course.status != "published":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="课程不存在或未发布")

    # 检查是否已加入
    result = await db.execute(
        select(CourseEnrollment).where(
            CourseEnrollment.course_id == course_id,
            CourseEnrollment.student_id == current_user.id,
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="已加入此课程")

    enrollment = CourseEnrollment(course_id=course_id, student_id=current_user.id)
    db.add(enrollment)

    return {"message": "加入成功"}
