# Gemini API Setup Guide

This guide will help you set up the Gemini API for crop recommendations.

## Step 1: Get Your Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey) or [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new API key for Gemini API
3. Copy your API key

## Step 2: Configure the Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Copy the environment example file if you haven't already:
   ```bash
   cp env.example .env
   ```

3. Open `.env` file and add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. Save the file

## Step 3: Verify Installation

Make sure the `@google/generative-ai` package is installed:
```bash
cd backend
npm install @google/generative-ai
```

## Step 4: Test the API

1. Start the backend server:
   ```bash
   npm run dev
   ```

2. The API endpoint is available at:
   ```
   POST /api/crops/recommend
   ```

3. Required parameters:
   - `N` (Number): Nitrogen value
   - `P` (Number): Phosphorus value
   - `K` (Number): Potassium value
   - `temperature` (Number): Temperature in °C
   - `humidity` (Number): Humidity percentage
   - `ph` (Number): pH level (0-14)
   - `updated_rainfall` (Number): Rainfall in mm
   - `States` (String): State name (must match a state in your database)
   - `season` (String, optional): Season (default: "Kharif")

## Example API Request

```bash
curl -X POST http://localhost:3030/api/crops/recommend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "N": 28,
    "P": 80,
    "K": 17,
    "temperature": 19.46,
    "humidity": 18.67,
    "ph": 6.5,
    "updated_rainfall": 114.06,
    "States": "Kerala",
    "season": "Kharif"
  }'
```

## Response Format

The API returns a JSON object with:
- `recommendations`: Array of crop recommendations ranked by confidence
- `analysis_summary`: Summary of the analysis
- `data_statistics`: Statistics about the data analyzed

Each recommendation includes:
- `rank`: Ranking (1 = most suitable)
- `crop_name`: Name of the crop
- `confidence_score`: Confidence score (0-1)
- `reasoning`: Detailed explanation
- `csv_evidence`: Evidence from CSV data
- `suitability_factors`: Various suitability factors

## Troubleshooting

### Error: "Gemini API key not configured"
- Make sure you've added `GEMINI_API_KEY` to your `.env` file
- Restart the backend server after adding the key

### Error: "Failed to parse AI response"
- The Gemini API might be returning a response in an unexpected format
- Check the server logs for the raw response
- Make sure your API key has access to Gemini Pro model

### Error: "No crop data found for state"
- Make sure you've imported crop yield data into MongoDB
- The state name must match exactly (case-sensitive)
- Run the crop yield import script: `python scripts/crop_yield_push.py`

## Notes

- The API uses the `gemini-flash-latest` model (faster and cost-effective)
- Alternative models available: `gemini-1.5-pro` (more capable but slower)
- The API analyzes historical crop yield data from CSV or MongoDB
- Recommendations are based on matching NPK values, climate conditions, and regional success
- Season matching significantly affects confidence scores

