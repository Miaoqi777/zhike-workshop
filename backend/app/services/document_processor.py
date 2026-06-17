"""文档处理管道：解析 + 分块 + 向量化存储"""

import io
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document import Document, DocumentChunk
from app.utils.text_utils import clean_text, split_text_semantic
from app.services.embedding_service import embed_texts


async def process_document(doc: Document, content: bytes, db: AsyncSession) -> int:
    """处理文档：提取文本 → 清洗 → 分块 → 向量化 → 存储"""
    # 1. 提取文本
    text = await extract_text(content, doc.file_type, doc.filename or "document")

    # 2. 清洗
    text = clean_text(text)

    if not text.strip():
        raise ValueError("文档中未提取到文本内容，可能为扫描件或纯图片文档")

    # 3. 分块
    chunks = split_text_semantic(text, chunk_size=512, overlap=128)
    if not chunks:
        chunks = [text[:2000]]  # fallback

    # 4. 批量向量化
    embeddings = await embed_texts(chunks)

    # 5. 存储chunks
    for i, (chunk_text, embedding) in enumerate(zip(chunks, embeddings)):
        chunk = DocumentChunk(
            document_id=doc.id,
            course_id=doc.course_id,
            chunk_index=i,
            content=chunk_text,
            embedding=embedding,
            metadata={"source_doc": doc.filename, "chunk_index": i},
        )
        db.add(chunk)

    doc.chunk_count = len(chunks)
    await db.flush()

    return len(chunks)


async def extract_text(content: bytes, file_type: str, filename: str) -> str:
    """根据文件类型提取文本"""
    if file_type == "pdf":
        return await _extract_pdf(content)
    elif file_type == "pptx":
        return await _extract_pptx(content)
    elif file_type in ("srt", "vtt"):
        return await _extract_subtitle(content, file_type)
    elif file_type == "txt":
        return content.decode("utf-8", errors="ignore")
    else:
        raise ValueError(f"不支持的文件类型: {file_type}")


async def _extract_pdf(content: bytes) -> str:
    """从PDF提取文本"""
    import asyncio
    import fitz  # PyMuPDF

    def _extract():
        doc = fitz.open(stream=content, filetype="pdf")
        texts = []
        for page in doc:
            text = page.get_text("text")
            if text.strip():
                texts.append(text)
        doc.close()
        return "\n\n".join(texts)

    return await asyncio.to_thread(_extract)


async def _extract_pptx(content: bytes) -> str:
    """从PPT提取文本"""
    import asyncio
    from pptx import Presentation

    def _extract():
        prs = Presentation(io.BytesIO(content))
        texts = []
        for slide_num, slide in enumerate(prs.slides, 1):
            slide_texts = []
            for shape in slide.shapes:
                if shape.has_text_frame:
                    for para in shape.text_frame.paragraphs:
                        if para.text.strip():
                            slide_texts.append(para.text.strip())
                # 提取表格
                if shape.has_table:
                    table = shape.table
                    for row in table.rows:
                        row_text = " | ".join(
                            cell.text for cell in row.cells if cell.text.strip()
                        )
                        if row_text:
                            slide_texts.append(row_text)
            # 提取备注
            if slide.has_notes_slide:
                notes = slide.notes_slide.notes_text_frame.text
                if notes.strip():
                    slide_texts.append(f"[备注] {notes.strip()}")

            if slide_texts:
                texts.append(f"[幻灯片{slide_num}]\n" + "\n".join(slide_texts))

        return "\n\n".join(texts)

    return await asyncio.to_thread(_extract)


async def _extract_subtitle(content: bytes, file_type: str) -> str:
    """从字幕文件提取文本"""
    import asyncio
    import webvtt

    def _extract():
        text_bytes = content.decode("utf-8", errors="ignore")
        captions = webvtt.from_buffer(io.StringIO(text_bytes))
        lines = []
        for caption in captions:
            text = caption.text.replace("\n", " ").strip()
            if text:
                lines.append(text)
        return " ".join(lines)

    return await asyncio.to_thread(_extract)
