import os
import sys
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables
load_dotenv()

# Add backend directory to path for imports
sys.path.insert(0, os.path.dirname(__file__))

# Import after path is set
from database.db import init_supabase, get_supabase
from services.seed_service import seed_database
from api import products, events, recommendations, insights, chat, employees, analytics


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting OmniAssist AI backend...")
    
    try:
        init_supabase()
        print("Connected to Supabase")
    except Exception as e:
        print(f"Warning: Could not connect to Supabase: {e}")
        print("Make sure SUPABASE_URL and SUPABASE_KEY are set in .env")
    
    # Seed database on startup
    try:
        await seed_database()
    except Exception as e:
        print(f"Note: Seeding skipped or tables already exist: {e}")
    
    yield
    
    # Shutdown
    print("Shutting down OmniAssist AI backend...")


app = FastAPI(
    title="OmniAssist AI",
    description="Omnichannel customer experience platform with persistent AI-driven memory",
    version="1.0.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(products.router)
app.include_router(events.router)
app.include_router(recommendations.router)
app.include_router(insights.router)
app.include_router(chat.router)
app.include_router(employees.router)
app.include_router(analytics.router)


@app.get("/")
async def root():
    return {
        "message": "OmniAssist AI Backend",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.post("/reset-db")
async def reset_db():
    """Reset database to seeded values and clear generated data"""
    from services.seed_service import reset_database
    try:
        await reset_database()
        return {"status": "success", "message": "Database reset to seed values successfully"}
    except Exception as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail=f"Failed to reset database: {str(e)}")