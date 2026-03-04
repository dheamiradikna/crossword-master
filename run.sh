#!/bin/bash
echo "Starting TTS (Crossword) Application..."

# Check if venv exists
if [ ! -d "venv" ]; then
    echo "Virtual environment not found. Please run: python3 -m venv venv && source venv/bin/activate && pip install -r backend/requirements.txt"
    exit 1
fi

# Start Backend Server
echo "Starting backend API on http://127.0.0.1:8000..."
source venv/bin/activate
uvicorn backend.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Start Frontend Server
echo "Starting frontend server on http://127.0.0.1:8080..."
cd frontend
python3 -m http.server 8080 &
FRONTEND_PID=$!

echo ""
echo "========================================="
echo "Application is running!"
echo "Frontend: http://127.0.0.1:8080"
echo "Backend API: http://127.0.0.1:8000/docs"
echo "Press Ctrl+C to stop all servers."
echo "========================================="

# Wait and catch Ctrl+C to kill both servers
trap "echo 'Stopping servers...'; kill $BACKEND_PID; kill $FRONTEND_PID; exit 0" SIGINT SIGTERM

wait
