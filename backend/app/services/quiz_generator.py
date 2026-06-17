"""LLM测验生成服务"""

from typing import List
from app.services.llm_client import llm_client

QUIZ_GENERATION_PROMPT = """你是一个教育测验设计专家。你的任务是根据知识点生成高质量的随堂测验选择题。

## 输出格式
请严格输出以下JSON格式，不要包含任何其他文字：
{
  "quizzes": [
    {
      "question": "题目内容",
      "options": ["A. 选项A内容", "B. 选项B内容", "C. 选项C内容", "D. 选项D内容"],
      "correct_answer": "A",
      "explanation": "答案解析",
      "difficulty": 3
    }
  ]
}

## 出题要求
1. 每道题4个选项，只有1个正确答案
2. 选项要有干扰性，不能太明显
3. 问题要考察理解而非死记硬背
4. 涵盖不同难度：基础概念题(difficulty 1-2)、应用题(difficulty 3-4)、综合题(difficulty 5)
5. 答案解析要说明为什么选这个答案
6. 如果提供多个知识点，尽量均匀覆盖"""


async def generate_quizzes(
    knowledge_points: List[dict],
    count: int = 10,
) -> List[dict]:
    """根据知识点生成测验题"""
    # 构建知识点描述
    kp_descriptions = []
    for kp in knowledge_points[:20]:  # 最多20个知识点
        desc = f"- {kp['name']}（难度{kp.get('difficulty', 1)}）: {kp.get('content', kp.get('description', ''))}"
        kp_descriptions.append(desc)

    combined = "\n".join(kp_descriptions)

    user_message = f"""请根据以下知识点，生成{count}道随堂测验选择题：

## 知识点列表
{combined}

请严格按照JSON格式输出。"""

    result = await llm_client.chat_json(
        system_prompt=QUIZ_GENERATION_PROMPT,
        user_message=user_message,
        temperature=0.5,
    )

    if "raw" in result:
        return []

    quizzes = result.get("quizzes", [])

    # 验证每道题的格式
    validated = []
    for q in quizzes:
        if (
            q.get("question")
            and len(q.get("options", [])) == 4
            and q.get("correct_answer") in ("A", "B", "C", "D")
        ):
            validated.append(q)

    return validated[:count]
