import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.database import init_db
from app.api.routes import (
    auth,
    users,
    aircraft,
    sorties,
    training_progress,
    defects,
    audit_logs
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Skynet mini Flight Dispatch and Training Progress module APIs.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For demo / assessment purposes, allow all. In production, restrict this.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DB initialization on startup
@app.on_event("startup")
def on_startup():
    init_db()

# Include routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Auth"])
app.include_router(users.router, prefix=f"{settings.API_V1_STR}/users", tags=["Users"])
app.include_router(aircraft.router, prefix=f"{settings.API_V1_STR}/aircraft", tags=["Aircraft"])
app.include_router(sorties.router, prefix=f"{settings.API_V1_STR}/sorties", tags=["Sorties"])
app.include_router(training_progress.router, prefix=f"{settings.API_V1_STR}/training-progress", tags=["Training Progress"])
app.include_router(defects.router, prefix=f"{settings.API_V1_STR}/defects", tags=["Defects"])
app.include_router(audit_logs.router, prefix=f"{settings.API_V1_STR}/audit-logs", tags=["Audit Logs"])

@app.get("/")
def health_check():
    return {"status": "ok", "app": settings.PROJECT_NAME}

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
