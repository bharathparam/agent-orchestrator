"""
Custom Agents Router - Create and manage custom agents with MongoDB
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List, Dict, Any
from datetime import datetime
from bson import ObjectId
import os
import aiofiles

from app.models.schemas import CustomAgentCreate, AgentType
from app.agents.base_agent import BaseAgent
from app.agents.rag_agent import RAGAgent
from app.core.config import settings
from app.database import MongoDB

router = APIRouter()

UPLOAD_DIR = "uploads/documents"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def serialize_doc(doc):
    """Convert MongoDB document to JSON-serializable dict"""
    if doc is None:
        return None
    doc["id"] = str(doc.pop("_id"))
    return doc

class DynamicAgent(BaseAgent):
    """Dynamically created agent from user configuration"""
    def __init__(self, config: Dict[str, Any]):
        super().__init__(
            name=config["name"],
            context=config["context"],
            model_name=config.get("model_name"),
            api_key=config.get("api_key"),
            input_config=config.get("input_config", {}),
            output_config=config.get("output_config", {})
        )
    
    async def process(self, input_data: Any) -> Any:
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": str(input_data)}
        ]
        response = await self.call_llm(messages)
        return {"agent": self.name, "response": response}

class DynamicRAGAgent(RAGAgent):
    """Dynamically created RAG agent from user configuration"""
    def __init__(self, config: Dict[str, Any]):
        super().__init__(
            name=config["name"],
            context=config["context"],
            documents=config.get("documents", []),
            model_name=config.get("model_name"),
            api_key=config.get("api_key"),
            input_config=config.get("input_config", {}),
            output_config=config.get("output_config", {})
        )

@router.get("/")
async def list_custom_agents() -> List[Dict[str, Any]]:
    """List all custom agents"""
    cursor = MongoDB.custom_agents().find()
    agents = await cursor.to_list(length=100)
    return [serialize_doc(a) for a in agents]

@router.post("/")
async def create_custom_agent(agent_config: CustomAgentCreate) -> Dict[str, Any]:
    """Create a new custom agent"""
    agent_data = {
        "name": agent_config.name,
        "context": agent_config.context,
        "agent_type": agent_config.agent_type.value,
        "model_name": agent_config.model_name,
        "input_config": agent_config.input_config,
        "output_config": agent_config.output_config,
        "documents": agent_config.documents or [],
        "icon": "🤖",
        "color": "#6366F1",
        "created_at": datetime.utcnow()
    }
    
    result = await MongoDB.custom_agents().insert_one(agent_data)
    agent_data["id"] = str(result.inserted_id)
    
    return agent_data

@router.post("/{agent_id}/upload-document")
async def upload_document(agent_id: str, file: UploadFile = File(...)) -> Dict[str, Any]:
    """Upload a document for RAG agent"""
    try:
        obj_id = ObjectId(agent_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid agent ID")
    
    agent = await MongoDB.custom_agents().find_one({"_id": obj_id})
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if agent["agent_type"] != "rag":
        raise HTTPException(status_code=400, detail="Agent is not a RAG agent")
    
    # Save file
    file_path = os.path.join(UPLOAD_DIR, f"{agent_id}_{file.filename}")
    async with aiofiles.open(file_path, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Update agent's documents
    await MongoDB.custom_agents().update_one(
        {"_id": obj_id},
        {"$push": {"documents": file_path}}
    )
    
    # Also store document metadata
    await MongoDB.documents().insert_one({
        "agent_id": agent_id,
        "filename": file.filename,
        "path": file_path,
        "uploaded_at": datetime.utcnow()
    })
    
    return {"message": "Document uploaded", "path": file_path}

@router.get("/{agent_id}")
async def get_custom_agent(agent_id: str) -> Dict[str, Any]:
    """Get a specific custom agent"""
    try:
        obj_id = ObjectId(agent_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid agent ID")
    
    agent = await MongoDB.custom_agents().find_one({"_id": obj_id})
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    return serialize_doc(agent)

@router.put("/{agent_id}")
async def update_custom_agent(agent_id: str, agent_config: CustomAgentCreate) -> Dict[str, Any]:
    """Update a custom agent"""
    try:
        obj_id = ObjectId(agent_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid agent ID")
    
    update_data = {
        "name": agent_config.name,
        "context": agent_config.context,
        "agent_type": agent_config.agent_type.value,
        "model_name": agent_config.model_name,
        "input_config": agent_config.input_config,
        "output_config": agent_config.output_config,
        "updated_at": datetime.utcnow()
    }
    
    result = await MongoDB.custom_agents().update_one(
        {"_id": obj_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    updated = await MongoDB.custom_agents().find_one({"_id": obj_id})
    return serialize_doc(updated)

@router.delete("/{agent_id}")
async def delete_custom_agent(agent_id: str) -> Dict[str, str]:
    """Delete a custom agent"""
    try:
        obj_id = ObjectId(agent_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid agent ID")
    
    result = await MongoDB.custom_agents().delete_one({"_id": obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    # Also delete associated documents
    await MongoDB.documents().delete_many({"agent_id": agent_id})
    
    return {"message": "Agent deleted successfully"}

@router.post("/{agent_id}/execute")
async def execute_custom_agent(agent_id: str, input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a custom agent"""
    try:
        obj_id = ObjectId(agent_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid agent ID")
    
    agent_doc = await MongoDB.custom_agents().find_one({"_id": obj_id})
    if not agent_doc:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_config = serialize_doc(agent_doc)
    agent_config["api_key"] = settings.OPENROUTER_API_KEY
    
    if agent_config["agent_type"] == "rag":
        agent = DynamicRAGAgent(agent_config)
        if agent_config.get("documents"):
            await agent.load_documents(agent_config["documents"])
    else:
        agent = DynamicAgent(agent_config)
    
    response = await agent.execute(input_data)
    return response.model_dump()
