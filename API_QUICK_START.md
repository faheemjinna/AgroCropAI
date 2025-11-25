# Quick Start: CSV-Based Crop Recommendation API

## Upload CSV File

Place `Agrocrop_DB_1_train.csv` in:
```
backend/data/Agrocrop_DB_1_train.csv
```

## API Usage

### Simple Format (Comma-Separated Values)

```bash
POST /api/crops/recommend
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "values": "80,16,46,25.50405534,81.40297428,6.940236218,43.16564233,Kerala,Kharif"
}
```

**Format:** `N,P,K,temperature,humidity,ph,updated_rainfall,States,season`

**Example:**
```json
{
  "values": "80,16,46,25.50405534,81.40297428,6.940236218,43.16564233"
}
```
(States and season are optional - defaults to empty and "Kharif")

### JSON Format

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

## Response

Returns top 10 crop recommendations with:
- Rank and confidence score
- Detailed reasoning
- CSV evidence (matching records, averages)
- Suitability factors (NPK match, climate match, etc.)

## Test with cURL

```bash
curl -X POST http://localhost:3030/api/crops/recommend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"values": "80,16,46,25.50405534,81.40297428,6.940236218,43.16564233"}'
```

## Notes

- CSV is loaded once on server startup
- Data is cached in memory for fast access
- No need to upload CSV for each request
- Restart server to reload CSV

