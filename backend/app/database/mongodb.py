"""
MongoDB Database Connection and Collections
"""
from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional
import os
from dotenv import load_dotenv

load_dotenv()

class MongoDB:
    client: Optional[AsyncIOMotorClient] = None
    db = None
    
    @classmethod
    async def connect(cls):
        """Connect to MongoDB"""
        mongo_url = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
        db_name = os.getenv("MONGODB_DB", "agent_orchestrator")
        
        cls.client = AsyncIOMotorClient(mongo_url)
        cls.db = cls.client[db_name]
        
        # Create indexes
        await cls.db.workflows.create_index("name")
        await cls.db.workflows.create_index("created_at")
        await cls.db.custom_agents.create_index("name")
        await cls.db.executions.create_index("workflow_id")
        await cls.db.executions.create_index("created_at")
        
        print(f"✅ Connected to MongoDB: {db_name}")
    
    @classmethod
    async def disconnect(cls):
        """Disconnect from MongoDB"""
        if cls.client:
            cls.client.close()
            print("🔌 Disconnected from MongoDB")
    
    @classmethod
    def get_db(cls):
        """Get database instance"""
        return cls.db
    
    # Collections
    @classmethod
    def workflows(cls):
        return cls.db.workflows
    
    @classmethod
    def custom_agents(cls):
        return cls.db.custom_agents
    
    @classmethod
    def executions(cls):
        return cls.db.executions
    
    @classmethod
    def documents(cls):
        return cls.db.documents

# Dependency for FastAPI
async def get_database():
    return MongoDB.get_db()
