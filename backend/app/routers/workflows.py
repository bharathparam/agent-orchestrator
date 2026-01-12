"""
Workflows Router - Manage workflow configurations with MongoDB
"""
from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from datetime import datetime
from bson import ObjectId

from app.database import MongoDB

router = APIRouter()

def serialize_doc(doc):
    """Convert MongoDB document to JSON-serializable dict"""
    if doc is None:
        return None
    doc["id"] = str(doc.pop("_id"))
    return doc

@router.get("/")
async def list_workflows() -> List[Dict[str, Any]]:
    """List all saved workflows"""
    cursor = MongoDB.workflows().find().sort("created_at", -1)
    workflows = await cursor.to_list(length=100)
    return [serialize_doc(w) for w in workflows]

@router.post("/")
async def create_workflow(workflow: Dict[str, Any]) -> Dict[str, Any]:
    """Create a new workflow"""
    workflow_data = {
        "name": workflow.get("name", "Untitled Workflow"),
        "description": workflow.get("description", ""),
        "nodes": workflow.get("nodes", []),
        "connections": workflow.get("connections", []),
        "screenshot": workflow.get("screenshot"),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await MongoDB.workflows().insert_one(workflow_data)
    workflow_data["id"] = str(result.inserted_id)
    workflow_data.pop("_id", None)
    
    return workflow_data

@router.get("/{workflow_id}")
async def get_workflow(workflow_id: str) -> Dict[str, Any]:
    """Get a specific workflow"""
    try:
        workflow = await MongoDB.workflows().find_one({"_id": ObjectId(workflow_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid workflow ID")
    
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    return serialize_doc(workflow)

@router.put("/{workflow_id}")
async def update_workflow(workflow_id: str, workflow: Dict[str, Any]) -> Dict[str, Any]:
    """Update an existing workflow"""
    try:
        obj_id = ObjectId(workflow_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid workflow ID")
    
    update_data = {
        "name": workflow.get("name"),
        "description": workflow.get("description"),
        "nodes": workflow.get("nodes"),
        "connections": workflow.get("connections"),
        "updated_at": datetime.utcnow()
    }
    # Remove None values
    update_data = {k: v for k, v in update_data.items() if v is not None}
    
    result = await MongoDB.workflows().update_one(
        {"_id": obj_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    updated = await MongoDB.workflows().find_one({"_id": obj_id})
    return serialize_doc(updated)

@router.delete("/{workflow_id}")
async def delete_workflow(workflow_id: str) -> Dict[str, str]:
    """Delete a workflow"""
    try:
        obj_id = ObjectId(workflow_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid workflow ID")
    
    result = await MongoDB.workflows().delete_one({"_id": obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    return {"message": "Workflow deleted successfully"}

@router.post("/{workflow_id}/execute")
async def execute_workflow(workflow_id: str, input_data: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a saved workflow"""
    try:
        obj_id = ObjectId(workflow_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid workflow ID")
    
    workflow = await MongoDB.workflows().find_one({"_id": obj_id})
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    # Log execution
    execution = {
        "workflow_id": workflow_id,
        "input_data": input_data,
        "status": "started",
        "created_at": datetime.utcnow()
    }
    await MongoDB.executions().insert_one(execution)
    
    return {
        "workflow_id": workflow_id,
        "status": "started",
        "message": "Workflow execution initiated"
    }

@router.post("/{workflow_id}/screenshot")
async def save_screenshot(workflow_id: str, screenshot_data: Dict[str, Any]) -> Dict[str, Any]:
    """Save workflow screenshot"""
    try:
        obj_id = ObjectId(workflow_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid workflow ID")
    
    result = await MongoDB.workflows().update_one(
        {"_id": obj_id},
        {"$set": {
            "screenshot": screenshot_data.get("image"),
            "updated_at": datetime.utcnow()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    return {"message": "Screenshot saved successfully"}
