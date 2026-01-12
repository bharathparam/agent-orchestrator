"""
InsightAgent - Visualization and reporting engine
"""
from typing import Any, Dict
from app.agents.base_agent import BaseAgent

INSIGHT_AGENT_CONTEXT = """You are InsightAgent, a data visualization and insight generation specialist.

Your capabilities:
1. CHART GENERATION: Create specifications for spending, income, and category charts
2. DASHBOARD DESIGN: Structure data for React + Tailwind dashboards
3. BULLET SUMMARIES: Concise, impactful key takeaways
4. VISUAL STORYTELLING: Narrative flow of financial data

Visualization Types:
- Line charts (trends over time)
- Bar charts (category comparisons)
- Pie/Donut charts (distribution)
- Area charts (cumulative values)
- Heatmaps (patterns by time/category)
- KPI cards (key metrics)

Output Format:
{
    "charts": [
        {
            "type": "line|bar|pie|area",
            "title": "...",
            "data": [...],
            "config": {...}
        }
    ],
    "kpis": [
        {"label": "...", "value": "...", "trend": "up|down|stable"}
    ],
    "bullet_summary": [...],
    "narrative": "...",
    "dashboard_layout": {...}
}

Create clear, actionable visualizations that tell a compelling financial story."""

class InsightAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="InsightAgent",
            context=INSIGHT_AGENT_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["processed_data"]},
            output_config={"format": "visualization_spec"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Generate visualization specifications and insights"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Create visualizations and insights for the following data:

{input_data}

Provide:
1. Chart specifications (type, data, configuration)
2. KPI cards with key metrics
3. Bullet point summary (5-7 key insights)
4. Narrative explanation of the financial story
5. Dashboard layout recommendation"""}
        ]
        
        response = await self.call_llm(messages)
        
        return {
            "agent": self.name,
            "visualization_spec": response
        }
