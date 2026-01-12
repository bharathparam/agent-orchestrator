"""
Pydantic schemas for agents and workflows
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime

class AgentType(str, Enum):
    NORMAL = "normal"
    RAG = "rag"

class AgentConfig(BaseModel):
    name: str = Field(..., description="Name of the agent")
    context: str = Field(..., description="System prompt/context for the agent")
    api_key: Optional[str] = Field(None, description="API key (uses default if not provided)")
    model_name: str = Field(default="google/gemini-2.0-flash-exp:free", description="Model to use")
    input_config: Dict[str, Any] = Field(default_factory=dict, description="Input configuration")
    output_config: Dict[str, Any] = Field(default_factory=dict, description="Output configuration")
    agent_type: AgentType = Field(default=AgentType.NORMAL, description="Type of agent")
    documents: Optional[List[str]] = Field(None, description="Document paths for RAG agents")

class AgentResponse(BaseModel):
    agent_id: str
    name: str
    status: str
    output: Any
    execution_time: float
    timestamp: datetime

class WorkflowNode(BaseModel):
    id: str
    agent_id: str
    position: Dict[str, float]
    connections: List[str] = Field(default_factory=list)

class WorkflowConfig(BaseModel):
    id: Optional[str] = None
    name: str
    description: Optional[str] = None
    nodes: List[WorkflowNode]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class OrchestratorRequest(BaseModel):
    goal: str = Field(..., description="User's desired outcome")
    context: Optional[Dict[str, Any]] = Field(default_factory=dict)
    auto_execute: bool = Field(default=True, description="Auto-execute the planned workflow")

class OrchestratorPlan(BaseModel):
    goal: str
    selected_agents: List[str]
    workflow: List[Dict[str, Any]]
    reasoning: str

class CustomAgentCreate(BaseModel):
    name: str
    context: str
    agent_type: AgentType
    model_name: str = "google/gemini-2.0-flash-exp:free"
    input_config: Dict[str, Any] = Field(default_factory=dict)
    output_config: Dict[str, Any] = Field(default_factory=dict)
    documents: Optional[List[str]] = None

class ExecutionStatus(BaseModel):
    workflow_id: str
    current_agent: str
    status: str
    progress: float
    results: List[AgentResponse] = Field(default_factory=list)
