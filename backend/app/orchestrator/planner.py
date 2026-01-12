"""
Orchestrator Planner - Decides which agents to use based on user goals
"""
import json
import re
from typing import Any, Dict, List
from app.agents.base_agent import BaseAgent
from app.agents import (
    DataAgent, ForecastAgent, AnomalyAgent, 
    ComplianceAgent, AdviceAgent, InsightAgent, GovernanceAgent
)

ORCHESTRATOR_CONTEXT = """You are the Orchestrator Agent, a master planner that coordinates multiple specialized agents.

Available Agents (respond with their numbers):
1. DataAgent - Extract, clean, organize financial data
2. ForecastAgent - Predict future income, expenses, cashflow
3. AnomalyAgent - Detect suspicious transactions and fraud
4. ComplianceAgent - Check regulatory compliance (RBI, GST, SEBI)
5. AdviceAgent - Provide personalized financial advice
6. InsightAgent - Generate visualizations and summaries
7. GovernanceAgent - Validate outputs for safety and compliance

Your task:
1. Analyze the user's goal
2. Determine which agents are needed
3. Plan the execution order (some agents depend on others)
4. Output a structured plan

IMPORTANT: Always end with GovernanceAgent (7) for validation.

Response Format (JSON only):
{
    "goal_analysis": "Brief analysis of what the user wants",
    "selected_agents": [1, 2, 5, 7],
    "execution_order": [
        {"step": 1, "agent": 1, "agent_name": "DataAgent", "reason": "..."},
        {"step": 2, "agent": 2, "agent_name": "ForecastAgent", "reason": "..."}
    ],
    "data_flow": "How data flows between agents",
    "estimated_time": "fast|medium|slow"
}

Only output valid JSON. No markdown, no explanation outside JSON."""

AGENT_MAP = {
    1: ("DataAgent", DataAgent),
    2: ("ForecastAgent", ForecastAgent),
    3: ("AnomalyAgent", AnomalyAgent),
    4: ("ComplianceAgent", ComplianceAgent),
    5: ("AdviceAgent", AdviceAgent),
    6: ("InsightAgent", InsightAgent),
    7: ("GovernanceAgent", GovernanceAgent)
}

class OrchestratorPlanner(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="OrchestratorPlanner",
            context=ORCHESTRATOR_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["goal"]},
            output_config={"format": "execution_plan"}
        )
        self.agent_instances = {}
    
    async def plan(self, goal: str, context: Dict[str, Any] = None) -> Dict[str, Any]:
        """Create execution plan based on user goal"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"User Goal: {goal}\n\nAdditional Context: {json.dumps(context or {})}"}
        ]
        
        response = await self.call_llm(messages, temperature=0.3)
        
        # Parse JSON from response
        try:
            # Try to extract JSON from response
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                plan = json.loads(json_match.group())
            else:
                plan = json.loads(response)
        except json.JSONDecodeError:
            # Fallback plan
            plan = {
                "goal_analysis": goal,
                "selected_agents": [1, 5, 7],
                "execution_order": [
                    {"step": 1, "agent": 1, "agent_name": "DataAgent", "reason": "Process input data"},
                    {"step": 2, "agent": 5, "agent_name": "AdviceAgent", "reason": "Provide advice"},
                    {"step": 3, "agent": 7, "agent_name": "GovernanceAgent", "reason": "Validate output"}
                ],
                "data_flow": "Sequential processing",
                "estimated_time": "medium"
            }
        
        return plan
    
    def get_agent_instance(self, agent_num: int) -> BaseAgent:
        """Get or create agent instance"""
        if agent_num not in self.agent_instances:
            agent_name, agent_class = AGENT_MAP.get(agent_num, (None, None))
            if agent_class:
                self.agent_instances[agent_num] = agent_class(api_key=self.api_key)
        return self.agent_instances.get(agent_num)
    
    async def execute_plan(self, plan: Dict[str, Any], input_data: Any, callback=None) -> List[Dict[str, Any]]:
        """Execute the planned workflow"""
        results = []
        current_data = input_data
        
        for step in plan.get("execution_order", []):
            agent_num = step.get("agent")
            agent = self.get_agent_instance(agent_num)
            
            if agent:
                if callback:
                    await callback({
                        "type": "agent_start",
                        "agent": step.get("agent_name"),
                        "step": step.get("step")
                    })
                
                response = await agent.execute(current_data)
                results.append({
                    "step": step.get("step"),
                    "agent": step.get("agent_name"),
                    "response": response.model_dump()
                })
                
                # Pass output to next agent
                current_data = {
                    "previous_results": results,
                    "original_input": input_data
                }
                
                if callback:
                    await callback({
                        "type": "agent_complete",
                        "agent": step.get("agent_name"),
                        "step": step.get("step"),
                        "status": response.status
                    })
        
        return results
    
    async def process(self, input_data: Any) -> Any:
        """Process orchestration request"""
        goal = input_data.get("goal", str(input_data))
        context = input_data.get("context", {})
        
        plan = await self.plan(goal, context)
        results = await self.execute_plan(plan, input_data)
        
        return {
            "plan": plan,
            "results": results
        }
