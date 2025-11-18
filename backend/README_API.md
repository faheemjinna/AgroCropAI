# FastAPI Backend for Crop Yield API

This FastAPI server provides endpoints for crop yield data analysis and predictions.

## Installation

Install Python dependencies:

```bash
pip3 install -r requirements-api.txt
```

Or install directly:

```bash
pip3 install fastapi "uvicorn[standard]" motor pymongo python-dotenv pydantic
```

## Running the Server

### Option 1: Using npm script
```bash
npm run api
```

### Option 2: Using Python directly
```bash
python3 -m uvicorn api:app --host 0.0.0.0 --port 3030 --reload
```

### Option 3: Using the script
```bash
./start_api.sh
```

## API Endpoints

### Health Check
- `GET /api/health` - Check if server is running

### Crop Data Endpoints (Require Authentication)
All endpoints require a Bearer token in the Authorization header.

- `GET /api/crops/states` - Get all available states
- `GET /api/crops/crops` - Get all available crops
- `GET /api/crops/yield-data` - Get yield data with predictions
  - Query parameters:
    - `crop` (required): Crop name
    - `state` (required): State name
    - `season` (optional): Season filter
    - `fromYear` (optional): Start year
    - `toYear` (optional): End year
    - `predictYears` (optional): Years to predict (default: 5)

## Example Usage

```bash
# Get all crops
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3030/api/crops/crops

# Get yield data
curl "http://localhost:3030/api/crops/yield-data?crop=Rice&state=Assam&predictYears=5" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Configuration

The server reads configuration from `.env` file:
- `MONGODB_URI`: MongoDB connection string (default: `mongodb://localhost:27017/agrocropai`)
- `PORT`: Server port (default: 3030)

## Notes

- The server runs on port 3030 by default
- CORS is enabled for `http://localhost:3000` (frontend)
- Authentication currently accepts any Bearer token (should be enhanced for production)

