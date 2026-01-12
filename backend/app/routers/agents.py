"""
Agents Router - Manage predefined agents
"""
from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.agents import (
    DataAgent, ForecastAgent, AnomalyAgent,
    ComplianceAgent, AdviceAgent, InsightAgent, GovernanceAgent
)
from app.models.schemas import AgentConfig, AgentResponse
from app.core.config import settings

router = APIRouter()

# Agent registry
PREDEFINED_AGENTS = {
    "data_agent": {
        "id": "data_agent",
        "name": "DataAgent",
        "description": "Extract, clean, and organize financial data",
        "icon": "📊",
        "color": "#3B82F6",
        "class": DataAgent
    },
    "forecast_agent": {
        "id": "forecast_agent", 
        "name": "ForecastAgent",
        "description": "Predict future income, expenses, and cashflow",
        "icon": "📈",
        "color": "#10B981",
        "class": ForecastAgent
    },
    "anomaly_agent": {
        "id": "anomaly_agent",
        "name": "AnomalyAgent", 
        "description": "Detect suspicious transactions and fraud patterns",
        "icon": "🕵️",
        "color": "#F59E0B",
        "class": AnomalyAgent
    },
    "compliance_agent": {
        "id": "compliance_agent",
        "name": "ComplianceAgent",
        "description": "Check regulatory compliance (RBI, GST, SEBI)",
        "icon": "🏛",
        "color": "#8B5CF6",
        "class": ComplianceAgent
    },
    "advice_agent": {
        "id": "advice_agent",
        "name": "AdviceAgent",
        "description": "Provide personalized financial advice",
        "icon": "🧠",
        "color": "#EC4899",
        "class": AdviceAgent
    },
    "insight_agent": {
        "id": "insight_agent",
        "name": "InsightAgent",
        "description": "Generate visualizations and insights",
        "icon": "📊",
        "color": "#06B6D4",
        "class": InsightAgent
    },
    "governance_agent": {
        "id": "governance_agent",
        "name": "GovernanceAgent",
        "description": "Validate outputs for safety and compliance",
        "icon": "🛡",
        "color": "#EF4444",
        "class": GovernanceAgent
    }
}

@router.get("/")
async def list_agents() -> List[Dict[str, Any]]:
    """List all available predefined agents"""
    return [
        {
            "id": agent["id"],
            "name": agent["name"],
            "description": agent["description"],
            "icon": agent["icon"],
            "color": agent["color"]
        }
        for agent in PREDEFINED_AGENTS.values()
    ]

@router.get("/{agent_id}")
async def get_agent(agent_id: str) -> Dict[str, Any]:
    """Get details of a specific agent"""
    if agent_id not in PREDEFINED_AGENTS:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent = PREDEFINED_AGENTS[agent_id]
    return {
        "id": agent["id"],
        "name": agent["name"],
        "description": agent["description"],
        "icon": agent["icon"],
        "color": agent["color"]
    }

@router.post("/{agent_id}/execute")
async def execute_agent(agent_id: str, input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a specific agent with input data"""
    if agent_id not in PREDEFINED_AGENTS:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_info = PREDEFINED_AGENTS[agent_id]
    agent_class = agent_info["class"]
    
    # Create agent instance
    agent = agent_class(api_key=settings.OPENROUTER_API_KEY)
    
    # Execute
    response = await agent.execute(input_data)
    
    return response.model_dump()
