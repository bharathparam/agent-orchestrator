#!/bin/bash

echo "🚀 Starting Agent Orchestrator Platform..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed."
    exit 1
fi

# Check if MongoDB is running
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB not found. Please install MongoDB:"
    echo "   brew install mongodb-community (macOS)"
    echo "   Or use Docker: docker run -d -p 27017:27017 mongo"
fi

# Navigate to backend
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "📦 Installing dependencies..."
pip install -r requirements.txt --quiet

# Check for API key
if grep -q "your_openrouter_api_key_here" .env 2>/dev/null; then
    echo ""
    echo "⚠️  Please set your OpenRouter API key in backend/.env"
    echo "   Get your key from: https://openrouter.ai/keys"
    echo ""
fi

# Start backend server
echo "🔧 Starting backend server on http://localhost:8000..."
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend server
cd ../frontend
echo "🌐 Starting frontend server on http://localhost:3000..."
python3 -m http.server 3000 &
FRONTEND_PID=$!

echo ""
echo "✅ Agent Orchestrator is running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo "   MongoDB:  mongodb://localhost:27017"
echo ""
echo "Press Ctrl+C to stop..."

# Wait for interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
wait
