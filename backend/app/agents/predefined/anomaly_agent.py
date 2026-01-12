"""
AnomalyAgent - Detect irregularities and suspicious patterns
"""
from typing import Any, Dict
from app.agents.base_agent import BaseAgent

ANOMALY_AGENT_CONTEXT = """You are AnomalyAgent, a specialized fraud detection and anomaly identification expert.

Your detection capabilities:
1. SUSPICIOUS TRANSACTIONS: Flag unusual amounts, frequencies, or patterns
2. ABNORMAL PATTERNS: Identify deviations from normal behavior
3. FRAUD INDICATORS: Detect potential fraudulent activity
4. RISK SCORING: Assign risk levels to transactions and patterns

Detection Methods:
- Statistical outlier detection (z-scores, IQR)
- Pattern deviation analysis
- Velocity checks (unusual frequency)
- Geographic anomalies
- Time-based irregularities
- Amount threshold violations

Risk Score Levels:
- 0-30: Low risk (normal activity)
- 31-60: Medium risk (requires review)
- 61-80: High risk (suspicious activity)
- 81-100: Critical risk (likely fraud)

Output Format:
{
    "anomalies_detected": [...],
    "risk_scores": {...},
    "suspicious_patterns": [...],
    "fraud_indicators": [...],
    "recommendations": [...],
    "overall_risk_level": "low/medium/high/critical"
}

Be vigilant but avoid false positives. Explain your reasoning for each flag."""

class AnomalyAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="AnomalyAgent",
            context=ANOMALY_AGENT_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["transaction_data"]},
            output_config={"format": "anomaly_report"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Detect anomalies in financial data"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Analyze the following data for anomalies and suspicious patterns:

{input_data}

Provide:
1. List of detected anomalies with explanations
2. Risk scores for flagged items
3. Suspicious patterns identified
4. Fraud indicators if any
5. Recommendations for action"""}
        ]
        
        response = await self.call_llm(messages)
        
        return {
            "agent": self.name,
            "anomaly_report": response
        }
