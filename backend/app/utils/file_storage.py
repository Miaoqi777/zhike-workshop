"""MinIO 文件存储操作"""

from io import BytesIO

from minio import Minio
from minio.error import S3Error

from app.core.config import settings

# 全局MinIO客户端（懒加载）
_minio_client: Minio | None = None


def get_minio_client() -> Minio:
    """获取MinIO客户端（单例）"""
    global _minio_client
    if _minio_client is None:
        _minio_client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_SECURE,
        )
    return _minio_client


async def init_minio_bucket():
    """初始化MinIO bucket"""
    client = get_minio_client()
    bucket = settings.MINIO_BUCKET

    import asyncio
    exists = await asyncio.to_thread(client.bucket_exists, bucket)
    if not exists:
        await asyncio.to_thread(client.make_bucket, bucket)


async def upload_file(object_key: str, data: bytes, content_type: str = "application/octet-stream"):
    """上传文件到MinIO"""
    client = get_minio_client()
    import asyncio

    await asyncio.to_thread(
        client.put_object,
        settings.MINIO_BUCKET,
        object_key,
        BytesIO(data),
        length=len(data),
        content_type=content_type,
    )


async def get_file(object_key: str) -> bytes:
    """从MinIO下载文件"""
    client = get_minio_client()
    import asyncio

    try:
        response = await asyncio.to_thread(
            client.get_object,
            settings.MINIO_BUCKET,
            object_key,
        )
        return response.read()
    except S3Error:
        raise FileNotFoundError(f"文件不存在: {object_key}")


async def delete_file(object_key: str):
    """从MinIO删除文件"""
    client = get_minio_client()
    import asyncio

    try:
        await asyncio.to_thread(
            client.remove_object,
            settings.MINIO_BUCKET,
            object_key,
        )
    except S3Error:
        pass
