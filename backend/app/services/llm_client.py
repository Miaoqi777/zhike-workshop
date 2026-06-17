"""LLM 统一调用客户端"""

import json
from typing import Optional, AsyncIterator

from openai import AsyncOpenAI

from app.core.config import settings


class LLMClient:
    """统一的LLM调用接口，支持DeepSeek和OpenAI"""

    def __init__(self):
        if settings.LLM_PROVIDER == "deepseek":
            self.client = AsyncOpenAI(
                api_key=settings.DEEPSEEK_API_KEY,
                base_url=settings.DEEPSEEK_BASE_URL,
            )
            self.model = settings.DEEPSEEK_MODEL
        else:
            self.client = AsyncOpenAI(
                api_key=settings.OPENAI_API_KEY,
                base_url=settings.OPENAI_BASE_URL,
            )
            self.model = "gpt-4o"

    async def chat(
        self,
        messages: list,
        temperature: float = 0.3,
        max_tokens: int = 4096,
        response_format: Optional[dict] = None,
    ) -> str:
        """同步对话"""
        kwargs = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if response_format:
            kwargs["response_format"] = response_format

        response = await self.client.chat.completions.create(**kwargs)
        return response.choices[0].message.content or ""

    async def chat_stream(
        self,
        messages: list,
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> AsyncIterator[str]:
        """流式对话"""
        stream = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=True,
        )
        async for chunk in stream:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    async def chat_json(
        self,
        system_prompt: str,
        user_message: str,
        temperature: float = 0.1,
    ) -> dict:
        """对话并返回JSON"""
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ]
        content = await self.chat(messages, temperature=temperature)

        return self._parse_json(content)

    async def chat_json_stream(
        self,
        system_prompt: str,
        user_message: str,
        temperature: float = 0.1,
    ):
        """流式对话返回JSON（边收边拼）"""
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ]
        full = ""
        async for token in self.chat_stream(messages, temperature=temperature):
            full += token
            yield token
        # 最终尝试解析JSON
        try:
            yield {"json": self._parse_json(full)}
        except Exception:
            yield {"json": None}

    @staticmethod
    def _parse_json(content: str) -> dict:
        """从LLM响应中提取JSON"""
        content = content.strip()
        # 尝试直接解析
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass
        # 尝试提取 ```json ... ``` 代码块
        if "```json" in content:
            start = content.index("```json") + 7
            end = content.index("```", start)
            try:
                return json.loads(content[start:end].strip())
            except json.JSONDecodeError:
                pass
        # 尝试提取 { ... }
        if "{" in content and "}" in content:
            start = content.index("{")
            end = content.rindex("}") + 1
            try:
                return json.loads(content[start:end])
            except json.JSONDecodeError:
                pass
        return {"raw": content}


llm_client = LLMClient()
