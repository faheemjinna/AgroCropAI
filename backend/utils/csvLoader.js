const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

// Training CSV cache (Agrocrop_DB_1_train.csv)
let csvDataCache = null;
let csvFilePath = null;

// Test CSV cache (Agrocrop_DB_1_test.csv)
let testCsvDataCache = null;
let testCsvFilePath = null;

/**
 * Common CSV parsing logic
 */
function parseCsvRecord(data) {
  return {
    N: parseFloat(data.N) || 0,
    P: parseFloat(data.P) || 0,
    K: parseFloat(data.K) || 0,
    temperature: parseFloat(data.temperature) || 0,
    humidity: parseFloat(data.humidity) || 0,
    ph: parseFloat(data.ph) || 0,
    rainfall: parseFloat(data.rainfall) || 0,
    updated_rainfall: parseFloat(data.updated_rainfall) || parseFloat(data.rainfall) || 0,
    States: (data.States || data.state || '').trim(),
    divisions: (data.divisions || data.division || '').trim(),
    season: (data.season || '').trim(),
    label: (data.label || data.crop || '').trim(),
    // Monthly rainfall (handle both jan and jan_rainfall formats)
    jan: parseFloat(data.jan_rainfall || data.jan) || 0,
    feb: parseFloat(data.feb_rainfall || data.feb) || 0,
    mar: parseFloat(data.mar_rainfall || data.mar) || 0,
    apr: parseFloat(data.apr_rainfall || data.apr) || 0,
    may: parseFloat(data.may_rainfall || data.may) || 0,
    jun: parseFloat(data.jun_rainfall || data.jun) || 0,
    jul: parseFloat(data.jul_rainfall || data.jul) || 0,
    aug: parseFloat(data.aug_rainfall || data.aug) || 0,
    sep: parseFloat(data.sep_rainfall || data.sep) || 0,
    oct: parseFloat(data.oct_rainfall || data.oct) || 0,
    nov: parseFloat(data.nov_rainfall || data.nov) || 0,
    dec: parseFloat(data.dec_rainfall || data.dec) || 0,
  };
}

/**
 * Load and cache CSV data from Agrocrop_DB_1_train.csv
 * @param {string} filePath - Path to the CSV file
 * @returns {Promise<Array>} Array of CSV records
 */
async function loadCSVData(filePath = null) {
  // If data is already cached, return it
  if (csvDataCache !== null) {
    return csvDataCache;
  }

  // Determine CSV file path
  if (!filePath) {
    // Try multiple possible locations
    const possiblePaths = [
      path.join(__dirname, '../../Agrocrop_DB_1_train.csv'),
      path.join(__dirname, '../../scripts/Agrocrop_DB_1_train.csv'),
      path.join(__dirname, '../../backend/data/Agrocrop_DB_1_train.csv'),
      path.join(process.cwd(), 'Agrocrop_DB_1_train.csv'),
      path.join(process.cwd(), 'scripts/Agrocrop_DB_1_train.csv'),
      path.join(process.cwd(), 'backend/data/Agrocrop_DB_1_train.csv'),
    ];

    for (const possiblePath of possiblePaths) {
      if (fs.existsSync(possiblePath)) {
        filePath = possiblePath;
        break;
      }
    }

    if (!filePath) {
      throw new Error('CSV file Agrocrop_DB_1_train.csv not found. Please ensure the file is uploaded.');
    }
  }

  csvFilePath = filePath;

  return new Promise((resolve, reject) => {
    const results = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        const record = parseCsvRecord(data);
        results.push(record);
      })
      .on('end', () => {
        csvDataCache = results;
        console.log(`✓ Loaded ${results.length} records from CSV: ${filePath}`);
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

/**
 * Load and cache CSV data from Agrocrop_DB_1_test.csv
 * Used for UI test data selection (does not affect training cache)
 * @returns {Promise<Array>} Array of CSV records
 */
async function loadTestCSVData() {
  if (testCsvDataCache !== null) {
    return testCsvDataCache;
  }

  let filePath = null;
  const possiblePaths = [
    path.join(__dirname, '../../Agrocrop_DB_1_test.csv'),
    path.join(__dirname, '../../scripts/Agrocrop_DB_1_test.csv'),
    path.join(__dirname, '../../backend/data/Agrocrop_DB_1_test.csv'),
    path.join(process.cwd(), 'Agrocrop_DB_1_test.csv'),
    path.join(process.cwd(), 'scripts/Agrocrop_DB_1_test.csv'),
    path.join(process.cwd(), 'backend/data/Agrocrop_DB_1_test.csv'),
  ];

  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      filePath = possiblePath;
      break;
    }
  }

  if (!filePath) {
    throw new Error('CSV file Agrocrop_DB_1_test.csv not found. Please ensure the file is uploaded.');
  }

  testCsvFilePath = filePath;

  return new Promise((resolve, reject) => {
    const results = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        const record = parseCsvRecord(data);
        results.push(record);
      })
      .on('end', () => {
        testCsvDataCache = results;
        console.log(`✓ Loaded ${results.length} records from TEST CSV: ${filePath}`);
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

/**
 * Get cached CSV data
 * @returns {Array|null} Cached CSV data or null if not loaded
 */
function getCachedData() {
  return csvDataCache;
}

/**
 * Get cached TEST CSV data
 * @returns {Array|null} Cached CSV data or null if not loaded
 */
function getCachedTestData() {
  return testCsvDataCache;
}

/**
 * Clear the cache (useful for reloading CSV)
 */
function clearCache() {
  csvDataCache = null;
  csvFilePath = null;
}

/**
 * Clear the TEST CSV cache
 */
function clearTestCache() {
  testCsvDataCache = null;
  testCsvFilePath = null;
}

/**
 * Get the CSV file path
 * @returns {string|null} Path to CSV file or null
 */
function getCSVFilePath() {
  return csvFilePath;
}

/**
 * Get the TEST CSV file path
 * @returns {string|null} Path to TEST CSV file or null
 */
function getTestCSVFilePath() {
  return testCsvFilePath;
}

module.exports = {
  loadCSVData,
  getCachedData,
  clearCache,
  getCSVFilePath,
  loadTestCSVData,
  getCachedTestData,
  clearTestCache,
  getTestCSVFilePath,
};

