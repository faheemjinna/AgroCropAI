from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from typing import Optional, List
from datetime import datetime
import os
from dotenv import load_dotenv
import math

# Load environment variables
load_dotenv()

app = FastAPI(title="AgroCropAI API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB Connection
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/agrocropai")
client = MongoClient(MONGODB_URI)
db_name = MONGODB_URI.split("/")[-1].split("?")[0] if "/" in MONGODB_URI else "agrocropai"
db = client[db_name]
crop_yield_collection = db["cropyields"]

# Simple JWT verification - accepts any Bearer token for now
# In production, you should verify the JWT token properly
async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")
    token = authorization.split(" ")[1]
    # Basic validation - token should not be empty
    if not token or len(token) < 10:
        raise HTTPException(status_code=401, detail="Invalid token")
    return token

# Helper function to calculate predictions using linear regression
def calculate_predictions(historical_data: List[dict], years_to_predict: int) -> List[dict]:
    if len(historical_data) < 2:
        return []
    
    # Extract years and yields
    years = [d["year"] for d in historical_data]
    yields = [d["yield"] for d in historical_data]
    
    # Calculate linear regression
    n = len(years)
    sum_x = sum(years)
    sum_y = sum(yields)
    sum_xy = sum(years[i] * yields[i] for i in range(n))
    sum_x2 = sum(y * y for y in years)
    
    denominator = n * sum_x2 - sum_x * sum_x
    if denominator == 0:
        return []
    
    slope = (n * sum_xy - sum_x * sum_y) / denominator
    intercept = (sum_y - slope * sum_x) / n
    
    # Generate predictions
    last_year = max(years)
    predictions = []
    
    for i in range(1, years_to_predict + 1):
        future_year = last_year + i
        predicted_yield = slope * future_year + intercept
        
        # Ensure prediction is not negative
        safe_yield = max(0, predicted_yield)
        
        confidence = calculate_confidence(historical_data, i)
        
        predictions.append({
            "year": future_year,
            "yield": round(safe_yield, 2),
            "confidence": round(confidence, 1)
        })
    
    return predictions

# Helper function to calculate confidence based on data variance
def calculate_confidence(historical_data: List[dict], years_ahead: int) -> float:
    if len(historical_data) < 2:
        return 50.0
    
    yields = [d["yield"] for d in historical_data]
    mean = sum(yields) / len(yields)
    variance = sum((y - mean) ** 2 for y in yields) / len(yields)
    std_dev = math.sqrt(variance)
    coefficient_of_variation = std_dev / mean if mean > 0 else 1
    
    # Base confidence decreases with years ahead and data variance
    confidence = 100 - (coefficient_of_variation * 50) - (years_ahead * 5)
    confidence = max(60, min(95, confidence))  # Clamp between 60-95%
    
    return confidence

@app.get("/api/health")
async def health_check():
    return {"status": "OK", "message": "AgroCropAI Backend is running"}

@app.get("/api/crops/states")
async def get_states(token: str = Depends(verify_token)):
    try:
        states = crop_yield_collection.distinct("state")
        states = sorted([s for s in states if s])  # Filter out None values
        return {
            "states": states,
            "count": len(states)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")

@app.get("/api/crops/crops")
async def get_crops(token: str = Depends(verify_token)):
    try:
        crops = crop_yield_collection.distinct("crop")
        crops = sorted([c for c in crops if c])  # Filter out None values
        return {
            "crops": crops,
            "count": len(crops)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")

@app.get("/api/crops/yield-data")
async def get_yield_data(
    crop: str,
    state: str,
    season: Optional[str] = None,
    fromYear: Optional[int] = None,
    toYear: Optional[int] = None,
    predictYears: int = 5,
    token: str = Depends(verify_token)
):
    try:
        if not crop or not state:
            raise HTTPException(status_code=400, detail="Crop and state are required")
        
        # Build query
        query = {"crop": crop, "state": state}
        if season:
            query["season"] = season.strip()
        
        # Get historical data
        cursor = crop_yield_collection.find(query).sort("year", 1)
        historical_data = list(cursor)
        
        if not historical_data:
            raise HTTPException(
                status_code=404,
                detail="No data found for the specified crop and state"
            )
        
        # Filter by year range if provided
        if fromYear:
            historical_data = [d for d in historical_data if d.get("year", 0) >= fromYear]
        if toYear:
            historical_data = [d for d in historical_data if d.get("year", 0) <= toYear]
        
        if not historical_data:
            raise HTTPException(
                status_code=404,
                detail="No data found for the specified year range"
            )
        
        # Convert to list of dicts and ensure proper types
        historical = []
        for d in historical_data:
            historical.append({
                "year": int(d.get("year", 0)),
                "season": str(d.get("season", "")).strip(),
                "area": float(d.get("area", 0)),
                "production": float(d.get("production", 0)),
                "fertilizer": float(d.get("fertilizer", 0)),
                "pesticide": float(d.get("pesticide", 0)),
                "yield": float(d.get("yield", 0))
            })
        
        # Calculate predictions
        predictions = calculate_predictions(historical, predictYears)
        
        # Calculate statistics
        yields_list = [d["yield"] for d in historical]
        years_list = [d["year"] for d in historical]
        
        statistics = {
            "totalRecords": len(historical),
            "yearRange": {
                "from": min(years_list),
                "to": max(years_list)
            },
            "averageYield": round(sum(yields_list) / len(yields_list), 2),
            "maxYield": round(max(yields_list), 2),
            "minYield": round(min(yields_list), 2)
        }
        
        return {
            "crop": crop,
            "state": state,
            "season": season or "All Seasons",
            "historical": historical,
            "predictions": predictions,
            "statistics": statistics
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 3030))
    uvicorn.run(app, host="0.0.0.0", port=port)

