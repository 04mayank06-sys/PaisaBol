from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.database import engine, Base
from app import models  # noqa: F401
from app.routers import transactions, budgets, analytics, ai, auth

# Auto-create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="PaisaBol API",
    description="Multilingual AI Money Coach — Backend",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registered Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["Transactions"])
app.include_router(budgets.router, prefix="/api/budgets", tags=["Budgets"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI Engine"])

@app.get("/")
def root():
    return {"app": "PaisaBol", "status": "running", "docs": "/docs"}


@app.get("/health")
def health():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as e:
        db_status = f"ERROR: {e}"
    return {"status": "ok", "database": db_status, "mock_ai": settings.MOCK_AI}