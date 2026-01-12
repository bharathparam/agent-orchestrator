"""
Multi-Agent Orchestration Platform
Main FastAPI Application
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
from dotenv import load_dotenv

from app.routers import agents, workflows, orchestrator, custom_agents
from app.websocket.manager import ConnectionManager
from app.database import MongoDB

load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await MongoDB.connect()
    yield
    # Shutdown
    await MongoDB.disconnect()

app = FastAPI(
    title="Agent Orchestrator Platform",
    description="Multi-agent orchestration with workflow automation",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# WebSocket manager for live updates
ws_manager = ConnectionManager()

# Include routers
app.include_router(agents.router, prefix="/api/agents", tags=["Agents"])
app.include_router(workflows.router, prefix="/api/workflows", tags=["Workflows"])
app.include_router(orchestrator.router, prefix="/api/orchestrator", tags=["Orchestrator"])
app.include_router(custom_agents.router, prefix="/api/custom-agents", tags=["Custom Agents"])

@app.get("/")
async def root():
    return {"message": "Agent Orchestrator Platform API", "status": "running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await ws_manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            await ws_manager.broadcast(f"Client {client_id}: {data}")
    except WebSocketDisconnect:
        ws_manager.disconnect(client_id)

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
