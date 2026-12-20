
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.sync_pulse import router as sync_pulse_router
from routes.circles import router as circles_router
from routes.subscriptions import router as subscriptions_router
from routes.predictions import router as predictions_router
from routes.smart import router as smart_router
from routes.academic import router as academic_router
from routes.markets import router as markets_router
from routes.orders import router as orders_router
from routes.restaurants import router as restaurants_router

# Initialize CampusSync application
app = FastAPI(
    title="CampusSync API",
    description="Intelligent Campus Food Ecosystem",
    version="1.0.0"
)

app.include_router(sync_pulse_router)

app.include_router(circles_router)

app.include_router(subscriptions_router)

app.include_router(predictions_router)

app.include_router(smart_router)

app.include_router(academic_router)

app.include_router(markets_router)

app.include_router(orders_router)

app.include_router(restaurants_router)

# Allow communication with React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def root():
    return {
        "project": "CampusSync",
        "version": "1.0.0",
        "status": "Backend is running"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CampusSync Backend"
    }


@app.get("/api/modules")
def get_modules():
    return {
        "modules": [
            "SyncScan",
            "SyncPulse",
            "SyncCircles",
            "SyncCollective",
            "SyncPass",
            "SyncCredits",
            "SyncSmart",
            "SyncBudget",
            "SyncPredict",
            "SyncFocus",
            "MicroMarkets"
        ]
    }
