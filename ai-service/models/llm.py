"""LLM model factory - supports OpenAI and Ollama via LangChain."""
from typing import Optional, List, Dict, Any, Union
import requests
from langchain_ollama import ChatOllama
from langchain_openai import ChatOpenAI
from langchain_core.messages import BaseMessage, HumanMessage
from langchain_core.messages import AIMessage
from config import get_settings

_settings = get_settings()


def get_llm(temperature: float = 0.3, streaming: bool = False) -> any:
    """Get the configured LLM."""
    if _settings.llm_provider == "openai":
        return ChatOpenAI(
            api_key=_settings.openai_api_key,
            model=_settings.openai_model,
            temperature=temperature,
            streaming=streaming,
        )
    return ChatOllama(
        base_url=_settings.ollama_base_url,
        model=_settings.ollama_model,
        temperature=temperature,
        stream=streaming,
    )


def get_vision_llm(temperature: float = 0.2) -> any:
    """Get a vision-capable LLM for image analysis."""
    if _settings.vision_provider == "openai":
        return ChatOpenAI(
            api_key=_settings.openai_api_key,
            model=_settings.vision_openai_model,
            temperature=temperature,
        )
    return OllamaVision(model=_settings.vision_ollama_model, temperature=temperature)


class OllamaVision:
    """Direct Ollama API client for vision models (like llava)."""

    def __init__(self, model: str, temperature: float = 0.2):
        self.model = model
        self.temperature = temperature
        self.base_url = _settings.ollama_base_url

    def invoke(self, messages: List[BaseMessage]) -> AIMessage:
        prompt = ""
        images = []
        for msg in messages:
            if isinstance(msg, HumanMessage):
                content = msg.content
                if isinstance(content, list):
                    for item in content:
                        if isinstance(item, dict):
                            if item.get("type") == "text":
                                prompt = item.get("text", "")
                            elif item.get("type") == "image":
                                images.append(item.get("data", ""))
                elif isinstance(content, str):
                    prompt = content

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": prompt,
                    "images": images,
                }
            ],
            "temperature": self.temperature,
            "stream": False,
        }

        response = requests.post(
            f"{self.base_url}/api/chat",
            json=payload,
            timeout=360,
        )
        response.raise_for_status()
        data = response.json()
        return AIMessage(content=data["message"]["content"])
