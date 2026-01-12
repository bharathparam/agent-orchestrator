"""
Base Agent Class - Foundation for all agents
"""
import httpx
import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional
from datetime import datetime
import uuid

from app.core.config import settings
from app.models.schemas import AgentResponse

class BaseAgent(ABC):
    def __init__(
        self,
        name: str,
        context: str,
        model_name: str = None,
        api_key: str = None,
        input_config: Dict[str, Any] = None,
        output_config: Dict[str, Any] = None
    ):
        self.agent_id = str(uuid.uuid4())
        self.name = name
        self.context = context
        self.model_name = model_name or settings.DEFAULT_MODEL
        self.api_key = api_key or settings.OPENROUTER_API_KEY
        self.input_config = input_config or {}
        self.output_config = output_config or {}
        self.base_url = settings.OPENROUTER_BASE_URL
        
    async def call_llm(self, messages: list, temperature: float = 0.7, retries: int = 5) -> str:
        """Call OpenRouter API with retry logic"""
        import asyncio
        
        last_error = None
        for attempt in range(retries):
            try:
                async with httpx.AsyncClient(timeout=120.0) as client:
                    response = await client.post(
                        f"{self.base_url}/chat/completions",
                        headers={
                            "Authorization": f"Bearer {self.api_key}",
                            "Content-Type": "application/json",
                            "HTTP-Referer": "http://localhost:8000",
                            "X-Title": "Agent Orchestrator"
                        },
                        json={
                            "model": self.model_name,
                            "messages": messages,
                            "temperature": temperature
                        }
                    )
                    
                    if response.status_code == 429:
                        wait_time = (attempt + 1) * 3
                        print(f"Rate limited (attempt {attempt+1}), waiting {wait_time}s...")
                        await asyncio.sleep(wait_time)
                        continue
                    
                    if response.status_code != 200:
                        error_text = response.text
                        print(f"API Error {response.status_code}: {error_text[:200]}")
                        last_error = f"API Error {response.status_code}"
                        await asyncio.sleep((attempt + 1) * 2)
                        continue
                    
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
                    
            except httpx.HTTPStatusError as e:
                last_error = str(e)
                print(f"HTTP Error (attempt {attempt+1}): {e}")
                if attempt < retries - 1:
                    await asyncio.sleep((attempt + 1) * 3)
                    continue
                raise
            except Exception as e:
                last_error = str(e)
                print(f"Error (attempt {attempt+1}): {e}")
                if attempt < retries - 1:
                    await asyncio.sleep((attempt + 1) * 2)
                    continue
        
        raise Exception(f"Max retries exceeded. Last error: {last_error}")
    
    @abstractmethod
    async def process(self, input_data: Any) -> Any:
        """Process input and return output - must be implemented by subclasses"""
        pass
    
    async def execute(self, input_data: Any) -> AgentResponse:
        """Execute the agent and return standardized response"""
        start_time = time.time()
        try:
            output = await self.process(input_data)
            status = "success"
        except Exception as e:
            output = {"error": str(e)}
            status = "error"
        
        execution_time = time.time() - start_time
        
        return AgentResponse(
            agent_id=self.agent_id,
            name=self.name,
            status=status,
            output=output,
            execution_time=execution_time,
            timestamp=datetime.utcnow()
        )
    
    def get_config(self) -> Dict[str, Any]:
        """Return agent configuration"""
        return {
            "agent_id": self.agent_id,
            "name": self.name,
            "context": self.context,
            "model_name": self.model_name,
            "input_config": self.input_config,
            "output_config": self.output_config
        }
