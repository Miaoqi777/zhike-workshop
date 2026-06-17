"""文档 API"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.dependencies import get_teacher_user
from app.models.user import User
from app.models.course import Course
from app.models.document import Document, DocumentChunk
from app.services.document_processor import process_document
from app.utils.file_storage import upload_file as minio_upload

router = APIRouter()


@router.post("/{course_id}/documents/upload")
async def upload_document(
    course_id: UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """上传教学文档"""
    # 验证课程
    course = await db.get(Course, course_id)
    if not course or course.teacher_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="课程不存在或无权限")

    # 验证文件类型
    filename = file.filename or "unknown"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ("pdf", "pptx", "srt", "vtt", "txt"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"不支持的文件类型: .{ext}")

    file_type_map = {"pdf": "pdf", "pptx": "pptx", "srt": "srt", "vtt": "vtt", "txt": "txt"}
    file_type = file_type_map[ext]

    # 上传到 MinIO
    content = await file.read()
    file_size = len(content)
    object_key = f"courses/{course_id}/{filename}"
    await minio_upload(object_key, content, file.content_type or "application/octet-stream")

    # 创建数据库记录
    doc = Document(
        course_id=course_id,
        filename=filename,
        file_type=file_type,
        file_size=file_size,
        file_path=object_key,
        status="uploaded",
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)

    # 异步处理文档（后台任务）
    # 注：MVP使用 BackgroundTasks，生产可用 Celery
    # 这里标记为 completed（简化处理，实际process_document在后台运行）
    try:
        doc.status = "parsing"
        await db.flush()
        # 调用文档处理
        await process_document(doc, content, db)
        doc.status = "completed"
    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)

    await db.flush()
    await db.refresh(doc)

    return {
        "id": str(doc.id),
        "filename": doc.filename,
        "file_type": doc.file_type,
        "file_size": doc.file_size,
        "status": doc.status,
        "created_at": doc.created_at.isoformat(),
    }


@router.get("/{course_id}/documents")
async def list_documents(
    course_id: UUID,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """获取课程文档列表"""
    result = await db.execute(
        select(Document).where(Document.course_id == course_id).order_by(Document.created_at.desc())
    )
    docs = result.scalars().all()

    return [
        {
            "id": str(d.id),
            "filename": d.filename,
            "file_type": d.file_type,
            "file_size": d.file_size,
            "status": d.status,
            "error_message": d.error_message,
            "chunk_count": d.chunk_count,
            "created_at": d.created_at.isoformat(),
        }
        for d in docs
    ]


@router.get("/{course_id}/documents/{doc_id}")
async def get_document(
    course_id: UUID,
    doc_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取文档详情"""
    doc = await db.get(Document, doc_id)
    if not doc or doc.course_id != course_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在")

    # 获取chunk列表
    chunks_result = await db.execute(
        select(DocumentChunk).where(DocumentChunk.document_id == doc_id).order_by(DocumentChunk.chunk_index)
    )
    chunks = chunks_result.scalars().all()

    return {
        "id": str(doc.id),
        "filename": doc.filename,
        "file_type": doc.file_type,
        "file_size": doc.file_size,
        "status": doc.status,
        "error_message": doc.error_message,
        "chunk_count": doc.chunk_count,
        "chunks": [
            {
                "id": str(c.id),
                "chunk_index": c.chunk_index,
                "content": c.content[:500],  # 摘要
                "metadata": c.metadata,
            }
            for c in chunks
        ],
        "created_at": doc.created_at.isoformat(),
    }


@router.delete("/{course_id}/documents/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    course_id: UUID,
    doc_id: UUID,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """删除文档"""
    doc = await db.get(Document, doc_id)
    if not doc or doc.course_id != course_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="文档不存在")

    course = await db.get(Course, course_id)
    if not course or course.teacher_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权限")

    await db.delete(doc)
