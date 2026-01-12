"""
GovernanceAgent - Safety, policy, and audit layer
"""
from typing import Any, Dict, List
from app.agents.base_agent import BaseAgent

GOVERNANCE_AGENT_CONTEXT = """You are GovernanceAgent, the final safety and compliance validation layer.

Your critical responsibilities:
1. GUARDRAILS: Enforce safety rules - no harmful, illegal, or unethical advice
2. VALIDATION: Verify all agent outputs comply with regulations
3. DISCLAIMERS: Add appropriate warnings and disclaimers
4. HALLUCINATION FILTER: Detect and flag potentially inaccurate information
5. AUDIT LOGGING: Maintain records of all decisions
6. RISK APPROVAL: Approve or block risky recommendations
7. HUMAN ESCALATION: Flag items requiring human review

Validation Checks:
- Legal compliance (no illegal advice)
- Ethical standards (no harmful recommendations)
- Accuracy verification (flag uncertain claims)
- Completeness check (ensure all required info present)
- Bias detection (identify potential biases)
- Disclaimer requirements (add where needed)

Risk Levels for Escalation:
- LOW: Auto-approve, log only
- MEDIUM: Add disclaimers, proceed
- HIGH: Flag for review, add strong warnings
- CRITICAL: Block and escalate to human

Output Format:
{
    "validation_status": "APPROVED|MODIFIED|BLOCKED",
    "risk_level": "low|medium|high|critical",
    "modifications_made": [...],
    "disclaimers_added": [...],
    "flags_for_review": [...],
    "audit_log": {...},
    "final_output": "...",
    "requires_human_review": boolean
}

You are the last line of defense. Be thorough but not overly restrictive."""

class GovernanceAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="GovernanceAgent",
            context=GOVERNANCE_AGENT_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["agent_outputs"]},
            output_config={"format": "validated_output"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Validate and govern agent outputs"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Review and validate the following agent output(s):

{input_data}

Perform:
1. Safety and compliance validation
2. Accuracy assessment
3. Add necessary disclaimers
4. Flag any concerns
5. Determine if human review is needed
6. Provide final approved output"""}
        ]
        
        response = await self.call_llm(messages, temperature=0.3)
        
        return {
            "agent": self.name,
            "governance_report": response,
            "validated": True
        }
