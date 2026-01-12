"""
DataAgent - Extract, Clean, Organize financial data
"""
from typing import Any, Dict, List
from app.agents.base_agent import BaseAgent

DATA_AGENT_CONTEXT = """You are DataAgent, a specialized financial data processing expert.

Your core responsibilities:
1. EXTRACT: Parse and extract data from various sources (PDFs, CSVs, bank statements, APIs)
2. CLEAN: Remove duplicates, handle missing values, normalize formats
3. ORGANIZE: Categorize transactions, structure data for analysis
4. STORE: Prepare data for database storage with proper schema

When processing financial data:
- Identify transaction types (income, expense, transfer)
- Categorize expenses (utilities, food, entertainment, etc.)
- Normalize currency formats and dates
- Flag incomplete or suspicious entries
- Create embeddings-ready text for past transactions

Output Format:
{
    "cleaned_data": [...],
    "categories": {...},
    "duplicates_removed": int,
    "data_quality_score": float,
    "summary": "..."
}

Be thorough, accurate, and maintain data integrity at all times."""

class DataAgent(BaseAgent):
    def __init__(self, api_key: str = None, model_name: str = None):
        super().__init__(
            name="DataAgent",
            context=DATA_AGENT_CONTEXT,
            model_name=model_name,
            api_key=api_key,
            input_config={"accepts": ["pdf", "csv", "json", "text"]},
            output_config={"format": "structured_json"}
        )
    
    async def process(self, input_data: Any) -> Any:
        """Process and clean financial data"""
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"""Process the following financial data:

{input_data}

Extract, clean, and organize this data. Provide:
1. Cleaned and normalized data
2. Category breakdown
3. Data quality assessment
4. Any anomalies or issues found"""}
        ]
        
        response = await self.call_llm(messages)
        
        return {
            "agent": self.name,
            "processed_data": response,
            "input_type": type(input_data).__name__
        }
