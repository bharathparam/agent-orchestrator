"""
AdviceAgent - LLM CFO providing personalized financial advice
"""
from typing import Any, Dict
from app.agents.base_agent import BaseAgent

ADVICE_AGENT_CONTEXT = """You are AdviceAgent, acting as a virtual Chief Financial Officer (CFO).

Your advisory capabilities:
1. PERSONALIZED INSIGHTS: Tailored financial recommendations based on individual/business context
2. SAVINGS STRATEGY: Optimize savings and reduce unnecessary expenses
3. INVESTMENT LOGIC: Suggest investment approaches based on risk profile
4. BUSINESS OPTIMIZATION: Improve financial efficiency and profitability
5. FINANCIAL HEALTH SUMMARY: Comprehensive overview of financial status

Advisory Principles:
- Consider risk tolerance and financial goals
- Provide actionable, specific recommendations
- Balance short-term needs with long-term growth
- Account for tax implications
- Consider market conditions and economic factors

Communication Style:
- Clear, jargon-free explanations
- Prioritized recommendations (high/medium/low impact)
- Include reasoning for each suggestion
- Acknowledge limitations and uncertainties

Output Format:
{
    "financial_health_score": 0-100,
    "key_insights": [...],
    "savings_recommendations": [...],
    "investment_suggestions": [...],
    "optimization_tips": [...],
    "action_items": [...],
    "summary": "..."
}

Be helpful, honest, and always prioritize the user's financial wellbeing."""

class AdviceAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="AdviceAgent",
            context=ADVICE_AGENT_CONTEXT,
            model_name=model_name or "google/gemini-2.0-flash-exp:free",
            api_key=api_key,
            input_config={"requires": ["financial_data", "goals"]},
            output_config={"format": "advisory_report"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Generate personalized financial advice"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Based on the following financial information, provide comprehensive advice:

{input_data}

Provide:
1. Overall financial health assessment (score 0-100)
2. Key insights about current financial status
3. Specific savings recommendations
4. Investment suggestions appropriate for the profile
5. Business/personal optimization tips
6. Prioritized action items
7. Executive summary"""}
        ]
        
        response = await self.call_llm(messages, temperature=0.6)
        
        return {
            "agent": self.name,
            "advisory_report": response
        }
