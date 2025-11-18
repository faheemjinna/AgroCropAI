# Crop Yield Data Import Script

This script imports crop yield data from CSV to MongoDB.

## Prerequisites

1. Python 3.7 or higher
2. MongoDB running (local or Atlas)
3. Required Python packages

## Installation

Install required packages:

```bash
pip install -r requirements.txt
```

Or install individually:

```bash
pip install pandas pymongo python-dotenv
```

## Configuration

The script will automatically read the MongoDB connection string from:
- `../backend/.env` file (if python-dotenv is installed)
- Or use default: `mongodb://localhost:27017/agrocropai`

Make sure your `backend/.env` file has:
```
MONGODB_URI=mongodb://localhost:27017/agrocropai
```

For MongoDB Atlas, use:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/agrocropai
```

## Usage

Run the script from the scripts directory:

```bash
cd scripts
python crop_yield_push.py
```

Or from the project root:

```bash
python scripts/crop_yield_push.py
```

## What it does

1. Loads the `crop_yield.csv` file
2. Cleans and validates the data
3. Connects to MongoDB
4. Clears existing crop yield data (optional)
5. Inserts all records into the `cropyields` collection
6. Shows statistics and verification

## CSV Format

The CSV should have the following columns:
- `crop`: Crop name
- `year`: Year (numeric)
- `season`: Season name
- `state`: State name
- `area`: Area in hectares
- `production`: Production quantity
- `fertilizer`: Fertilizer usage
- `pesticide`: Pesticide usage
- `yield`: Yield value

## Notes

- The script will drop the existing `cropyields` collection before inserting new data
- Data is inserted in batches of 1000 for better performance
- Invalid rows (missing required fields) are skipped

