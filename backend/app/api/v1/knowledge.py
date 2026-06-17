"""知识点 + 知识图谱 API"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_teacher_user
from app.models.user import User
from app.models.course import Course
from app.models.knowledge import KnowledgePoint, KnowledgeRelation
from app.schemas.knowledge import (
    KnowledgePointUpdate, KnowledgePointResponse,
    GraphResponse, RelationUpdate, GenerateKnowledgeRequest,
)
from app.schemas.common import TaskStatusResponse
from app.services.knowledge_extractor import extract_knowledge_points

router = APIRouter()


@router.post("/{course_id}/knowledge/generate", response_model=TaskStatusResponse)
async def generate_knowledge(
    course_id: UUID,
    request: GenerateKnowledgeRequest = GenerateKnowledgeRequest(),
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """AI生成知识点（异步任务）"""
    course = await db.get(Course, course_id)
    if not course or course.teacher_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="课程不存在或无权限")

    # 获取文档chunks
    from app.models.document import Document, DocumentChunk

    if request.document_ids:
        doc_ids = [UUID(d) for d in request.document_ids]
        chunk_query = select(DocumentChunk).where(DocumentChunk.document_id.in_(doc_ids))
    else:
        doc_query = select(Document.id).where(Document.course_id == course_id)
        doc_ids = [r[0] for r in (await db.execute(doc_query)).all()]
        chunk_query = select(DocumentChunk).where(DocumentChunk.document_id.in_(doc_ids))

    chunks_result = await db.execute(chunk_query.order_by(DocumentChunk.chunk_index))
    chunks = chunks_result.scalars().all()

    if not chunks:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="请先上传文档")

    chunk_texts = [c.content for c in chunks]

    # 执行知识点抽取（简化：同步处理，生产环境改用Celery）
    try:
        knowledge_data = await extract_knowledge_points(chunk_texts, str(course_id))

        # 保存知识点
        saved_kps = {}
        for kp_data in knowledge_data.get("knowledge_points", []):
            kp = KnowledgePoint(
                course_id=course_id,
                name=kp_data["name"],
                description=kp_data.get("description"),
                content=kp_data.get("content"),
                difficulty=kp_data.get("difficulty", 1),
                category=kp_data.get("category"),
                order_index=kp_data.get("order_index", 0),
            )
            db.add(kp)
            await db.flush()
            saved_kps[kp.name] = kp

            # 处理父级关系
            if kp_data.get("parent_name") and kp_data["parent_name"] in saved_kps:
                kp.parent_id = saved_kps[kp_data["parent_name"]].id

        # 保存关系
        for kp_data in knowledge_data.get("knowledge_points", []):
            source = saved_kps.get(kp_data["name"])
            if not source:
                continue
            for rel in kp_data.get("relations", []):
                target = saved_kps.get(rel["target_name"])
                if not target:
                    continue
                relation = KnowledgeRelation(
                    source_kp_id=source.id,
                    target_kp_id=target.id,
                    relation_type=rel.get("relation_type", "related"),
                    weight=rel.get("weight", 1.0),
                    description=rel.get("description"),
                )
                db.add(relation)

        await db.flush()

        return TaskStatusResponse(
            task_id="sync",
            status="completed",
            result={"knowledge_count": len(saved_kps)},
        )

    except Exception as e:
        return TaskStatusResponse(
            task_id="sync",
            status="failed",
            error=str(e),
        )


@router.get("/{course_id}/knowledge")
async def list_knowledge_points(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取知识点列表"""
    result = await db.execute(
        select(KnowledgePoint)
        .where(KnowledgePoint.course_id == course_id)
        .order_by(KnowledgePoint.order_index)
    )
    kps = result.scalars().all()

    # 构建树形结构
    kp_map = {str(kp.id): kp for kp in kps}
    roots = []
    children_map = {}

    for kp in kps:
        item = {
            "id": str(kp.id),
            "course_id": str(kp.course_id),
            "name": kp.name,
            "description": kp.description,
            "content": kp.content[:300] if kp.content else None,
            "difficulty": kp.difficulty,
            "category": kp.category,
            "parent_id": str(kp.parent_id) if kp.parent_id else None,
            "source_doc_id": str(kp.source_doc_id) if kp.source_doc_id else None,
            "order_index": kp.order_index,
            "children": [],
            "created_at": kp.created_at.isoformat(),
        }
        if kp.parent_id:
            children_map.setdefault(str(kp.parent_id), []).append(item)
        else:
            roots.append(item)

    # 递归组装
    def attach_children(node):
        node["children"] = children_map.get(node["id"], [])
        for child in node["children"]:
            attach_children(child)

    for root in roots:
        attach_children(root)

    return roots if roots else [
        {
            "id": str(kp.id),
            "course_id": str(kp.course_id),
            "name": kp.name,
            "description": kp.description,
            "content": kp.content[:300] if kp.content else None,
            "difficulty": kp.difficulty,
            "category": kp.category,
            "parent_id": str(kp.parent_id) if kp.parent_id else None,
            "source_doc_id": str(kp.source_doc_id) if kp.source_doc_id else None,
            "order_index": kp.order_index,
            "children": [],
            "created_at": kp.created_at.isoformat(),
        }
        for kp in kps
    ]


