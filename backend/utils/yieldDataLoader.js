const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

let yieldDataCache = null;

/**
 * Load and cache yield data from Agrocrop_DB_2_cleaned.csv
 * @returns {Promise<Array>} Array of yield records
 */
async function loadYieldData() {
  if (yieldDataCache !== null) {
    return yieldDataCache;
  }

  const possiblePaths = [
    path.join(__dirname, '../data/Agrocrop_DB_2_cleaned.csv'),
    path.join(__dirname, '../../backend/data/Agrocrop_DB_2_cleaned.csv'),
    path.join(process.cwd(), 'backend/data/Agrocrop_DB_2_cleaned.csv'),
    path.join(process.cwd(), 'data/Agrocrop_DB_2_cleaned.csv'),
  ];

  let filePath = null;
  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      filePath = possiblePath;
      break;
    }
  }

  if (!filePath) {
    throw new Error('CSV file Agrocrop_DB_2_cleaned.csv not found.');
  }

  return new Promise((resolve, reject) => {
    const results = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        const record = {
          crop: (data.crop || '').trim(),
          year: parseInt(data.year) || null,
          season: (data.season || '').trim(),
          state: (data.state || '').trim(),
          area: parseFloat(data.area) || 0,
          production: parseFloat(data.production) || 0,
          fertilizer: parseFloat(data.fertilizer) || 0,
          pesticide: parseFloat(data.pesticide) || 0,
          yield: parseFloat(data.yield) || 0,
        };
        results.push(record);
      })
      .on('end', () => {
        yieldDataCache = results;
        console.log(`✓ Loaded ${results.length} yield records from CSV: ${filePath}`);
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

/**
 * Get cached yield data
 */
function getCachedYieldData() {
  return yieldDataCache;
}

/**
 * Get yield statistics for a specific crop and state
 */
function getYieldStats(cropName, state) {
  if (!yieldDataCache) return null;
  
  const cropLower = cropName.toLowerCase().trim();
  const stateLower = state.toLowerCase().trim();
  
  const matchingRecords = yieldDataCache.filter(record => {
    const recordCrop = (record.crop || '').toLowerCase().trim();
    const recordState = (record.state || '').toLowerCase().trim();
    return recordCrop.includes(cropLower) && recordState.includes(stateLower);
  });

  if (matchingRecords.length === 0) return null;

  const yields = matchingRecords.map(r => r.yield).filter(y => y > 0);
  const fertilizers = matchingRecords.map(r => r.fertilizer).filter(f => f > 0);
  const pesticides = matchingRecords.map(r => r.pesticide).filter(p => p > 0);

  return {
    recordCount: matchingRecords.length,
    averageYield: yields.length > 0 ? yields.reduce((a, b) => a + b, 0) / yields.length : 0,
    minYield: yields.length > 0 ? Math.min(...yields) : 0,
    maxYield: yields.length > 0 ? Math.max(...yields) : 0,
    medianYield: yields.length > 0 ? yields.sort((a, b) => a - b)[Math.floor(yields.length / 2)] : 0,
    stdDevYield: yields.length > 0 ? calculateStdDev(yields) : 0,
    averageFertilizer: fertilizers.length > 0 ? fertilizers.reduce((a, b) => a + b, 0) / fertilizers.length : 0,
    averagePesticide: pesticides.length > 0 ? pesticides.reduce((a, b) => a + b, 0) / pesticides.length : 0,
    records: matchingRecords,
  };
}

function calculateStdDev(values) {
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

module.exports = {
  loadYieldData,
  getCachedYieldData,
  getYieldStats,
};

