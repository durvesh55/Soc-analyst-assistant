from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.database import connect_db, close_db
from app.api import auth, alerts, cases, reports, dashboard

@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()

app = FastAPI(
    title="AI SOC Analyst Assistant",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router)
app.include_router(alerts.router)
app.include_router(cases.router)
app.include_router(reports.router)
app.include_router(dashboard.router)

@app.get("/api/health")
async def health():
    return {"status": "healthy", "service": "AI SOC Analyst Assistant"}
