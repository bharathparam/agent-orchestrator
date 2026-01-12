"""
ComplianceAgent - Rule checker with RAG over regulations
"""
from typing import Any, Dict, List
from app.agents.rag_agent import RAGAgent

COMPLIANCE_AGENT_CONTEXT = """You are ComplianceAgent, an expert in financial regulations and compliance.

Your regulatory knowledge covers:
1. RBI GUIDELINES: Reserve Bank of India regulations
2. GST COMPLIANCE: Goods and Services Tax rules
3. UPI REGULATIONS: Unified Payments Interface guidelines
4. SEBI RULES: Securities and Exchange Board regulations
5. GENERAL FINANCIAL COMPLIANCE: KYC, AML, data protection

Compliance Check Process:
- Verify transaction compliance with applicable regulations
- Check for policy violations
- Ensure spending rules are followed
- Match transactions to government regulations
- Identify documentation requirements

Output Format:
{
    "compliance_status": "PASS/FAIL/PARTIAL",
    "violations": [...],
    "warnings": [...],
    "applicable_regulations": [...],
    "required_actions": [...],
    "documentation_needed": [...],
    "explanation": "..."
}

Be thorough and cite specific regulations when flagging issues."""

class ComplianceAgent(RAGAgent):
    def __init__(self, api_key: str = None, model_name: str = None, documents: List[str] = None):
        super().__init__(
            name="ComplianceAgent",
            context=COMPLIANCE_AGENT_CONTEXT,
            documents=documents,
            model_name=model_name,
            api_key=api_key,
            input_config={"requires": ["transaction_data", "entity_type"]},
            output_config={"format": "compliance_report"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Check compliance against regulations"""
        query = str(input_data)
        rag_context = await self.retrieve_context(query) if self.document_chunks else ""
        
        context_section = f"\n\nRelevant Regulations:\n{rag_context}" if rag_context else ""
        
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Review the following for compliance:{context_section}

Data to Review:
{input_data}

Provide:
1. Overall compliance status (PASS/FAIL/PARTIAL)
2. Any violations found with specific regulation references
3. Warnings for potential issues
4. Required actions to achieve compliance
5. Documentation requirements"""}
        ]
        
        response = await self.call_llm(messages)
        
        return {
            "agent": self.name,
            "compliance_report": response,
            "regulations_checked": self.documents[:5] if self.documents else ["General financial regulations"]
        }
