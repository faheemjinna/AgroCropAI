#!/usr/bin/env python3
"""
Script to import crop yield data from CSV to MongoDB
Usage: python crop_yield_push.py
"""

import pandas as pd
from pymongo import MongoClient
import os
import sys

# Try to load environment variables if python-dotenv is available
MONGODB_URI = 'mongodb://localhost:27017/agrocropai'  # Default

try:
    from dotenv import load_dotenv
    env_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
    if os.path.exists(env_path):
        load_dotenv(dotenv_path=env_path)
        MONGODB_URI = os.getenv('MONGODB_URI', MONGODB_URI)
    else:
        # Try to read .env file manually if dotenv fails
        try:
            with open(env_path, 'r') as f:
                for line in f:
                    if line.startswith('MONGODB_URI='):
                        MONGODB_URI = line.split('=', 1)[1].strip()
                        break
        except:
            pass
except ImportError:
    # Try to read .env file manually
    env_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
    try:
        if os.path.exists(env_path):
            with open(env_path, 'r') as f:
                for line in f:
                    if line.startswith('MONGODB_URI='):
                        MONGODB_URI = line.split('=', 1)[1].strip()
                        break
    except:
        print("Note: Using default MongoDB URI. Install python-dotenv for automatic .env loading.")

# Get CSV file path
script_dir = os.path.dirname(os.path.abspath(__file__))
csv_path = os.path.join(script_dir, 'crop_yield.csv')

print("=" * 60)
print("Crop Yield Data Import Script")
print("=" * 60)
print(f"MongoDB URI: {MONGODB_URI}")
print(f"CSV File: {csv_path}")
print("=" * 60)

# Check if CSV file exists
if not os.path.exists(csv_path):
    print(f"ERROR: CSV file not found at {csv_path}")
    sys.exit(1)

try:
    # Load CSV file
    print("\n[1/4] Loading CSV file...")
    df = pd.read_csv(csv_path)
    print(f"✓ Loaded {len(df)} rows from CSV")
    
    # Clean and prepare data
    print("\n[2/4] Cleaning and preparing data...")
    
    # Remove any rows with missing essential data
    df = df.dropna(subset=['crop', 'year', 'state', 'area', 'production', 'yield'])
    
    # Clean up string fields (remove extra whitespace)
    if 'crop' in df.columns:
        df['crop'] = df['crop'].str.strip()
    if 'season' in df.columns:
        df['season'] = df['season'].str.strip()
    if 'state' in df.columns:
        df['state'] = df['state'].str.strip()
    
    # Convert numeric columns, handling any string values
    # Note: 'yield' is a reserved keyword, so we access it via bracket notation
    numeric_columns = ['year', 'area', 'production', 'fertilizer', 'pesticide']
    for col in numeric_columns:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
    
    # Handle 'yield' column separately (reserved keyword)
    if 'yield' in df.columns:
        df['yield'] = pd.to_numeric(df['yield'], errors='coerce')
    
    # Remove rows where conversion failed
    required_cols = ['year', 'area', 'production']
    if 'yield' in df.columns:
        required_cols.append('yield')
    df = df.dropna(subset=required_cols)
    
    print(f"✓ Prepared {len(df)} valid rows")
    
    # Connect to MongoDB
    print("\n[3/4] Connecting to MongoDB...")
    client = MongoClient(MONGODB_URI)
    
    # Extract database name from URI
    # Handle both formats: mongodb://host:port/dbname and mongodb+srv://...
    if '/' in MONGODB_URI:
        db_name = MONGODB_URI.rsplit('/', 1)[-1].split('?')[0]
        if not db_name or db_name == MONGODB_URI:
            # If no database name in URI, use default
            db_name = 'agrocropai'
    else:
        db_name = 'agrocropai'
    
    db = client[db_name]
    collection = db["cropyields"]  # MongoDB collection name (plural)
    
    print(f"✓ Connected to database: {db_name}")
    print(f"✓ Using collection: cropyields")
    
    # Clear existing data (optional - comment out if you want to keep existing data)
    print("\n[4/4] Importing data...")
    existing_count = collection.count_documents({})
    if existing_count > 0:
        print(f"⚠ Found {existing_count} existing documents. Clearing collection...")
        collection.drop()
        print("✓ Collection cleared")
    
    # Convert DataFrame to list of dictionaries
    records = df.to_dict('records')
    
    # Prepare documents for insertion
    documents = []
    for record in records:
        # Handle 'yield' column (reserved keyword in Python, so access via bracket notation)
        yield_value = record.get('yield', 0)
        if pd.isna(yield_value):
            yield_value = 0
        
        doc = {
            'crop': str(record.get('crop', '')).strip(),
            'year': int(record.get('year', 0)),
            'season': str(record.get('season', '')).strip(),
            'state': str(record.get('state', '')).strip(),
            'area': float(record.get('area', 0)),
            'production': float(record.get('production', 0)),
            'fertilizer': float(record.get('fertilizer', 0)) if pd.notna(record.get('fertilizer')) else 0,
            'pesticide': float(record.get('pesticide', 0)) if pd.notna(record.get('pesticide')) else 0,
            'yield': float(yield_value)
        }
        documents.append(doc)
    
    # Insert in batches for better performance
    batch_size = 1000
    total_inserted = 0
    
    for i in range(0, len(documents), batch_size):
        batch = documents[i:i + batch_size]
        result = collection.insert_many(batch)
        total_inserted += len(result.inserted_ids)
        print(f"  Inserted batch {i//batch_size + 1}: {len(batch)} documents (Total: {total_inserted}/{len(documents)})")
    
    print("\n" + "=" * 60)
    print("✓ SUCCESS!")
    print(f"✓ Total documents inserted: {total_inserted}")
    print(f"✓ Collection: {db_name}.cropyields")
    print("=" * 60)
    
    # Verify insertion
    final_count = collection.count_documents({})
    print(f"\nVerification: Collection now contains {final_count} documents")
    
    # Show sample statistics
    print("\nSample Statistics:")
    unique_crops = collection.distinct('crop')
    unique_years = sorted(collection.distinct('year'))
    unique_states = collection.distinct('state')
    
    print(f"  Unique crops: {len(unique_crops)}")
    if unique_years:
        print(f"  Year range: {min(unique_years)} - {max(unique_years)}")
    print(f"  Unique states: {len(unique_states)}")
    print(f"  Sample crops: {', '.join(unique_crops[:5])}...")
    
    client.close()
    print("\n✓ Connection closed")
    
except Exception as e:
    print(f"\n✗ ERROR: {str(e)}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
