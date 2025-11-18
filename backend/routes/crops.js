const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const CropYield = require('../models/CropYield');

// @route   GET /api/crops/states
// @desc    Get all available states
// @access  Private
router.get('/states', auth, async (req, res) => {
  try {
    const states = await CropYield.distinct('state');
    res.json({ 
      states: states.sort(),
      count: states.length 
    });
  } catch (error) {
    console.error('Get states error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/crops/crops
// @desc    Get all available crops
// @access  Private
router.get('/crops', auth, async (req, res) => {
  try {
    const crops = await CropYield.distinct('crop');
    res.json({ 
      crops: crops.sort(),
      count: crops.length 
    });
  } catch (error) {
    console.error('Get crops error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/crops/yield-data
// @desc    Get yield data with predictions for a specific crop and state
// @access  Private
router.get('/yield-data', auth, async (req, res) => {
  try {
    const { crop, state, season, fromYear, toYear, predictYears = 5 } = req.query;

    if (!crop || !state) {
      return res.status(400).json({ 
        message: 'Crop and state are required' 
      });
    }

    // Build query
    const query = { crop, state };
    if (season) {
      query.season = season.trim();
    }

    // Get historical data
    const historicalData = await CropYield.find(query)
      .sort({ year: 1 })
      .select('year season area production fertilizer pesticide yield')
      .lean();

    if (historicalData.length === 0) {
      return res.status(404).json({ 
        message: 'No data found for the specified crop and state' 
      });
    }

    // Filter by year range if provided
    let filteredData = historicalData;
    if (fromYear) {
      filteredData = filteredData.filter(d => d.year >= parseInt(fromYear));
    }
    if (toYear) {
      filteredData = filteredData.filter(d => d.year <= parseInt(toYear));
    }

    // Calculate predictions using linear regression
    const predictions = calculatePredictions(filteredData, parseInt(predictYears) || 5);

    // Prepare response
    const response = {
      crop,
      state,
      season: season || 'All Seasons',
      historical: filteredData.map(d => ({
        year: d.year,
        season: d.season,
        area: d.area,
        production: d.production,
        fertilizer: d.fertilizer,
        pesticide: d.pesticide,
        yield: d.yield
      })),
      predictions: predictions,
      statistics: {
        totalRecords: filteredData.length,
        yearRange: {
          from: Math.min(...filteredData.map(d => d.year)),
          to: Math.max(...filteredData.map(d => d.year))
        },
        averageYield: filteredData.reduce((sum, d) => sum + d.yield, 0) / filteredData.length,
        maxYield: Math.max(...filteredData.map(d => d.yield)),
        minYield: Math.min(...filteredData.map(d => d.yield))
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Get yield data error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Helper function to calculate predictions using linear regression
function calculatePredictions(historicalData, yearsToPredict) {
  if (historicalData.length < 2) {
    return [];
  }

  // Extract years and yields
  const years = historicalData.map(d => d.year);
  const yields = historicalData.map(d => d.yield);

  // Calculate linear regression
  const n = years.length;
  const sumX = years.reduce((a, b) => a + b, 0);
  const sumY = yields.reduce((a, b) => a + b, 0);
  const sumXY = years.reduce((sum, year, i) => sum + year * yields[i], 0);
  const sumX2 = years.reduce((sum, year) => sum + year * year, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Generate predictions
  const lastYear = Math.max(...years);
  const predictions = [];

  for (let i = 1; i <= yearsToPredict; i++) {
    const futureYear = lastYear + i;
    const predictedYield = slope * futureYear + intercept;
    
    // Ensure prediction is not negative
    const safeYield = Math.max(0, predictedYield);
    
    predictions.push({
      year: futureYear,
      yield: parseFloat(safeYield.toFixed(2)),
      confidence: calculateConfidence(historicalData, i)
    });
  }

  return predictions;
}

// Helper function to calculate confidence based on data variance
function calculateConfidence(historicalData, yearsAhead) {
  if (historicalData.length < 2) return 50;

  const yields = historicalData.map(d => d.yield);
  const mean = yields.reduce((a, b) => a + b, 0) / yields.length;
  const variance = yields.reduce((sum, y) => sum + Math.pow(y - mean, 2), 0) / yields.length;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = stdDev / mean;

  // Base confidence decreases with years ahead and data variance
  let confidence = 100 - (coefficientOfVariation * 50) - (yearsAhead * 5);
  confidence = Math.max(60, Math.min(95, confidence)); // Clamp between 60-95%

  return parseFloat(confidence.toFixed(1));
}

// @route   POST /api/crops/recommend
// @desc    Get crop recommendation (placeholder for LLM integration)
// @access  Private
router.post('/recommend', auth, async (req, res) => {
  try {
    // TODO: Integrate with LLM for crop recommendation
    // This will use user's location, farm details, and other parameters
    
    const { location, farmDetails, preferences } = req.body;
    
    // Placeholder response
    res.json({
      message: 'Crop recommendation endpoint - LLM integration pending',
      recommendations: []
    });
  } catch (error) {
    console.error('Crop recommendation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/crops/predict-yield
// @desc    Predict crop yield (placeholder for LLM integration)
// @access  Private
router.post('/predict-yield', auth, async (req, res) => {
  try {
    // TODO: Integrate with LLM for yield prediction
    const { cropType, location, farmDetails, weatherData } = req.body;
    
    // Placeholder response
    res.json({
      message: 'Yield prediction endpoint - LLM integration pending',
      prediction: null
    });
  } catch (error) {
    console.error('Yield prediction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;