@router.get("/{course_id}/knowledge/graph", response_model=GraphResponse)
async def get_knowledge_graph(
    course_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取知识图谱数据（节点+边）"""
    # 获取节点
    kp_result = await db.execute(
        select(KnowledgePoint).where(KnowledgePoint.course_id == course_id)
    )
    kps = kp_result.scalars().all()

    # 获取关系
    kp_ids = [kp.id for kp in kps]
    relations = []
    if kp_ids:
        rel_result = await db.execute(
            select(KnowledgeRelation).where(
                KnowledgeRelation.source_kp_id.in_(kp_ids),
                KnowledgeRelation.target_kp_id.in_(kp_ids),
            )
        )
        relations = rel_result.scalars().all()

    # 分类颜色映射
    category_colors = {
        "concept": "#1890ff",
        "formula": "#f5222d",
        "code": "#52c41a",
        "case": "#faad14",
        "procedure": "#722ed1",
        None: "#8c8c8c",
    }

    nodes = [
        {
            "id": str(kp.id),
            "name": kp.name,
            "category": kp.category or "concept",
            "difficulty": kp.difficulty,
            "description": kp.description,
            "symbolSize": 30 + kp.difficulty * 5,
            "itemStyle": {"color": category_colors.get(kp.category, "#8c8c8c")},
        }
        for kp in kps
    ]

    links = [
        {
            "source": str(r.source_kp_id),
            "target": str(r.target_kp_id),
            "relation_type": r.relation_type,
            "weight": r.weight,
            "description": r.description,
        }
        for r in relations
    ]

    return GraphResponse(nodes=nodes, links=links)


@router.put("/{course_id}/knowledge/graph/relations")
async def update_relations(
    course_id: UUID,
    request: RelationUpdate,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """添加/更新知识点关系"""
    existing = await db.execute(
        select(KnowledgeRelation).where(
            KnowledgeRelation.source_kp_id == UUID(request.source_kp_id),
            KnowledgeRelation.target_kp_id == UUID(request.target_kp_id),
            KnowledgeRelation.relation_type == request.relation_type,
        )
    )
    relation = existing.scalar_one_or_none()

    if relation:
        relation.weight = request.weight
        relation.description = request.description
    else:
        relation = KnowledgeRelation(
            source_kp_id=UUID(request.source_kp_id),
            target_kp_id=UUID(request.target_kp_id),
            relation_type=request.relation_type,
            weight=request.weight,
            description=request.description,
        )
        db.add(relation)

    await db.flush()
    return {"message": "关系已更新"}


@router.put("/{course_id}/knowledge/{kp_id}")
async def update_knowledge_point(
    course_id: UUID,
    kp_id: UUID,
    request: KnowledgePointUpdate,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """编辑知识点"""
    kp = await db.get(KnowledgePoint, kp_id)
    if not kp or kp.course_id != course_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="知识点不存在")

    if request.name is not None:
        kp.name = request.name
    if request.description is not None:
        kp.description = request.description
    if request.content is not None:
        kp.content = request.content
    if request.difficulty is not None:
        kp.difficulty = request.difficulty
    if request.category is not None:
        kp.category = request.category
    if request.parent_id is not None:
        kp.parent_id = UUID(request.parent_id) if request.parent_id != "null" else None
    if request.order_index is not None:
        kp.order_index = request.order_index

    await db.flush()
    return {"message": "知识点已更新"}


@router.delete("/{course_id}/knowledge/{kp_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_knowledge_point(
    course_id: UUID,
    kp_id: UUID,
    current_user: User = Depends(get_teacher_user),
    db: AsyncSession = Depends(get_db),
):
    """删除知识点"""
    kp = await db.get(KnowledgePoint, kp_id)
    if not kp or kp.course_id != course_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="知识点不存在")
    await db.delete(kp)
