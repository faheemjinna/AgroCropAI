const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const CropYield = require('../models/CropYield');
const { loadCSVData, getCachedData, loadTestCSVData } = require('../utils/csvLoader');
const { generateRecommendations } = require('../utils/cropRecommender');
const { GoogleGenerativeAI } = require('@google/generative-ai');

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

// @route   GET /api/crops/test-samples
// @desc    Get all records from Agrocrop_DB_1_test.csv for UI prefill
// @access  Private
router.get('/test-samples', auth, async (req, res) => {
  try {
    const data = await loadTestCSVData();

    if (!data || data.length === 0) {
      return res.status(500).json({
        message: 'Test CSV data is empty. Please ensure Agrocrop_DB_1_test.csv contains valid data.'
      });
    }

    const records = data.map((row, index) => ({
      id: index,
      index,
      N: row.N,
      P: row.P,
      K: row.K,
      temperature: row.temperature,
      humidity: row.humidity,
      ph: row.ph,
      updated_rainfall: row.updated_rainfall,
      States: row.States,
      season: row.season,
      label: row.label,
      divisions: row.divisions,
    }));

    res.json({
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('Get test CSV samples error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/crops/sample-crop-input
// @desc    Get a sample set of input parameters for crop recommendation from CSV (test data)
// @access  Private
router.get('/sample-crop-input', auth, async (req, res) => {
  try {
    let csvData = getCachedData();
    if (!csvData) {
      csvData = await loadCSVData();
    }

    if (!csvData || csvData.length === 0) {
      return res.status(500).json({
        message: 'CSV data is empty. Please ensure Agrocrop_DB_1_train.csv contains valid data.'
      });
    }

    // Use the first record as a deterministic sample
    const sample = csvData[0];

    const sampleInput = {
      N: sample.N,
      P: sample.P,
      K: sample.K,
      temperature: sample.temperature,
      humidity: sample.humidity,
      ph: sample.ph,
      updated_rainfall: sample.updated_rainfall,
      States: sample.States || '',
      season: sample.season || 'Kharif'
    };

    res.json(sampleInput);
  } catch (error) {
    console.error('Get sample crop input error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/crops/sample-yield-prediction
// @desc    Get a sample set of input parameters for yield prediction from MongoDB (test data)
// @access  Private
router.get('/sample-yield-prediction', auth, async (req, res) => {
  try {
    // Get a recent record to base the sample on
    const sample = await CropYield.findOne().sort({ year: -1 }).lean();

    if (!sample) {
      return res.status(404).json({
        message: 'No yield data found in the database. Please import test data first.'
      });
    }

    // Map dataset seasons to UI seasons where possible
    const rawSeason = (sample.season || '').trim().toLowerCase();
    let uiSeason = '';

    if (rawSeason.includes('kharif') || rawSeason.includes('monsoon')) {
      uiSeason = 'summer';
    } else if (rawSeason.includes('rabi') || rawSeason.includes('winter')) {
      uiSeason = 'winter';
    } else if (rawSeason.includes('zaid') || rawSeason.includes('spring')) {
      uiSeason = 'spring';
    } else if (rawSeason.includes('autumn')) {
      uiSeason = 'autumn';
    } else {
      // Fallback
      uiSeason = 'summer';
    }

    const sampleInput = {
      cropName: sample.crop || '',
      season: uiSeason,
      // These fields are not present in the yield DB; keep them empty so the user can adjust
      expectedRainfall: '',
      expectedTemperature: '',
      // Use the user's existing farm size by default; this value is just a sensible example
      farmSize: ''
    };

    res.json(sampleInput);
  } catch (error) {
    console.error('Get sample yield prediction input error:', error);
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
// @desc    Get crop recommendation using CSV-based similarity matching
// @access  Private
// @body    Can accept either:
//          - Individual fields: { N, P, K, temperature, humidity, ph, updated_rainfall, States, season }
//          - Comma-separated string: "N,P,K,temperature,humidity,ph,updated_rainfall,States,season"
router.post('/recommend', auth, async (req, res) => {
  try {
    let inputParams = {};

    // Check if request body is a string (comma-separated values)
    if (typeof req.body === 'string' || (req.body.values && typeof req.body.values === 'string')) {
      const valuesString = typeof req.body === 'string' ? req.body : req.body.values;
      const values = valuesString.split(',').map(v => v.trim());
      
      if (values.length >= 7) {
        inputParams = {
          N: parseFloat(values[0]),
          P: parseFloat(values[1]),
          K: parseFloat(values[2]),
          temperature: parseFloat(values[3]),
          humidity: parseFloat(values[4]),
          ph: parseFloat(values[5]),
          updated_rainfall: parseFloat(values[6]),
          States: values[7] || '',
          season: values[8] || 'Kharif'
        };
      } else {
        return res.status(400).json({ 
          message: 'Invalid format. Expected: N,P,K,temperature,humidity,ph,updated_rainfall,States,season' 
        });
      }
    } else {
      // Standard JSON format
      const { N, P, K, temperature, humidity, ph, updated_rainfall, States, season } = req.body;
      inputParams = {
        N: parseFloat(N),
        P: parseFloat(P),
        K: parseFloat(K),
        temperature: parseFloat(temperature),
        humidity: parseFloat(humidity),
        ph: parseFloat(ph),
        updated_rainfall: parseFloat(updated_rainfall),
        States: States || '',
        season: season || 'Kharif'
      };
    }

    // Validate required fields
    if (isNaN(inputParams.N) || isNaN(inputParams.P) || isNaN(inputParams.K) || 
        isNaN(inputParams.temperature) || isNaN(inputParams.humidity) || 
        isNaN(inputParams.ph) || isNaN(inputParams.updated_rainfall)) {
      return res.status(400).json({ 
        message: 'Missing or invalid required fields: N, P, K, temperature, humidity, ph, updated_rainfall must be valid numbers' 
      });
    }

    // Check if we should use Gemini API or CSV-based matching
    const useGemini = process.env.USE_GEMINI_API === 'true' || process.env.GEMINI_API_KEY;
    
    if (useGemini) {
      // Use Gemini API for analysis
      const geminiApiKey = process.env.GEMINI_API_KEY;
      if (!geminiApiKey) {
        return res.status(500).json({ 
          message: 'Gemini API key not configured. Please add GEMINI_API_KEY to your .env file' 
        });
      }

      // Try to load CSV data for Gemini analysis
      let csvData;
      try {
        csvData = getCachedData();
        if (!csvData) {
          csvData = await loadCSVData();
        }
      } catch (csvError) {
        console.warn('CSV file not found, using Gemini API without CSV data:', csvError.message);
        csvData = null;
      }

      // Initialize Gemini
      const genAI = new GoogleGenerativeAI(geminiApiKey);
      // Use gemini-flash-latest (faster) or gemini-1.5-pro (more capable)
      // Can be configured via GEMINI_MODEL env variable
      const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const model = genAI.getGenerativeModel({ model: modelName });

      // Prepare prompt for Gemini
      const seasonToUse = inputParams.season || 'Kharif';
      const stateInfo = inputParams.States ? `State: ${inputParams.States}\n` : '';
      
      let csvDataSection = '';
      if (csvData && csvData.length > 0) {
        // Filter relevant data first (by state and season if provided)
        let relevantData = csvData;
        if (inputParams.States) {
          relevantData = relevantData.filter(r => 
            r.States && r.States.toLowerCase() === inputParams.States.toLowerCase()
          );
        }
        if (inputParams.season) {
          relevantData = relevantData.filter(r => 
            r.season && r.season.toLowerCase() === inputParams.season.toLowerCase()
          );
        }
        
        // If we have filtered data, use it; otherwise use all data
        const dataToSend = relevantData.length > 0 ? relevantData : csvData;
        
        // Send up to 300 records (increased for better analysis)
        const sampleSize = Math.min(300, dataToSend.length);
        const sampleData = dataToSend.slice(0, sampleSize);
        csvDataSection = `\n\n**Historical Crop Yield Data (from CSV - showing ${sampleSize} of ${dataToSend.length} relevant records from ${csvData.length} total):**\n${JSON.stringify(sampleData, null, 2)}`;
      }

      const prompt = `You are an expert agricultural AI assistant. Analyze crop yield data and provide crop recommendations based on the given soil and climate parameters.

**Input Parameters:**
- N (Nitrogen): ${inputParams.N} kg/ha
- P (Phosphorus): ${inputParams.P} kg/ha
- K (Potassium): ${inputParams.K} kg/ha
- Temperature: ${inputParams.temperature}°C
- Humidity: ${inputParams.humidity}%
- pH: ${inputParams.ph}
- Rainfall: ${inputParams.updated_rainfall}mm
${stateInfo}- Season: ${seasonToUse}
${csvDataSection}

**Task:**
Analyze the historical crop yield data and match it with the input parameters. Provide EXACTLY 10 DISTINCT crop recommendations ranked by suitability (rank 1-10). 

CRITICAL REQUIREMENTS:
- Each crop name MUST appear only ONCE in the recommendations
- Return 10 DIFFERENT crops, not duplicates of the same crop
- If fewer than 10 unique crops exist in the data, return all distinct crops available (even if less than 10)
- Rank by the BEST confidence score for each unique crop
- Do NOT repeat the same crop name multiple times

CONFIDENCE SCORE CALCULATION:
- The confidence_score should reflect YOUR AI assessment of suitability, not just CSV matching
- Even if csv_evidence shows 0 matching_records, provide a confidence score based on:
  * How well the crop's general requirements match the input parameters
  * Agricultural knowledge about crop suitability for the given conditions
  * Similarity to crops that do exist in the CSV data
  * Regional and seasonal appropriateness
- Confidence scores should range meaningfully (e.g., 0.3-0.95), not just 0.01% for no matches
- Higher confidence (0.7+) for crops with strong parameter alignment
- Moderate confidence (0.4-0.7) for crops with partial matches
- Lower confidence (0.2-0.4) for crops with poor matches but still possible

For each crop recommendation, include:
1. rank (1 being most suitable)
2. crop_name
3. confidence_score (0-1 scale) - Based on YOUR AI analysis, not just CSV match count
4. confidence_source (REQUIRED): 
   - "verified" if confidence is based SOLELY on CSV/database matches (matching_records > 0 and strong similarity)
   - "ai_boosted" if confidence is enhanced/boosted by AI analysis beyond CSV matches (includes cases with 0 matching records or when AI knowledge improves the score)
   - Use "verified" when csv_evidence.matching_records > 0 AND the match is strong (high similarity)
   - Use "ai_boosted" when confidence comes from AI agricultural knowledge, even if matching_records > 0 but score is enhanced by AI analysis
5. reasoning (detailed explanation referencing actual CSV data when available, or general agricultural knowledge)
6. csv_evidence (matching records count, states found, average NPK and climate in data - can be 0 if no matches)
7. suitability_factors (npk_match, climate_match, rainfall_match, regional_success, season_match, ph_match)

**Analysis Methodology:**
1. Find similar records in the CSV based on:
   - Same State (or nearby states)
   - Same Season
   - Similar NPK values (±20% tolerance)
   - Similar climate (temperature ±5°C, humidity ±15%, rainfall ±30%)

2. Score similarity for each crop:
   - State match: 25% (if no match, use regional similarity knowledge)
   - Season match: 20% (if no match, assess seasonal appropriateness)
   - NPK similarity: 25% (compare with crop's general NPK requirements)
   - Climate similarity: 20% (compare with crop's optimal climate conditions)
   - pH compatibility: 10% (compare with crop's pH preferences)
   
   IMPORTANT: Even if CSV shows 0 matching records, use your agricultural knowledge to assess:
   - Whether the crop can grow in similar conditions
   - How close the input parameters are to the crop's ideal requirements
   - Regional and seasonal appropriateness based on general knowledge

3. Rank DISTINCT crops and pick the top 10 UNIQUE crops based on overall similarity. Each crop name must appear only once. If there are fewer than 10 unique crops in the data, return all distinct crops available (even if less than 10) and explain in the analysis_summary.

4. Provide reasoning and reference actual CSV evidence for each recommendation.

**Response Format:**
Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
      "recommendations": [
        {
          "rank": 1,
          "crop_name": "Crop Name",
          "confidence_score": 0.85,
          "confidence_source": "verified|ai_boosted",
          "reasoning": "Detailed explanation referencing CSV data...",
          "csv_evidence": {
            "matching_records": 5,
            "states_found": ["State1", "State2"],
            "avg_npk_in_data": "N=25, P=73, K=18",
            "avg_climate_in_data": "Temp=19.46°C, Humidity=20.91%, Rainfall=114.28mm"
          },
          "suitability_factors": {
            "npk_match": "excellent|good|moderate|poor",
            "climate_match": "excellent|good|moderate|poor",
            "rainfall_match": "excellent|good|moderate|poor",
            "regional_success": "high|medium|low",
            "season_match": "perfect|good|moderate|poor",
            "ph_match": "excellent|good|moderate|poor"
          }
        }
        // ... continue with ranks 2, 3, 4, 5, 6, 7, 8, 9, 10
        // IMPORTANT: You MUST include exactly 10 recommendations
      ],
  "analysis_summary": "Analyzed X records from CSV. Found Y crops with matching conditions...",
  "data_statistics": {
    "total_records_analyzed": 1000,
    "matching_state_records": 50,
    "matching_season_records": 30,
    "crops_found_in_data": ["Crop1", "Crop2", ...]
  }
}

Return ONLY the JSON object, no additional text or markdown formatting.`;

      try {
        // Call Gemini API
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let responseText = response.text();

        // Clean up the response
        responseText = responseText.trim();
        if (responseText.startsWith('```json')) {
          responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (responseText.startsWith('```')) {
          responseText = responseText.replace(/```\n?/g, '');
        }

        // Parse JSON response
        let recommendations = JSON.parse(responseText);
        
        // Validate we have recommendations array
        if (!recommendations.recommendations || recommendations.recommendations.length === 0) {
          return res.status(500).json({ 
            message: 'No recommendations received from Gemini API. Please check your input parameters and CSV data.',
            error: 'Empty recommendations array'
          });
        }
        
        // Deduplicate crops - keep only unique crop names, taking the one with highest confidence
        const cropMap = new Map();
        
        recommendations.recommendations.forEach(rec => {
          const cropName = rec.crop_name?.toLowerCase().trim();
          if (!cropName) return;
          
          // Ensure confidence_source exists (fallback to 'ai_boosted' if missing)
          if (!rec.confidence_source) {
            // If has matching records, likely verified; otherwise AI boosted
            rec.confidence_source = (rec.csv_evidence?.matching_records > 0) ? 'verified' : 'ai_boosted';
          }
          
          if (!cropMap.has(cropName)) {
            cropMap.set(cropName, rec);
          } else {
            // If duplicate, keep the one with higher confidence score
            const existing = cropMap.get(cropName);
            if (rec.confidence_score > existing.confidence_score) {
              cropMap.set(cropName, rec);
            }
          }
        });
        
        // Convert back to array and sort by confidence score (descending)
        const uniqueRecommendations = Array.from(cropMap.values())
          .sort((a, b) => b.confidence_score - a.confidence_score);
        
        // Re-rank sequentially (1, 2, 3, ...)
        uniqueRecommendations.forEach((rec, index) => {
          rec.rank = index + 1;
        });
        
        // Update recommendations array with deduplicated results
        recommendations.recommendations = uniqueRecommendations;
        
        // Update analysis summary if we filtered duplicates
        const originalCount = recommendations.recommendations.length;
        const uniqueCount = uniqueRecommendations.length;
        if (originalCount !== uniqueCount) {
          recommendations.analysis_summary = (recommendations.analysis_summary || '') + 
            ` Note: Filtered ${originalCount - uniqueCount} duplicate crop entries. Showing ${uniqueCount} distinct crops.`;
        }
        
        // Log if we have fewer than 10 unique crops
        if (uniqueRecommendations.length < 10) {
          console.log(`Info: Found ${uniqueRecommendations.length} distinct crops (less than 10 requested)`);
          recommendations.analysis_summary = (recommendations.analysis_summary || '') + 
            ` Only ${uniqueRecommendations.length} distinct crops found in the data matching your criteria.`;
        }
        
        return res.json(recommendations);
      } catch (geminiError) {
        console.error('Gemini API error:', geminiError);
        return res.status(500).json({ 
          message: 'Failed to get recommendations from Gemini API', 
          error: geminiError.message
        });
      }
    } else {
      // Use CSV-based similarity matching (original approach)
      let csvData;
      try {
        csvData = getCachedData();
        if (!csvData) {
          csvData = await loadCSVData();
        }
      } catch (csvError) {
        console.error('CSV loading error:', csvError);
        return res.status(500).json({ 
          message: 'Failed to load CSV data. Please ensure Agrocrop_DB_1_train.csv is uploaded to the backend/data directory or project root.',
          error: csvError.message
        });
      }

      if (!csvData || csvData.length === 0) {
        return res.status(500).json({ 
          message: 'CSV data is empty. Please ensure Agrocrop_DB_1_train.csv contains valid data.' 
        });
      }

      // Generate recommendations using similarity matching
      const recommendations = generateRecommendations(inputParams, csvData);
      return res.json(recommendations);
    }
  } catch (error) {
    console.error('Crop recommendation error:', error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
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





