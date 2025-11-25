const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const CropYield = require('../models/CropYield');
const { loadCSVData, getCachedData } = require('../utils/csvLoader');
const { generateRecommendations } = require('../utils/cropRecommender');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { loadYieldData, getYieldStats } = require('../utils/yieldDataLoader');

// @route   GET /api/crops/csv-data
// @desc    Get CSV data for prefilling forms
// @access  Private
router.get('/csv-data', auth, async (req, res) => {
  try {
    const { limit = 100, offset = 0, state, season, crop } = req.query;
    
    // Load CSV data
    let csvData = getCachedData();
    if (!csvData) {
      csvData = await loadCSVData();
    }

    // Apply filters
    let filteredData = csvData;
    if (state) {
      filteredData = filteredData.filter(r => 
        r.States && r.States.toLowerCase().includes(state.toLowerCase())
      );
    }
    if (season) {
      filteredData = filteredData.filter(r => 
        r.season && r.season.toLowerCase() === season.toLowerCase()
      );
    }
    if (crop) {
      filteredData = filteredData.filter(r => 
        r.label && r.label.toLowerCase().includes(crop.toLowerCase())
      );
    }

    // Paginate
    const startIndex = parseInt(offset);
    const endIndex = startIndex + parseInt(limit);
    const paginatedData = filteredData.slice(startIndex, endIndex);

    res.json({
      data: paginatedData,
      total: filteredData.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: endIndex < filteredData.length
    });
  } catch (error) {
    console.error('Get CSV data error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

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

// @route   POST /api/crops/analyze-yield
// @desc    Comprehensive yield analysis with enhanced rankings
// @access  Private
router.post('/analyze-yield', auth, async (req, res) => {
  try {
    const { recommendations, inputParams } = req.body;

    if (!recommendations || !recommendations.recommendations || !inputParams) {
      return res.status(400).json({ 
        message: 'Missing required data: recommendations and inputParams are required' 
      });
    }

    // Load yield data
    let yieldData = null;
    try {
      yieldData = await loadYieldData();
    } catch (error) {
      console.error('Error loading yield data:', error);
      // Continue without yield data if file not found
    }

    const { N, P, K, temperature, humidity, ph, updated_rainfall, States, season } = inputParams;
    const inputN = parseFloat(N) || 0;
    const inputP = parseFloat(P) || 0;
    const inputK = parseFloat(K) || 0;
    const inputTemp = parseFloat(temperature) || 0;
    const inputHumidity = parseFloat(humidity) || 0;
    const inputPh = parseFloat(ph) || 0;
    const inputRainfall = parseFloat(updated_rainfall) || 0;
    const inputState = States || '';
    const inputSeason = season || '';

    // Get CSV data for crop-specific NPK requirements
    let csvData = null;
    try {
      csvData = getCachedData();
      if (!csvData) {
        csvData = await loadCSVData();
      }
    } catch (error) {
      console.error('Error loading CSV for NPK requirements:', error);
    }

    // Function to get crop-specific NPK requirements
    const getCropNPKRequirements = (cropName, csvData) => {
      if (!csvData || !cropName) {
        return { n: 60, p: 40, k: 30 }; // Default values
      }

      const cropLower = cropName.toLowerCase().trim();
      const matchingRecords = csvData.filter(record => {
        const recordCrop = (record.label || '').toLowerCase().trim();
        return recordCrop.includes(cropLower) || cropLower.includes(recordCrop);
      });

      if (matchingRecords.length > 0) {
        // Calculate average NPK from CSV data for this crop
        const nValues = matchingRecords.map(r => r.N).filter(n => n > 0);
        const pValues = matchingRecords.map(r => r.P).filter(p => p > 0);
        const kValues = matchingRecords.map(r => r.K).filter(k => k > 0);

        const avgN = nValues.length > 0 ? nValues.reduce((a, b) => a + b, 0) / nValues.length : 60;
        const avgP = pValues.length > 0 ? pValues.reduce((a, b) => a + b, 0) / pValues.length : 40;
        const avgK = kValues.length > 0 ? kValues.reduce((a, b) => a + b, 0) / kValues.length : 30;

        // Use 120% of average as optimal target (to account for growth needs)
        return {
          n: Math.max(40, Math.round(avgN * 1.2)),
          p: Math.max(20, Math.round(avgP * 1.2)),
          k: Math.max(20, Math.round(avgK * 1.2))
        };
      }

      // Crop-specific defaults based on crop type
      // Reuse cropLower already defined above
      if (cropLower.includes('coconut')) return { n: 50, p: 30, k: 120 };
      if (cropLower.includes('mango')) return { n: 100, p: 50, k: 80 };
      if (cropLower.includes('coffee')) return { n: 120, p: 40, k: 60 };
      if (cropLower.includes('pepper')) return { n: 80, p: 50, k: 100 };
      if (cropLower.includes('cashew')) return { n: 70, p: 35, k: 50 };
      if (cropLower.includes('rubber')) return { n: 100, p: 50, k: 80 };
      if (cropLower.includes('arecanut')) return { n: 60, p: 40, k: 100 };
      if (cropLower.includes('banana')) return { n: 150, p: 60, k: 200 };
      if (cropLower.includes('rice')) return { n: 120, p: 60, k: 60 };
      if (cropLower.includes('wheat')) return { n: 100, p: 50, k: 50 };
      if (cropLower.includes('cotton')) return { n: 100, p: 50, k: 50 };
      if (cropLower.includes('sugarcane')) return { n: 200, p: 80, k: 100 };
      
      return { n: 60, p: 40, k: 30 }; // Default
    };

    // Function to get crop-specific time to harvest
    const getCropTimeToHarvest = (cropName, season) => {
      const cropLower = cropName.toLowerCase();
      
      if (season === 'Perennial') {
        if (cropLower.includes('coconut')) return '5-7 years';
        if (cropLower.includes('mango')) return '4-6 years';
        if (cropLower.includes('coffee')) return '3-4 years';
        if (cropLower.includes('pepper')) return '2-3 years';
        if (cropLower.includes('cashew')) return '3-5 years';
        if (cropLower.includes('rubber')) return '6-7 years';
        if (cropLower.includes('arecanut')) return '4-5 years';
        return '3-5 years';
      } else {
        if (cropLower.includes('rice')) return '3-4 months';
        if (cropLower.includes('wheat')) return '3-4 months';
        if (cropLower.includes('cotton')) return '5-6 months';
        if (cropLower.includes('sugarcane')) return '10-12 months';
        if (cropLower.includes('banana')) return '9-12 months';
        return '6-12 months';
      }
    };

    // Analyze each crop
    const enhancedRecommendations = recommendations.recommendations.map((crop, originalIndex) => {
      const cropName = crop.crop_name || '';
      
      // Get crop-specific NPK requirements
      const cropNPK = getCropNPKRequirements(cropName, csvData);
      const targetN = cropNPK.n;
      const targetP = cropNPK.p;
      const targetK = cropNPK.k;
      
      // Get yield statistics from CSV
      let yieldStats = null;
      if (yieldData && inputState) {
        yieldStats = getYieldStats(cropName, inputState);
      }

      // Calculate yield potential based on NPK deficiencies (crop-specific)
      const pDeficiency = Math.max(0, targetP - inputP);
      const nDeficiency = Math.max(0, targetN - inputN);
      const kDeficiency = Math.max(0, targetK - inputK);
      const kAdequacy = inputK >= targetK * 0.7 ? 1 : inputK / (targetK * 0.7);

      // Yield reduction factors (crop-specific based on target requirements)
      const pReduction = Math.min(0.7, (pDeficiency / targetP) * 0.7); // Up to 70% reduction based on % deficiency
      const nReduction = Math.min(0.5, (nDeficiency / targetN) * 0.5); // Up to 50% reduction based on % deficiency
      const kReduction = Math.min(0.3, (kDeficiency / targetK) * 0.3); // Up to 30% reduction for K deficiency
      const humidityRisk = inputHumidity > 85 ? 0.15 : 0; // Disease risk
      const rainfallRisk = inputRainfall > 200 ? 0.1 : 0; // Waterlogging risk

      // Base yield from CSV or estimate
      let baseYield = 0;
      let yieldUnit = 'tons/hectare/year';
      
      if (yieldStats && yieldStats.averageYield > 0) {
        baseYield = yieldStats.averageYield;
      } else {
        // Estimate based on crop type (perennial crops)
        const cropLower = cropName.toLowerCase();
        if (cropLower.includes('coconut')) baseYield = 80; // nuts per tree/year
        else if (cropLower.includes('mango')) baseYield = 8; // tons/ha/year
        else if (cropLower.includes('coffee')) baseYield = 1.5; // tons/ha/year
        else if (cropLower.includes('pepper')) baseYield = 2; // tons/ha/year
        else if (cropLower.includes('cashew')) baseYield = 1.2; // tons/ha/year
        else if (cropLower.includes('rubber')) baseYield = 1.5; // tons/ha/year
        else if (cropLower.includes('arecanut')) baseYield = 2.5; // tons/ha/year
        else baseYield = 2; // Default estimate
      }

      // Calculate realistic yield ranges
      const lowYield = baseYield * (1 - pReduction - nReduction - kReduction - humidityRisk - rainfallRisk);
      const highYield = baseYield * (1 - humidityRisk - rainfallRisk * 0.5); // With fertilizer amendment

      // Crop-specific fertilizer requirements
      const pRequired = Math.max(0, targetP - inputP);
      const nRequired = Math.max(0, targetN - inputN);
      const kRequired = Math.max(0, targetK - inputK);

      // Estimated fertilizer costs (INR per hectare) - prices vary by nutrient
      // Urea (N): ~30 INR/kg, DAP (P): ~50 INR/kg, MOP (K): ~40 INR/kg
      const pCost = pRequired * 50; // DAP or SSP
      const nCost = nRequired * 30; // Urea
      const kCost = kRequired * 40; // MOP (Muriate of Potash)
      const totalFertilizerCost = pCost + nCost + kCost;

      // Get crop-specific time to harvest
      const timeToHarvest = getCropTimeToHarvest(cropName, inputSeason);

      // Calculate comprehensive score
      const dataEvidenceWeight = yieldStats ? Math.min(0.3, 0.1 + (yieldStats.recordCount * 0.02)) : 0.05;
      const npkMatchWeight = 0.25;
      const climateMatchWeight = 0.20;
      const yieldPotentialWeight = 0.15;
      const regionalSuccessWeight = 0.10;

      // NPK Match Score (crop-specific)
      const npkScore = Math.max(0, 1 - (pReduction * 0.4 + nReduction * 0.4 + kReduction * 0.2));

      // Climate Match Score (from original recommendation)
      const climateScore = crop.suitability_factors?.climate_match === 'excellent' ? 0.9 :
                          crop.suitability_factors?.climate_match === 'good' ? 0.7 :
                          crop.suitability_factors?.climate_match === 'moderate' ? 0.5 : 0.3;

      // Yield Potential Score
      const yieldScore = Math.min(1, (lowYield + highYield) / (2 * Math.max(baseYield, 1)));

      // Regional Success Score
      const regionalScore = yieldStats ? Math.min(1, yieldStats.recordCount / 10) : 0.5;

      // Final Score
      const finalScore = 
        (dataEvidenceWeight * (yieldStats ? 0.8 : 0.3)) +
        (npkMatchWeight * npkScore) +
        (climateMatchWeight * climateScore) +
        (yieldPotentialWeight * yieldScore) +
        (regionalSuccessWeight * regionalScore);

      // Determine suitability levels
      const getSuitabilityLevel = (score) => {
        if (score >= 0.8) return 'excellent';
        if (score >= 0.6) return 'good';
        if (score >= 0.4) return 'moderate';
        return 'poor';
      };

      return {
        ...crop,
        originalRank: originalIndex + 1,
        finalConfidenceScore: Math.round(finalScore * 1000) / 1000,
        yieldAnalysis: {
          expectedYieldRange: {
            low: Math.round(lowYield * 100) / 100,
            high: Math.round(highYield * 100) / 100,
            unit: yieldUnit,
            lowScenario: `Under current soil conditions (P=${inputP}): ${Math.round(lowYield * 100) / 100} ${yieldUnit}`,
            highScenario: `With P amendment to optimal levels: ${Math.round(highYield * 100) / 100} ${yieldUnit}`
          },
          yieldLimitingFactors: [
            inputP < targetP * 0.5 ? `Severe P deficiency (requires ${Math.round(pRequired)} kg/ha supplementation, target: ${targetP} kg/ha)` : null,
            inputN < targetN * 0.5 ? `Nitrogen below optimal (requires ${Math.round(nRequired)} kg/ha, target: ${targetN} kg/ha)` : null,
            inputK < targetK * 0.5 ? `Potassium below optimal (requires ${Math.round(kRequired)} kg/ha, target: ${targetK} kg/ha)` : null,
            inputHumidity > 85 ? 'High humidity disease pressure' : null,
            inputRainfall > 200 ? 'Waterlogging risk from high rainfall' : null
          ].filter(f => f !== null),
          fertilizerAmendmentRequirements: {
            P: { required: Math.round(pRequired), cost: Math.round(pCost), target: targetP },
            N: { required: Math.round(nRequired), cost: Math.round(nCost), target: targetN },
            K: { required: Math.round(kRequired), cost: Math.round(kCost), target: targetK },
            totalCost: Math.round(totalFertilizerCost),
            summary: `N: ${nRequired > 0 ? `Add ${Math.round(nRequired)} kg/ha (₹${Math.round(nCost)})` : 'Adequate'} | P: ${pRequired > 0 ? `Add ${Math.round(pRequired)} kg/ha (₹${Math.round(pCost)})` : 'Adequate'} | K: ${kRequired > 0 ? `Add ${Math.round(kRequired)} kg/ha (₹${Math.round(kCost)})` : 'Adequate'}`
          },
          timeToFirstHarvest: timeToHarvest,
          marketViability: 'High domestic demand, stable prices, established supply chains in Tamil Nadu'
        },
        enhancedSuitabilityFactors: {
          npkMatch: getSuitabilityLevel(npkScore),
          climateMatch: crop.suitability_factors?.climate_match || 'moderate',
          rainfallMatch: crop.suitability_factors?.rainfall_match || 'moderate',
          regionalSuccess: yieldStats && yieldStats.recordCount > 5 ? 'high' : 
                          yieldStats && yieldStats.recordCount > 0 ? 'medium' : 'low',
          seasonMatch: crop.suitability_factors?.season_match || 'good',
          phMatch: crop.suitability_factors?.ph_match || 'good',
          yieldPotential: yieldScore > 0.7 ? 'high' : yieldScore > 0.4 ? 'medium' : 'low'
        },
        dataSupportLevel: yieldStats && yieldStats.recordCount >= 5 ? 'Strong' :
                         yieldStats && yieldStats.recordCount >= 1 ? 'Moderate' :
                         crop.csv_evidence?.matching_records > 0 ? 'Limited' : 'Speculative',
        keySuccessRequirements: [
          inputP < targetP * 0.5 ? `Must amend P to ${targetP}+ kg/ha before planting (₹${Math.round(pCost)}/ha)` : null,
          inputN < targetN * 0.5 ? `Must amend N to ${targetN}+ kg/ha before planting (₹${Math.round(nCost)}/ha)` : null,
          inputK < targetK * 0.5 ? `Consider K amendment to ${targetK}+ kg/ha (₹${Math.round(kCost)}/ha)` : null,
          inputRainfall > 200 ? 'Ensure excellent drainage for high rainfall' : null,
          inputHumidity > 85 ? 'Implement fungicide program for humidity control' : null,
          'Use disease-resistant varieties'
        ].filter(r => r !== null),
        csvYieldStats: yieldStats ? {
          recordCount: yieldStats.recordCount,
          averageYield: Math.round(yieldStats.averageYield * 100) / 100,
          minYield: Math.round(yieldStats.minYield * 100) / 100,
          maxYield: Math.round(yieldStats.maxYield * 100) / 100,
          stdDev: Math.round(yieldStats.stdDevYield * 100) / 100
        } : null
      };
    });

    // Sort by final score and assign new ranks
    enhancedRecommendations.sort((a, b) => b.finalConfidenceScore - a.finalConfidenceScore);
    const finalRankings = enhancedRecommendations.map((crop, index) => ({
      ...crop,
      finalRank: index + 1,
      positionChange: crop.originalRank - (index + 1), // Positive = moved up, Negative = moved down
      positionChangeText: crop.originalRank === (index + 1) ? 'No change' :
                         crop.originalRank > (index + 1) ? `Raised ${crop.originalRank - (index + 1)} position${crop.originalRank - (index + 1) > 1 ? 's' : ''}` :
                         `Decreased ${(index + 1) - crop.originalRank} position${(index + 1) - crop.originalRank > 1 ? 's' : ''}`
    }));

    // Summary analysis
    const summary = {
      totalCropsAnalyzed: finalRankings.length,
      top3Crops: finalRankings.slice(0, 3).map(c => ({
        name: c.crop_name,
        rank: c.finalRank,
        score: c.finalConfidenceScore,
        yieldRange: c.yieldAnalysis.expectedYieldRange
      })),
      majorRankingChanges: finalRankings
        .filter(c => Math.abs(c.positionChange) >= 2)
        .map(c => ({
          crop: c.crop_name,
          change: c.positionChangeText,
          reason: c.yieldAnalysis.yieldLimitingFactors[0] || 'Data-driven re-evaluation'
        })),
      criticalWarnings: [
        inputP < 10 ? `Severe Phosphorus deficiency (P=${inputP}) will significantly impact profitability. Recommended soil improvement before crop establishment.` : null,
        inputHumidity > 85 ? `High humidity (${inputHumidity}%) increases disease pressure. Fungicide program essential.` : null,
        inputRainfall > 200 ? `Heavy rainfall (${inputRainfall}mm) requires excellent drainage systems.` : null
      ].filter(w => w !== null),
      estimatedInvestment: {
        top3Average: Math.round(finalRankings.slice(0, 3).reduce((sum, c) => sum + c.yieldAnalysis.fertilizerAmendmentRequirements.totalCost, 0) / 3),
        breakdown: 'Land preparation: ₹15,000-25,000/ha, Fertilizer amendments: ₹' + 
                   Math.round(finalRankings[0]?.yieldAnalysis?.fertilizerAmendmentRequirements?.totalCost || 0) + 
                   '/ha, Planting material: ₹20,000-40,000/ha, First-year maintenance: ₹30,000-50,000/ha'
      }
    };

    res.json({
      success: true,
      inputParameters: inputParams,
      enhancedRecommendations: finalRankings,
      summary,
      analysisDate: new Date().toISOString()
    });

  } catch (error) {
    console.error('Yield analysis error:', error);
    res.status(500).json({ 
      message: 'Server error during yield analysis', 
      error: error.message 
    });
  }
});

// @route   POST /api/crops/analyze-single-crop
// @desc    Analyze yield for a single crop
// @access  Private
router.post('/analyze-single-crop', auth, async (req, res) => {
  try {
    const { cropName, inputParams } = req.body;

    if (!cropName || !inputParams) {
      return res.status(400).json({ 
        message: 'Missing required data: cropName and inputParams are required' 
      });
    }

    // Load yield data and CSV data
    let yieldData = null;
    let csvData = null;
    try {
      yieldData = await loadYieldData();
    } catch (error) {
      console.error('Error loading yield data:', error);
    }
    
    try {
      csvData = getCachedData();
      if (!csvData) {
        csvData = await loadCSVData();
      }
    } catch (error) {
      console.error('Error loading CSV for NPK requirements:', error);
    }

    const { N, P, K, temperature, humidity, ph, updated_rainfall, States, season } = inputParams;
    const inputN = parseFloat(N) || 0;
    const inputP = parseFloat(P) || 0;
    const inputK = parseFloat(K) || 0;
    const inputTemp = parseFloat(temperature) || 0;
    const inputHumidity = parseFloat(humidity) || 0;
    const inputPh = parseFloat(ph) || 0;
    const inputRainfall = parseFloat(updated_rainfall) || 0;
    const inputState = States || '';
    const inputSeason = season || '';

    // Get crop-specific NPK requirements (reuse function from above)
    const getCropNPKRequirements = (cropName, csvData) => {
      if (!csvData || !cropName) {
        return { n: 60, p: 40, k: 30 };
      }

      const cropLower = cropName.toLowerCase().trim();
      const matchingRecords = csvData.filter(record => {
        const recordCrop = (record.label || '').toLowerCase().trim();
        return recordCrop.includes(cropLower) || cropLower.includes(recordCrop);
      });

      if (matchingRecords.length > 0) {
        const nValues = matchingRecords.map(r => r.N).filter(n => n > 0);
        const pValues = matchingRecords.map(r => r.P).filter(p => p > 0);
        const kValues = matchingRecords.map(r => r.K).filter(k => k > 0);

        const avgN = nValues.length > 0 ? nValues.reduce((a, b) => a + b, 0) / nValues.length : 60;
        const avgP = pValues.length > 0 ? pValues.reduce((a, b) => a + b, 0) / pValues.length : 40;
        const avgK = kValues.length > 0 ? kValues.reduce((a, b) => a + b, 0) / kValues.length : 30;

        return {
          n: Math.max(40, Math.round(avgN * 1.2)),
          p: Math.max(20, Math.round(avgP * 1.2)),
          k: Math.max(20, Math.round(avgK * 1.2))
        };
      }

      // Reuse cropLower already defined above
      if (cropLower.includes('coconut')) return { n: 50, p: 30, k: 120 };
      if (cropLower.includes('mango')) return { n: 100, p: 50, k: 80 };
      if (cropLower.includes('coffee')) return { n: 120, p: 40, k: 60 };
      if (cropLower.includes('pepper')) return { n: 80, p: 50, k: 100 };
      if (cropLower.includes('cashew')) return { n: 70, p: 35, k: 50 };
      if (cropLower.includes('rubber')) return { n: 100, p: 50, k: 80 };
      if (cropLower.includes('arecanut')) return { n: 60, p: 40, k: 100 };
      if (cropLower.includes('banana')) return { n: 150, p: 60, k: 200 };
      if (cropLower.includes('rice')) return { n: 120, p: 60, k: 60 };
      if (cropLower.includes('wheat')) return { n: 100, p: 50, k: 50 };
      if (cropLower.includes('cotton')) return { n: 100, p: 50, k: 50 };
      if (cropLower.includes('sugarcane')) return { n: 200, p: 80, k: 100 };
      
      return { n: 60, p: 40, k: 30 };
    };

    const getCropTimeToHarvest = (cropName, season) => {
      const cropLower = cropName.toLowerCase();
      
      if (season === 'Perennial') {
        if (cropLower.includes('coconut')) return '5-7 years';
        if (cropLower.includes('mango')) return '4-6 years';
        if (cropLower.includes('coffee')) return '3-4 years';
        if (cropLower.includes('pepper')) return '2-3 years';
        if (cropLower.includes('cashew')) return '3-5 years';
        if (cropLower.includes('rubber')) return '6-7 years';
        if (cropLower.includes('arecanut')) return '4-5 years';
        return '3-5 years';
      } else {
        if (cropLower.includes('rice')) return '3-4 months';
        if (cropLower.includes('wheat')) return '3-4 months';
        if (cropLower.includes('cotton')) return '5-6 months';
        if (cropLower.includes('sugarcane')) return '10-12 months';
        if (cropLower.includes('banana')) return '9-12 months';
        return '6-12 months';
      }
    };

    // Get crop-specific NPK requirements
    const cropNPK = getCropNPKRequirements(cropName, csvData);
    const targetN = cropNPK.n;
    const targetP = cropNPK.p;
    const targetK = cropNPK.k;

    // Get yield statistics from CSV
    let yieldStats = null;
    if (yieldData && inputState) {
      yieldStats = getYieldStats(cropName, inputState);
    }

    // Calculate yield potential based on NPK deficiencies (crop-specific)
    const pDeficiency = Math.max(0, targetP - inputP);
    const nDeficiency = Math.max(0, targetN - inputN);
    const kDeficiency = Math.max(0, targetK - inputK);
    const kAdequacy = inputK >= targetK * 0.7 ? 1 : inputK / (targetK * 0.7);

    // Yield reduction factors (crop-specific)
    const pReduction = Math.min(0.7, (pDeficiency / targetP) * 0.7);
    const nReduction = Math.min(0.5, (nDeficiency / targetN) * 0.5);
    const kReduction = Math.min(0.3, (kDeficiency / targetK) * 0.3);
    const humidityRisk = inputHumidity > 85 ? 0.15 : 0;
    const rainfallRisk = inputRainfall > 200 ? 0.1 : 0;

    // Base yield from CSV or estimate
    let baseYield = 0;
    let yieldUnit = 'tons/hectare/year';
    
    if (yieldStats && yieldStats.averageYield > 0) {
      baseYield = yieldStats.averageYield;
    } else {
      const cropLower = cropName.toLowerCase();
      if (cropLower.includes('coconut')) baseYield = 80;
      else if (cropLower.includes('mango')) baseYield = 8;
      else if (cropLower.includes('coffee')) baseYield = 1.5;
      else if (cropLower.includes('pepper')) baseYield = 2;
      else if (cropLower.includes('cashew')) baseYield = 1.2;
      else if (cropLower.includes('rubber')) baseYield = 1.5;
      else if (cropLower.includes('arecanut')) baseYield = 2.5;
      else baseYield = 2;
    }

    // Calculate realistic yield ranges
    const lowYield = baseYield * (1 - pReduction - nReduction - kReduction - humidityRisk - rainfallRisk);
    const highYield = baseYield * (1 - humidityRisk - rainfallRisk * 0.5);

    // Crop-specific fertilizer requirements
    const pRequired = Math.max(0, targetP - inputP);
    const nRequired = Math.max(0, targetN - inputN);
    const kRequired = Math.max(0, targetK - inputK);

    // Estimated fertilizer costs (INR per hectare)
    const pCost = pRequired * 50; // DAP or SSP
    const nCost = nRequired * 30; // Urea
    const kCost = kRequired * 40; // MOP
    const totalFertilizerCost = pCost + nCost + kCost;

    // Get crop-specific time to harvest
    const timeToHarvest = getCropTimeToHarvest(cropName, inputSeason);

    // Calculate comprehensive score
    const dataEvidenceWeight = yieldStats ? Math.min(0.3, 0.1 + (yieldStats.recordCount * 0.02)) : 0.05;
    const npkMatchWeight = 0.25;
    const climateMatchWeight = 0.20;
    const yieldPotentialWeight = 0.15;
    const regionalSuccessWeight = 0.10;

    // NPK Match Score (crop-specific)
    const npkScore = Math.max(0, 1 - (pReduction * 0.4 + nReduction * 0.4 + kReduction * 0.2));

    // Climate Match Score (simplified assessment)
    let climateScore = 0.7; // Default moderate
    if (inputTemp >= 20 && inputTemp <= 35 && inputHumidity >= 60 && inputHumidity <= 90) {
      climateScore = 0.9;
    } else if (inputTemp >= 15 && inputTemp <= 40 && inputHumidity >= 50 && inputHumidity <= 95) {
      climateScore = 0.7;
    } else {
      climateScore = 0.5;
    }

    // Yield Potential Score
    const yieldScore = Math.min(1, (lowYield + highYield) / (2 * Math.max(baseYield, 1)));

    // Regional Success Score
    const regionalScore = yieldStats ? Math.min(1, yieldStats.recordCount / 10) : 0.5;

    // Final Score
    const finalScore = 
      (dataEvidenceWeight * (yieldStats ? 0.8 : 0.3)) +
      (npkMatchWeight * npkScore) +
      (climateMatchWeight * climateScore) +
      (yieldPotentialWeight * yieldScore) +
      (regionalSuccessWeight * regionalScore);

    // Determine suitability levels
    const getSuitabilityLevel = (score) => {
      if (score >= 0.8) return 'excellent';
      if (score >= 0.6) return 'good';
      if (score >= 0.4) return 'moderate';
      return 'poor';
    };

    // Yield limiting factors (crop-specific)
    const yieldLimitingFactors = [];
    if (inputP < targetP * 0.5) yieldLimitingFactors.push(`Severe P deficiency (requires ${Math.round(pRequired)} kg/ha supplementation, target: ${targetP} kg/ha)`);
    if (inputN < targetN * 0.5) yieldLimitingFactors.push(`Nitrogen below optimal (requires ${Math.round(nRequired)} kg/ha, target: ${targetN} kg/ha)`);
    if (inputK < targetK * 0.5) yieldLimitingFactors.push(`Potassium below optimal (requires ${Math.round(kRequired)} kg/ha, target: ${targetK} kg/ha)`);
    if (inputHumidity > 85) yieldLimitingFactors.push('High humidity disease pressure');
    if (inputRainfall > 200) yieldLimitingFactors.push('Waterlogging risk from high rainfall');
    if (yieldLimitingFactors.length === 0) yieldLimitingFactors.push('Conditions are generally favorable');

    // Key success requirements (crop-specific)
    const keySuccessRequirements = [];
    if (inputP < targetP * 0.5) keySuccessRequirements.push(`Must amend P to ${targetP}+ kg/ha before planting (₹${Math.round(pCost)}/ha)`);
    if (inputN < targetN * 0.5) keySuccessRequirements.push(`Must amend N to ${targetN}+ kg/ha before planting (₹${Math.round(nCost)}/ha)`);
    if (inputK < targetK * 0.5) keySuccessRequirements.push(`Consider K amendment to ${targetK}+ kg/ha (₹${Math.round(kCost)}/ha)`);
    if (inputRainfall > 200) keySuccessRequirements.push('Ensure excellent drainage for high rainfall');
    if (inputHumidity > 85) keySuccessRequirements.push('Implement fungicide program for humidity control');
    keySuccessRequirements.push('Use disease-resistant varieties');

    const analysis = {
      cropName,
      finalConfidenceScore: Math.round(finalScore * 1000) / 1000,
      yieldAnalysis: {
        expectedYieldRange: {
          low: Math.round(lowYield * 100) / 100,
          high: Math.round(highYield * 100) / 100,
          unit: yieldUnit,
          lowScenario: `Under current soil conditions (P=${inputP}): ${Math.round(lowYield * 100) / 100} ${yieldUnit}`,
          highScenario: `With P amendment to optimal levels: ${Math.round(highYield * 100) / 100} ${yieldUnit}`
        },
        yieldLimitingFactors,
        fertilizerAmendmentRequirements: {
          P: { required: Math.round(pRequired), cost: Math.round(pCost), target: targetP },
          N: { required: Math.round(nRequired), cost: Math.round(nCost), target: targetN },
          K: { required: Math.round(kRequired), cost: Math.round(kCost), target: targetK },
          totalCost: Math.round(totalFertilizerCost),
          summary: `N: ${nRequired > 0 ? `Add ${Math.round(nRequired)} kg/ha (₹${Math.round(nCost)})` : 'Adequate'} | P: ${pRequired > 0 ? `Add ${Math.round(pRequired)} kg/ha (₹${Math.round(pCost)})` : 'Adequate'} | K: ${kRequired > 0 ? `Add ${Math.round(kRequired)} kg/ha (₹${Math.round(kCost)})` : 'Adequate'}`
        },
        timeToFirstHarvest: timeToHarvest,
        marketViability: 'High domestic demand, stable prices, established supply chains'
      },
      suitabilityFactors: {
        npkMatch: getSuitabilityLevel(npkScore),
        climateMatch: getSuitabilityLevel(climateScore),
        rainfallMatch: inputRainfall > 200 ? 'moderate' : inputRainfall > 100 ? 'good' : 'excellent',
        regionalSuccess: yieldStats && yieldStats.recordCount > 5 ? 'high' : 
                        yieldStats && yieldStats.recordCount > 0 ? 'medium' : 'low',
        seasonMatch: 'good',
        phMatch: inputPh >= 5.5 && inputPh <= 7.5 ? 'excellent' : inputPh >= 5 && inputPh <= 8 ? 'good' : 'moderate',
        yieldPotential: yieldScore > 0.7 ? 'high' : yieldScore > 0.4 ? 'medium' : 'low'
      },
      dataSupportLevel: yieldStats && yieldStats.recordCount >= 5 ? 'Strong' :
                       yieldStats && yieldStats.recordCount >= 1 ? 'Moderate' :
                       'Limited',
      keySuccessRequirements,
      csvYieldStats: yieldStats ? {
        recordCount: yieldStats.recordCount,
        averageYield: Math.round(yieldStats.averageYield * 100) / 100,
        minYield: Math.round(yieldStats.minYield * 100) / 100,
        maxYield: Math.round(yieldStats.maxYield * 100) / 100,
        stdDev: Math.round(yieldStats.stdDevYield * 100) / 100,
        averageFertilizer: Math.round(yieldStats.averageFertilizer * 100) / 100,
        averagePesticide: Math.round(yieldStats.averagePesticide * 100) / 100
      } : null,
      comprehensiveReasoning: `Based on ${yieldStats ? yieldStats.recordCount + ' historical records' : 'general agricultural knowledge'} for ${cropName} in ${inputState}, the crop shows ${getSuitabilityLevel(finalScore)} suitability under the given conditions. ${inputP < 10 ? 'The severe Phosphorus deficiency (P=' + inputP + ') significantly impacts yield potential and requires immediate amendment. ' : ''}${inputHumidity > 85 ? 'High humidity levels (' + inputHumidity + '%) increase disease pressure, requiring proactive management. ' : ''}${inputRainfall > 200 ? 'Heavy rainfall (' + inputRainfall + 'mm) necessitates excellent drainage systems. ' : ''}With proper fertilizer amendments and management practices, realistic yields range from ${Math.round(lowYield * 100) / 100} to ${Math.round(highYield * 100) / 100} ${yieldUnit}.`
    };

    res.json({
      success: true,
      inputParameters: inputParams,
      analysis,
      analysisDate: new Date().toISOString()
    });

  } catch (error) {
    console.error('Single crop analysis error:', error);
    res.status(500).json({ 
      message: 'Server error during crop analysis', 
      error: error.message 
    });
  }
});

module.exports = router;





