@echo off
title AI SOC Analyst Assistant
color 0B

echo.
echo  =====================================================
echo    AI SOC ANALYST ASSISTANT
echo    Security Operations Center Platform
echo  =====================================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.10+ from python.org
    pause & exit /b 1
)

REM Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install Node.js 18+ from nodejs.org
    pause & exit /b 1
)

REM Check MongoDB
mongod --version >nul 2>&1
if errorlevel 1 (
    echo [WARN] mongod not in PATH. Make sure MongoDB is running on port 27017.
    echo        You can verify this in MongoDB Compass.
    echo.
)

REM Setup backend
echo [1/4] Installing Python dependencies...
cd backend
pip install -r requirements.txt -q
if errorlevel 1 (
    echo [ERROR] Failed to install Python dependencies.
    pause & exit /b 1
)
echo        Done.

REM Check .env
if not exist .env (
    echo [WARN] .env file not found. Creating from template...
    copy .env.example .env >nul
    echo        IMPORTANT: Open backend\.env and set your ANTHROPIC_API_KEY
    echo.
)

REM Start backend
echo [2/4] Starting FastAPI backend on port 8000...
start "SOC Backend" cmd /k "python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 3 /nobreak >nul
cd ..

REM Setup and start frontend
echo [3/4] Installing frontend dependencies...
cd frontend
call npm install --legacy-peer-deps -s
echo        Done.

echo [4/4] Starting React frontend on port 3000...
start "SOC Frontend" cmd /k "npm run dev"
cd ..

timeout /t 4 /nobreak >nul

echo.
echo  =====================================================
echo    Application Ready!
echo  =====================================================
echo.
echo    Frontend :  http://localhost:3000
echo    Backend  :  http://localhost:8000
echo    API Docs :  http://localhost:8000/api/docs
echo.
echo    MongoDB  :  Connect Compass to mongodb://localhost:27017
echo                Database: soc_analyst
echo.
echo    Register an account at http://localhost:3000 to begin.
echo.
echo    Close this window to keep services running,
echo    or close the Backend/Frontend windows to stop them.
echo.
pause
