"""
Orchestrator Router - Handle orchestration requests
"""
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from typing import Dict, Any
import json
import asyncio

from app.orchestrator.planner import OrchestratorPlanner
from app.models.schemas import OrchestratorRequest
from app.core.config import settings
from app.websocket.manager import ws_manager

router = APIRouter()

@router.post("/plan")
async def create_plan(request: OrchestratorRequest) -> Dict[str, Any]:
    """Create an execution plan based on user goal"""
    orchestrator = OrchestratorPlanner(api_key=settings.OPENROUTER_API_KEY)
    plan = await orchestrator.plan(request.goal, request.context)
    return plan

@router.post("/execute")
async def execute_orchestration(request: OrchestratorRequest) -> Dict[str, Any]:
    """Execute orchestration - plan and run agents"""
    orchestrator = OrchestratorPlanner(api_key=settings.OPENROUTER_API_KEY)
    
    # Create plan
    plan = await orchestrator.plan(request.goal, request.context)
    
    if not request.auto_execute:
        return {"plan": plan, "status": "planned", "message": "Plan created, awaiting execution"}
    
    # Execute plan
    results = await orchestrator.execute_plan(plan, {"goal": request.goal, "context": request.context})
    
    return {
        "plan": plan,
        "results": results,
        "status": "completed"
    }

@router.websocket("/ws/execute/{client_id}")
async def websocket_execute(websocket: WebSocket, client_id: str):
    """WebSocket endpoint for live execution updates"""
    await ws_manager.connect(websocket, client_id)
    
    try:
        while True:
            data = await websocket.receive_text()
            request_data = json.loads(data)
            
            if request_data.get("action") == "execute":
                goal = request_data.get("goal", "")
                context = request_data.get("context", {})
                
                orchestrator = OrchestratorPlanner(api_key=settings.OPENROUTER_API_KEY)
                
                # Send planning status
                await ws_manager.send_json({
                    "type": "status",
                    "status": "planning",
                    "message": "Creating execution plan..."
                }, client_id)
                
                # Create plan
                plan = await orchestrator.plan(goal, context)
                
                # Send plan
                await ws_manager.send_json({
                    "type": "plan",
                    "plan": plan
                }, client_id)
                
                # Execute with callbacks
                async def status_callback(status):
                    await ws_manager.send_json(status, client_id)
                
                results = await orchestrator.execute_plan(
                    plan, 
                    {"goal": goal, "context": context},
                    callback=status_callback
                )
                
                # Send final results
                await ws_manager.send_json({
                    "type": "complete",
                    "results": results
                }, client_id)
                
    except WebSocketDisconnect:
        ws_manager.disconnect(client_id)
    except Exception as e:
        await ws_manager.send_json({
            "type": "error",
            "message": str(e)
        }, client_id)
