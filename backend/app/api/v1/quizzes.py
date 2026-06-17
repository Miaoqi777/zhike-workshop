"""测验 API"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_teacher_user
from app.models.user import User
from app.models.quiz import Quiz, QuizAttempt
from app.schemas.quiz import QuizGenerateRequest, QuizSubmitRequest, QuizSubmitResponse, QuizUpdateRequest
from app.schemas.common import TaskStatusResponse
from app.services.quiz_generator import generate_quizzes

router = APIRouter()


@router.post("/{course_id}/quizzes/generate", response_model=TaskStatusResponse)
async def generate_quiz(
    course_id: UUID,
    request: QuizGenerateRequest = QuizGenerateRequest(),
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """AI生成随堂测验"""
    try:
        # 获取知识点
        from app.models.knowledge import KnowledgePoint

        if request.knowledge_point_ids:
            kp_ids = [UUID(k) for k in request.knowledge_point_ids]
            kp_query = select(KnowledgePoint).where(KnowledgePoint.id.in_(kp_ids))
        else:
            kp_query = select(KnowledgePoint).where(KnowledgePoint.course_id == course_id)

        kp_result = await db.execute(kp_query)
        kps = kp_result.scalars().all()

        if not kps:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="请先生成知识点")

        kp_data = [
            {"name": kp.name, "content": kp.content or kp.description or "", "difficulty": kp.difficulty}
            for kp in kps
        ]

        quizzes_data = await generate_quizzes(kp_data, count=request.count)

        # 保存测验
        saved_count = 0
        for q_data in quizzes_data:
            quiz = Quiz(
                course_id=course_id,
                knowledge_point_id=None,  # 可以后续关联
                question=q_data["question"],
                options=q_data["options"],
                correct_answer=q_data["correct_answer"],
                explanation=q_data.get("explanation"),
                difficulty=q_data.get("difficulty", 1),
                created_by="ai",
            )
            db.add(quiz)
            saved_count += 1

        await db.flush()

        return TaskStatusResponse(
            task_id="sync",
            status="completed",
            result={"quiz_count": saved_count},
        )
    except Exception as e:
        return TaskStatusResponse(task_id="sync", status="failed", error=str(e))


@router.get("/{course_id}/quizzes")
async def list_quizzes(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取测验列表（学生端不返回正确答案）"""
    result = await db.execute(
        select(Quiz).where(Quiz.course_id == course_id).order_by(Quiz.created_at.desc())
    )
    quizzes = result.scalars().all()

    is_teacher = current_user.role == "teacher"

    return [
        {
            "id": str(q.id),
            "course_id": str(q.course_id),
            "knowledge_point_id": str(q.knowledge_point_id) if q.knowledge_point_id else None,
            "question": q.question,
            "options": q.options,
            "correct_answer": q.correct_answer if is_teacher else None,
            "explanation": q.explanation,
            "difficulty": q.difficulty,
            "created_by": q.created_by,
            "created_at": q.created_at.isoformat(),
        }
        for q in quizzes
    ]


@router.put("/{course_id}/quizzes/{quiz_id}")
async def update_quiz(
    course_id: UUID,
    quiz_id: UUID,
    request: QuizUpdateRequest,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """编辑测验"""
    quiz = await db.get(Quiz, quiz_id)
    if not quiz or quiz.course_id != course_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="测验不存在")

    if request.question is not None:
        quiz.question = request.question
    if request.options is not None:
        quiz.options = request.options
    if request.correct_answer is not None:
        quiz.correct_answer = request.correct_answer
    if request.explanation is not None:
        quiz.explanation = request.explanation
    if request.difficulty is not None:
        quiz.difficulty = request.difficulty

    await db.flush()
    return {"message": "测验已更新"}


@router.post("/{course_id}/quizzes/{quiz_id}/submit")
async def submit_quiz(
    course_id: UUID,
    request: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """提交测验答案"""
    if current_user.role != "student":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="仅学生可提交测验")

    quiz_ids = [UUID(a["quiz_id"]) for a in request.answers]
    quizzes_result = await db.execute(select(Quiz).where(Quiz.id.in_(quiz_ids)))
    quizzes = {str(q.id): q for q in quizzes_result.scalars().all()}

    total = len(request.answers)
    correct = 0
    details = []

    for answer in request.answers:
        quiz = quizzes.get(answer["quiz_id"])
        selected = answer.get("selected_answer", "")
        is_correct = quiz and selected == quiz.correct_answer

        if is_correct:
            correct += 1

        details.append({
            "quiz_id": answer["quiz_id"],
            "selected": selected,
            "correct_answer": quiz.correct_answer if quiz else None,
            "is_correct": is_correct,
            "explanation": quiz.explanation if quiz else None,
        })

        # 记录作答
        if quiz:
            attempt = QuizAttempt(
                quiz_id=quiz.id,
                student_id=current_user.id,
                selected_answer=selected,
                is_correct=is_correct,
            )
            db.add(attempt)

    await db.flush()

    return QuizSubmitResponse(
        total=total,
        correct=correct,
        score=round(correct / total * 100, 1) if total > 0 else 0,
        details=details,
    )
