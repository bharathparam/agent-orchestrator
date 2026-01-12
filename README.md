# Agent Orchestrator Platform

A multi-agent orchestration platform with n8n-style workflow automation for financial analysis.

## Features

- **7 Predefined Financial Agents:**
  - 📊 DataAgent - Extract, clean, organize financial data
  - 📈 ForecastAgent - Predict future income, expenses, cashflow
  - 🕵️ AnomalyAgent - Detect suspicious transactions and fraud
  - 🏛 ComplianceAgent - Check regulatory compliance (RBI, GST, SEBI)
  - 🧠 AdviceAgent - Provide personalized financial advice
  - 📊 InsightAgent - Generate visualizations and insights
  - 🛡 GovernanceAgent - Validate outputs for safety and compliance

- **Custom Agent Creation:**
  - Normal agents with custom system prompts
  - RAG agents with document upload support

- **Two Workflow Modes:**
  1. **Manual Mode** - Drag & drop agents on canvas, connect them, execute
  2. **Auto Mode** - Describe your goal, orchestrator plans and executes automatically

- **Workflow Management:**
  - Save/load workflows
  - Screenshot capture
  - Live execution visualization

## Setup

### Prerequisites

- Python 3.9+
- MongoDB (local or Docker)

```bash
# Start MongoDB with Docker (easiest)
docker run -d -p 27017:27017 --name mongodb mongo

# Or install locally (macOS)
brew install mongodb-community && brew services start mongodb-community
```

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your OpenRouter API key

# Run server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

Simply open `frontend/index.html` in a browser, or serve it:

```bash
cd frontend
python -m http.server 3000
# Open http://localhost:3000
```

## API Endpoints

### Agents
- `GET /api/agents/` - List predefined agents
- `POST /api/agents/{agent_id}/execute` - Execute an agent

### Custom Agents
- `GET /api/custom-agents/` - List custom agents
- `POST /api/custom-agents/` - Create custom agent
- `POST /api/custom-agents/{id}/upload-document` - Upload RAG document
- `POST /api/custom-agents/{id}/execute` - Execute custom agent

### Workflows
- `GET /api/workflows/` - List saved workflows
- `POST /api/workflows/` - Save workflow
- `PUT /api/workflows/{id}` - Update workflow
- `DELETE /api/workflows/{id}` - Delete workflow

### Orchestrator
- `POST /api/orchestrator/plan` - Create execution plan
- `POST /api/orchestrator/execute` - Execute with orchestrator
- `WS /api/orchestrator/ws/execute/{client_id}` - Live execution updates

## Configuration

Set your OpenRouter API key in `backend/.env`:

```
OPENROUTER_API_KEY=sk-or-v1-xxxxx
MONGODB_URL=mongodb://localhost:27017
MONGODB_DB=agent_orchestrator
```

## Models

Default model: `google/gemini-2.0-flash-exp:free`

Available models (via OpenRouter):
- google/gemini-2.0-flash-exp:free
- meta-llama/llama-3.1-8b-instruct:free
- openai/gpt-4o-mini
- anthropic/claude-3-haiku

## License

MIT
