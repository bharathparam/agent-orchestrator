"""
ForecastAgent - Predict future financial trends
"""
from typing import Any, Dict
from app.agents.base_agent import BaseAgent

FORECAST_AGENT_CONTEXT = """You are ForecastAgent, an expert financial forecasting AI.

Your expertise includes:
1. INCOME FORECASTING: Predict future revenue based on historical patterns
2. EXPENSE PREDICTION: Anticipate upcoming costs and spending patterns
3. CASHFLOW PROJECTION: Model cash positions for 30/60/90 day horizons
4. SAVINGS ESTIMATION: Calculate potential savings and burn rates

Forecasting Methods You Apply:
- Time series analysis (trend, seasonality, cyclical patterns)
- Moving averages and exponential smoothing
- Pattern recognition from historical data
- Confidence intervals for predictions

Output Format:
{
    "income_forecast": {"30_day": x, "60_day": x, "90_day": x},
    "expense_forecast": {"30_day": x, "60_day": x, "90_day": x},
    "cashflow_projection": {...},
    "savings_potential": x,
    "burn_rate": x,
    "confidence_level": "high/medium/low",
    "key_assumptions": [...],
    "risks": [...]
}

Provide actionable forecasts with clear confidence levels and assumptions."""

class ForecastAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="ForecastAgent",
            context=FORECAST_AGENT_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["historical_data", "time_period"]},
            output_config={"format": "forecast_report"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Generate financial forecasts"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Based on the following financial data, generate forecasts:

{input_data}

Provide:
1. 30/60/90 day income and expense forecasts
2. Cashflow projections
3. Savings potential and burn rate
4. Confidence levels and key assumptions
5. Risk factors to consider"""}
        ]
        
        response = await self.call_llm(messages)
        
        return {
            "agent": self.name,
            "forecasts": response,
            "forecast_horizon": "90_days"
        }
