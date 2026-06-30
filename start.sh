#!/bin/bash
set -e

CYAN='\033[0;36m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "${CYAN}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║   AI SOC ANALYST ASSISTANT  v1.0.0       ║"
echo "  ║   Security Operations Center Platform    ║"
echo "  ╚══════════════════════════════════════════╝"
echo -e "${NC}"

# Python check
if ! command -v python3 &>/dev/null; then
    echo -e "${RED}[ERROR] Python 3 not found. Install from python.org${NC}"; exit 1
fi

# Node check
if ! command -v node &>/dev/null; then
    echo -e "${RED}[ERROR] Node.js not found. Install from nodejs.org${NC}"; exit 1
fi

# MongoDB check
if command -v mongod &>/dev/null; then
    if ! pgrep -x mongod >/dev/null; then
        echo -e "${YELLOW}[INFO] Starting MongoDB...${NC}"
        mkdir -p /tmp/soc-mongodb
        mongod --dbpath /tmp/soc-mongodb --fork --logpath /tmp/soc-mongod.log 2>/dev/null || true
        sleep 2
    fi
    echo -e "${GREEN}[OK] MongoDB running${NC}"
else
    echo -e "${YELLOW}[WARN] mongod not found in PATH. Ensure MongoDB is running on port 27017.${NC}"
fi

# Backend .env
if [ ! -f backend/.env ]; then
    echo -e "${YELLOW}[INFO] Creating backend/.env from template...${NC}"
    cp backend/.env.example backend/.env
    echo -e "${RED}[ACTION] Open backend/.env and set your ANTHROPIC_API_KEY${NC}"
fi

# Install backend deps
echo -e "${CYAN}[1/3] Installing Python dependencies...${NC}"
cd backend
pip3 install -r requirements.txt -q --break-system-packages 2>/dev/null || pip3 install -r requirements.txt -q
echo -e "${GREEN}      Done.${NC}"

# Start backend
echo -e "${CYAN}[2/3] Starting FastAPI backend (port 8000)...${NC}"
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo -e "${GREEN}      PID: $BACKEND_PID${NC}"
cd ..

sleep 2

# Install + start frontend
echo -e "${CYAN}[3/3] Starting React frontend (port 3000)...${NC}"
cd frontend
npm install --legacy-peer-deps -s 2>/dev/null || true
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}      PID: $FRONTEND_PID${NC}"
cd ..

sleep 3

echo ""
echo -e "${GREEN}  ══════════════════════════════════════════${NC}"
echo -e "${GREEN}   🚀  Application Ready!${NC}"
echo -e "${GREEN}  ══════════════════════════════════════════${NC}"
echo ""
echo -e "   ${CYAN}Frontend :${NC}  http://localhost:3000"
echo -e "   ${CYAN}Backend  :${NC}  http://localhost:8000"
echo -e "   ${CYAN}API Docs :${NC}  http://localhost:8000/api/docs"
echo ""
echo -e "   ${CYAN}MongoDB  :${NC}  mongodb://localhost:27017  (DB: soc_analyst)"
echo ""
echo -e "${YELLOW}   Press Ctrl+C to stop all services${NC}"
echo ""

cleanup() {
    echo -e "\n${YELLOW}Stopping services...${NC}"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true
    echo -e "${GREEN}Done.${NC}"
    exit 0
}
trap cleanup INT TERM
wait
