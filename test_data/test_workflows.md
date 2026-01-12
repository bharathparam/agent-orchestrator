# Fintech Test Workflows

## Workflow 1: Complete Financial Health Check
**Goal**: "Analyze my Q4 2024 financial data, detect any anomalies, check GST compliance, forecast next quarter, and provide actionable advice"

**Agent Chain**:
```
DataAgent → AnomalyAgent → ComplianceAgent → ForecastAgent → AdviceAgent → InsightAgent → GovernanceAgent
```

**Expected Output**:
- Cleaned and categorized transaction data
- Flagged suspicious transactions (travel ₹95K, misc ₹250K)
- GST compliance status
- Q1 2025 revenue/expense forecast
- Savings recommendations
- Visual dashboard specs
- Validated final report

---

## Workflow 2: Fraud Detection Pipeline
**Goal**: "Review all transactions for potential fraud, unusual patterns, and compliance violations"

**Agent Chain**:
```
DataAgent → AnomalyAgent → ComplianceAgent → GovernanceAgent
```

**Test Input**:
```json
{
  "query": "Analyze these transactions for fraud indicators",
  "data": <sample_financial_data.json>
}
```

---

## Workflow 3: Investment & Growth Advisory
**Goal**: "Based on my current financial position, recommend investment strategies and growth opportunities"

**Agent Chain**:
```
DataAgent → ForecastAgent → AdviceAgent → GovernanceAgent
```

---

## Workflow 4: Quarterly Report Generation
**Goal**: "Generate a comprehensive Q4 financial report with visualizations"

**Agent Chain**:
```
DataAgent → InsightAgent → GovernanceAgent
```

---

## Test Commands (curl)

### Test DataAgent
```bash
curl -X POST http://localhost:8000/api/agents/data_agent/execute \
  -H "Content-Type: application/json" \
  -d @test_data/sample_financial_data.json
```

### Test AnomalyAgent
```bash
curl -X POST http://localhost:8000/api/agents/anomaly_agent/execute \
  -H "Content-Type: application/json" \
  -d '{"query": "Check for anomalies", "transactions": [{"date": "2024-10-20", "amount": 95000, "category": "travel"}, {"date": "2024-10-28", "amount": 250000, "category": "misc"}]}'
```

### Test Orchestrator (Auto Mode)
```bash
curl -X POST http://localhost:8000/api/orchestrator/execute \
  -H "Content-Type: application/json" \
  -d '{"goal": "Analyze financial data, detect fraud, and provide investment advice", "context": {"company": "TechStartup Inc.", "revenue": 2900500, "expenses": 2450000}}'
```

---

## UI Testing Steps

1. **Manual Mode**:
   - Drag DataAgent to canvas
   - Drag AnomalyAgent, connect from DataAgent
   - Drag AdviceAgent, connect from AnomalyAgent
   - Drag GovernanceAgent, connect from AdviceAgent
   - Click "Execute Workflow"
   - Enter sample data JSON

2. **Auto Mode**:
   - Switch to "Auto Mode" tab
   - Enter: "Analyze my startup's Q4 finances, find suspicious transactions, and recommend how to optimize cash flow for Q1 2025"
   - Click "Execute Goal"
   - Watch agents appear and connect automatically
   - View live execution progress

---

## Sample Goals for Auto Mode

1. "I have ₹24.5 lakhs in bank, ₹8.5 lakhs receivables. Should I invest in FDs or expand the team?"

2. "Check if my GST filings are compliant and identify any tax optimization opportunities"

3. "My cloud costs increased 15% this quarter. Analyze spending patterns and suggest optimizations"

4. "Prepare a board presentation summarizing Q4 performance with charts and key metrics"

5. "Detect if any employee expense claims look suspicious or exceed policy limits"
