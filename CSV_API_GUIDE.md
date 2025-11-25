# CSV-Based Crop Recommendation API Guide

This API uses the uploaded `Agrocrop_DB_1_train.csv` file to provide crop recommendations based on similarity matching.

## Setup

1. **Upload CSV File**
   Place `Agrocrop_DB_1_train.csv` in one of these locations:
   - `backend/data/Agrocrop_DB_1_train.csv` (recommended)
   - `scripts/Agrocrop_DB_1_train.csv`
   - Project root: `Agrocrop_DB_1_train.csv`

2. **CSV Format**
   The CSV should contain these columns:
   - `N`, `P`, `K` (soil nutrients)
   - `temperature`, `humidity`, `ph`, `rainfall` or `updated_rainfall`
   - `States` or `state`
   - `divisions` or `division`
   - `season`
   - `label` (crop name)
   - Monthly rainfall: `jan`, `feb`, `mar`, `apr`, `may`, `jun`, `jul`, `aug`, `sep`, `oct`, `nov`, `dec`

3. **Start Server**
   ```bash
   cd backend
   npm run dev
   ```
   
   The CSV will be automatically loaded and cached on server startup.

## API Endpoint

**POST** `/api/crops/recommend`

**Authentication:** Required (Bearer token)

## Request Formats

### Format 1: Comma-Separated String (Simple)

Send just the values as a comma-separated string:

```
POST /api/crops/recommend
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{
  "values": "80,16,46,25.50405534,81.40297428,6.940236218,43.16564233,Kerala,Kharif"
}
```

Or send the string directly:

```
POST /api/crops/recommend
Content-Type: text/plain
Authorization: Bearer YOUR_TOKEN

80,16,46,25.50405534,81.40297428,6.940236218,43.16564233,Kerala,Kharif
```

**Order:** `N,P,K,temperature,humidity,ph,updated_rainfall,States,season`

**Note:** `States` and `season` are optional. If omitted, defaults to empty string and "Kharif" respectively.

### Format 2: JSON Object (Standard)

```json
{
  "N": 80,
  "P": 16,
  "K": 46,
  "temperature": 25.50405534,
  "humidity": 81.40297428,
  "ph": 6.940236218,
  "updated_rainfall": 43.16564233,
  "States": "Kerala",
  "season": "Kharif"
}
```

## Response Format

```json
{
  "recommendations": [
    {
      "rank": 1,
      "crop_name": "Muskmelon",
      "confidence_score": 0.505,
      "reasoning": "The input NPK, temperature, and pH align most closely with Muskmelon...",
      "csv_evidence": {
        "matching_records": 4,
        "states_found": ["Tamil Nadu", "JammuKashmir", "Bihar", "Karnataka"],
        "avg_npk_in_data": "N=93, P=21, K=53",
        "avg_climate_in_data": "Temp=28.9°C, Humidity=92.3%, Rainfall=23.9mm"
      },
      "suitability_factors": {
        "npk_match": "good",
        "climate_match": "good",
        "rainfall_match": "excellent",
        "regional_success": "high",
        "season_match": "perfect",
        "ph_match": "excellent"
      }
    }
  ],
  "analysis_summary": "Analyzed 1000 records from CSV...",
  "data_statistics": {
    "total_records_analyzed": 1000,
    "matching_state_records": 50,
    "matching_season_records": 30,
    "crops_found_in_data": ["Rice", "Wheat", "Muskmelon", ...]
  }
}
```

## Example cURL Requests

### Simple Format (Comma-Separated)
```bash
curl -X POST http://localhost:3030/api/crops/recommend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"values": "80,16,46,25.50405534,81.40297428,6.940236218,43.16564233,Kerala,Kharif"}'
```

### JSON Format
```bash
curl -X POST http://localhost:3030/api/crops/recommend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "N": 80,
    "P": 16,
    "K": 46,
    "temperature": 25.50405534,
    "humidity": 81.40297428,
    "ph": 6.940236218,
    "updated_rainfall": 43.16564233,
    "States": "Kerala",
    "season": "Kharif"
  }'
```

## Similarity Matching Algorithm

The API uses a similarity scoring system:

1. **State Match**: 25% weight
   - Exact match required

2. **Season Match**: 20% weight
   - Exact match required

3. **NPK Similarity**: 25% weight
   - ±20% tolerance for each nutrient (N, P, K)

4. **Climate Similarity**: 20% weight
   - Temperature: ±5°C tolerance
   - Humidity: ±15% tolerance
   - Rainfall: ±30% tolerance

5. **pH Compatibility**: 10% weight
   - ±0.5 tolerance

**Total Score**: Normalized to 0-1 (confidence_score)

## Notes

- CSV data is loaded once on server startup and cached in memory
- The CSV file is not reloaded unless the server restarts
- To reload CSV data, restart the server
- Recommendations are ranked by confidence score (highest first)
- Top 10 crops are returned

## Troubleshooting

### "CSV file not found"
- Ensure `Agrocrop_DB_1_train.csv` is in one of the expected locations
- Check file name spelling (case-sensitive)

### "CSV data is empty"
- Verify the CSV file has valid data
- Check CSV column names match expected format

### "No matching records found"
- Try without specifying `States` parameter
- Check that your input values are within reasonable ranges
- Verify the CSV contains data for your specified state/season

