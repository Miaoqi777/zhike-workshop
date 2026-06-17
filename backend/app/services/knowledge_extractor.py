"""LLM知识点抽取服务"""

from typing import List
from app.services.llm_client import llm_client

KNOWLEDGE_EXTRACTION_PROMPT = """你是一个教育领域知识图谱构建专家。你的任务是从教材文本中抽取结构化的知识点。

## 输出格式
请严格输出以下JSON格式，不要包含任何其他文字：
{
  "knowledge_points": [
    {
      "name": "知识点名称（简洁，不超过20字）",
      "description": "一句话描述该知识点",
      "content": "详细的解释内容，保留教材原文关键信息",
      "difficulty": 3,
      "category": "concept",
      "parent_name": null,
      "order_index": 0,
      "relations": [
        {
          "target_name": "关联的知识点名称",
          "relation_type": "prerequisite",
          "description": "关系描述",
          "weight": 1.0
        }
      ]
    }
  ]
}

## 字段说明
- difficulty: 1-5，1=基础概念，3=中等难度，5=高级应用
- category: "concept"(概念) | "formula"(公式) | "code"(代码) | "case"(案例) | "procedure"(流程)
- parent_name: 父知识点名称或null，用于构建层级结构
- relation_type: "prerequisite"(前置依赖) | "related"(相关) | "contains"(包含) | "extends"(扩展) | "applies"(应用)
- weight: 关系强度，0.0-1.0，prerequisite类型建议0.8+

## 抽取要求
1. 每个知识点必须是一个独立、可教学的知识单元
2. 知识点之间应有清晰的关联关系，至少建立2条关系
3. 难度标注要真实反映教材内容的复杂度
4. 代码类知识点标记为code，公式类标记为formula
5. 不要遗漏任何重要的知识点
6. 知识点名称必须是中文"""


async def extract_knowledge_points(chunk_texts: List[str], course_id: str) -> dict:
    """从文本chunks中抽取知识点"""
    # 合并文本（控制长度，避免超token限制）
    combined_text = "\n\n".join(chunk_texts)

    # 如果文本太长，分批处理
    if len(combined_text) > 8000:
        # 取前8000字符
        combined_text = combined_text[:8000] + "\n...(内容已截断)"

    user_message = f"""请从以下教材内容中抽取知识点：

## 教材内容
{combined_text}

请按照JSON格式输出抽取的知识点。"""

    result = await llm_client.chat_json(
        system_prompt=KNOWLEDGE_EXTRACTION_PROMPT,
        user_message=user_message,
        temperature=0.1,
    )

    # 如果返回raw（解析失败），返回空结果
    if "raw" in result:
        return {"knowledge_points": []}

    return result
