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

// Helper function to generate AI yield predictions using LLM
async function generateAIYieldPredictions(crop, state, season, predictYears) {
  try {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      throw new Error('Gemini API key not configured');
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: modelName });

    // Get some sample data from database for context
    const sampleData = await CropYield.find({ state })
      .limit(10)
      .select('crop year yield season')
      .lean();

    const currentYear = new Date().getFullYear();
    const seasonInfo = season ? `Season: ${season}\n` : '';

    const prompt = `You are an expert agricultural AI assistant. Generate realistic yield prediction data for a crop that doesn't have historical data in the database.

**Request Details:**
- Crop: ${crop}
- State: ${state}
${seasonInfo}- Prediction Years: ${predictYears} years (starting from ${currentYear + 1})

**Context from Database:**
Here are some sample yield records from the same state to understand typical yields:
${JSON.stringify(sampleData, null, 2)}

**Task:**
Generate realistic yield prediction data for ${crop} in ${state}${season ? ` for ${season} season` : ''}. 

Based on agricultural knowledge:
1. Research typical yield ranges for ${crop} in ${state}
2. Consider seasonal variations if season is specified
3. Generate ${predictYears} years of future predictions (years ${currentYear + 1} to ${currentYear + predictYears})
4. Provide realistic statistics based on crop type and region

**Response Format:**
Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "historical": [
    {
      "year": 2020,
      "season": "${season || 'Kharif'}",
      "area": 1000,
      "production": 2500,
      "fertilizer": 50,
      "pesticide": 10,
      "yield": 2500
    }
    // Generate 3-5 historical years of synthetic data for context
  ],
  "predictions": [
    {
      "year": ${currentYear + 1},
      "yield": 2500.5,
      "confidence": 75.5
    }
    // Generate ${predictYears} predictions
  ],
  "statistics": {
    "averageYield": 2500,
    "maxYield": 2800,
    "minYield": 2200
  },
  "reasoning": "Brief explanation of how these predictions were generated based on agricultural knowledge"
}

Important:
- Yield values should be in kg/hectare
- Make predictions realistic based on crop type and region
- Confidence scores should be between 60-85% (since this is AI-generated, not historical)
- Historical data should be 3-5 years of synthetic but realistic data
- All values should be realistic for the crop and state combination

Return ONLY the JSON object, no additional text.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let responseText = response.text().trim();

    // Clean up the response
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/```\n?/g, '');
    }

    const aiData = JSON.parse(responseText);
    
    // Ensure predictions have the correct structure
    const predictions = aiData.predictions.map((p, index) => ({
      year: p.year || (currentYear + index + 1),
      predictedYield: p.yield || p.predictedYield || 0,
      confidence: p.confidence || 70
    }));

    return {
      historical: aiData.historical || [],
      predictions: predictions,
      statistics: aiData.statistics || {
        averageYield: 0,
        maxYield: 0,
        minYield: 0
      },
      reasoning: aiData.reasoning || 'AI-generated predictions based on agricultural knowledge'
    };
  } catch (error) {
    console.error('AI yield prediction generation error:', error);
    throw error;
  }
}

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

    let isAIGenerated = false;
    let aiReasoning = null;
    let aiPredictions = null;

    // If no historical data, generate AI predictions
    if (historicalData.length === 0) {
      try {
        const aiData = await generateAIYieldPredictions(crop, state, season, parseInt(predictYears) || 5);
        isAIGenerated = true;
        aiReasoning = aiData.reasoning;
        aiPredictions = aiData.predictions.map(p => ({
          year: p.year,
          predictedYield: p.predictedYield || p.yield,
          confidence: p.confidence || 70
        }));
        historicalData.push(...aiData.historical);
      } catch (aiError) {
        console.error('Failed to generate AI predictions:', aiError);
        return res.status(404).json({ 
          message: 'No data found for the specified crop and state, and AI generation failed',
          error: aiError.message
        });
      }
    }

    // Filter by year range if provided
    let filteredData = historicalData;
    if (fromYear) {
      filteredData = filteredData.filter(d => d.year >= parseInt(fromYear));
    }
    if (toYear) {
      filteredData = filteredData.filter(d => d.year <= parseInt(toYear));
    }

    // Calculate predictions using linear regression (or use AI predictions if AI-generated)
    let predictions;
    if (isAIGenerated && aiPredictions) {
      // Use AI-generated predictions directly
      predictions = aiPredictions;
    } else {
      predictions = calculatePredictions(filteredData, parseInt(predictYears) || 5);
    }

    // Prepare response
    const response = {
      crop,
      state,
      season: season || 'All Seasons',
      isAIGenerated: isAIGenerated,
      aiReasoning: aiReasoning,
      historical: filteredData.map(d => ({
        year: d.year,
        season: d.season,
        area: d.area || 0,
        production: d.production || 0,
        fertilizer: d.fertilizer || 0,
        pesticide: d.pesticide || 0,
        yield: d.yield
      })),
      predictions: predictions,
      statistics: {
        totalRecords: filteredData.length,
        yearRange: filteredData.length > 0 ? {
          from: Math.min(...filteredData.map(d => d.year)),
          to: Math.max(...filteredData.map(d => d.year))
        } : null,
        averageYield: filteredData.length > 0 
          ? filteredData.reduce((sum, d) => sum + (d.yield || 0), 0) / filteredData.length 
          : 0,
        maxYield: filteredData.length > 0 ? Math.max(...filteredData.map(d => d.yield || 0)) : 0,
        minYield: filteredData.length > 0 ? Math.min(...filteredData.map(d => d.yield || 0)) : 0
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Get yield data error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/crops/overall-analysis
// @desc    Get comprehensive overall analysis with curated top 10 crops based on comprehensive data analysis
// @access  Private
router.post('/overall-analysis', auth, async (req, res) => {
  try {
    const { 
      state, 
      season, 
      N, P, K, 
      temperature, 
      humidity, 
      ph, 
      updated_rainfall,
      // Optional: if initial recommendations are provided, use them
      initialRecommendations 
    } = req.body;

    // Validate required fields
    if (!state) {
      return res.status(400).json({ 
        message: 'State is required' 
      });
    }

    if (N === undefined || P === undefined || K === undefined || 
        temperature === undefined || humidity === undefined || 
        ph === undefined || updated_rainfall === undefined) {
      return res.status(400).json({ 
        message: 'All soil and climate parameters (N, P, K, temperature, humidity, ph, updated_rainfall) are required' 
      });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      return res.status(500).json({ 
        message: 'Gemini API key not configured. Please add GEMINI_API_KEY to your .env file' 
      });
    }

    // Load CSV data for analysis
    let csvData;
    try {
      csvData = getCachedData();
      if (!csvData) {
        csvData = await loadCSVData();
      }
    } catch (csvError) {
      console.warn('CSV file not found, using LLM without CSV data:', csvError.message);
      csvData = null;
    }

    // Get initial recommendations if not provided
    let initialRecs = initialRecommendations;
    if (!initialRecs) {
      // Get initial recommendations from the recommend endpoint logic
      try {
        const inputParams = {
          N: parseFloat(N),
          P: parseFloat(P),
          K: parseFloat(K),
          temperature: parseFloat(temperature),
          humidity: parseFloat(humidity),
          ph: parseFloat(ph),
          updated_rainfall: parseFloat(updated_rainfall),
          States: state,
          season: season || 'Kharif'
        };

        // Use Gemini to get initial recommendations
        const genAI = new GoogleGenerativeAI(geminiApiKey);
        const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
        const model = genAI.getGenerativeModel({ model: modelName });

        const csvDataSection = csvData && csvData.length > 0 
          ? `\n\n**Historical Crop Yield Data (from CSV - showing ${Math.min(300, csvData.length)} records):**\n${JSON.stringify(csvData.slice(0, 300), null, 2)}`
          : '';

        const initialPrompt = `You are an expert agricultural AI assistant. Provide EXACTLY 10 DISTINCT crop recommendations based on the given soil and climate parameters.

**Input Parameters:**
- N (Nitrogen): ${N} kg/ha
- P (Phosphorus): ${P} kg/ha
- K (Potassium): ${K} kg/ha
- Temperature: ${temperature}°C
- Humidity: ${humidity}%
- pH: ${ph}
- Rainfall: ${updated_rainfall}mm
- State: ${state}
- Season: ${season || 'Kharif'}
${csvDataSection}

Return ONLY a valid JSON object with this structure:
{
  "recommendations": [
    {
      "rank": 1,
      "crop_name": "Crop Name",
      "confidence_score": 0.85,
      "confidence_source": "verified|ai_boosted",
      "reasoning": "Brief explanation",
      "csv_evidence": {
        "matching_records": 5,
        "states_found": ["State1"],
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
    // ... 10 total
  ]
}

Return ONLY the JSON object, no markdown.`;

        const initialResult = await model.generateContent(initialPrompt);
        const initialResponse = await initialResult.response;
        let initialText = initialResponse.text().trim();
        if (initialText.startsWith('```json')) {
          initialText = initialText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (initialText.startsWith('```')) {
          initialText = initialText.replace(/```\n?/g, '');
        }
        const initialData = JSON.parse(initialText);
        initialRecs = initialData.recommendations || [];
      } catch (error) {
        console.error('Error getting initial recommendations:', error);
        return res.status(500).json({ 
          message: 'Failed to get initial recommendations', 
          error: error.message 
        });
      }
    }

    // Now perform comprehensive analysis
    const genAI = new GoogleGenerativeAI(geminiApiKey);
    // Use same model as other endpoints for consistency
    const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: modelName });

    // Prepare CSV data section
    let csvDataSection = '';
    if (csvData && csvData.length > 0) {
      // Filter relevant data for the state
      const stateData = csvData.filter(r => 
        r.States && r.States.toLowerCase() === state.toLowerCase()
      );
      const dataToUse = stateData.length > 0 ? stateData : csvData;
      const sampleSize = Math.min(500, dataToUse.length);
      csvDataSection = `\n\n**Complete CSV Dataset (showing ${sampleSize} of ${dataToUse.length} records for ${state}):**\n${JSON.stringify(dataToUse.slice(0, sampleSize), null, 2)}`;
    }

    const comprehensivePrompt = `You are an advanced agricultural data scientist tasked with creating a final curated top 10 crop recommendation list based on comprehensive data analysis.

You have been provided with two key inputs: First, the raw agricultural database CSV file (Agrocrop_DB_2.csv) containing historical crop performance data for ${state}. Second, an initial recommendation analysis with 10 ranked crops including confidence scores, reasoning, CSV evidence, and suitability factors.

Your mission is to perform deep statistical analysis on both inputs and generate a final curated top 10 ranking that is data-driven, farmer-friendly, and includes realistic yield expectations.

**Input Parameters Being Analyzed:**
Location is ${state}, Season is ${season || 'Perennial'} crops, Soil composition is Nitrogen=${N}, Phosphorus=${P}, Potassium=${K}, pH=${ph}, Climate conditions are Temperature=${temperature}°C, Humidity=${humidity}%, Rainfall=${updated_rainfall}mm per month.

**Critical Context:**
${P < 15 ? `The Phosphorus level of ${P} is extremely low and will significantly impact yield potential for most crops.` : ''}
${humidity > 85 ? `The humidity of ${humidity}% is very high indicating coastal or high-rainfall zone with potential disease pressure.` : ''}
${updated_rainfall > 200 ? `The rainfall of ${updated_rainfall}mm suggests heavy monsoon period requiring excellent drainage.` : ''}
These factors must be central to your analysis.

**Phase 1 - Comprehensive Data Analysis:**
Load and analyze the complete CSV dataset. For each crop in the initial recommendations, extract all matching records from the CSV. Calculate statistical metrics including mean, median, standard deviation, minimum and maximum values for NPK, temperature, humidity, rainfall, and pH. Identify the typical growing conditions for each crop based on CSV patterns. Compute distance metrics (Euclidean distance) between input parameters and the average conditions for each crop in the database. Determine which crops have the closest parameter match.

**Phase 2 - Yield Potential Assessment:**
For each of the 10 crops, estimate realistic yield potential under the given input conditions. Consider yield reduction factors including ${P < 15 ? `severe Phosphorus deficiency (P=${P} when most crops need 20-80)` : ''}, ${N < 40 ? `Nitrogen limitation (N=${N} when many crops need 60-120)` : ''}, ${K < 30 ? `Potassium adequacy (K=${K} which is moderate)` : ''}, ${humidity > 85 ? `high disease pressure risk from ${humidity}% humidity` : ''}, ${updated_rainfall > 200 ? `waterlogging risk from ${updated_rainfall}mm rainfall` : ''}. Provide yield estimates in standard units such as tons per hectare per year for tree crops, tons per hectare per harvest for annual crops, or kilograms per tree per year for plantation crops.

**Phase 3 - Economic Viability Analysis:**
Estimate fertilizer amendment costs required to achieve optimal yields, focusing heavily on ${P < 15 ? `Phosphorus supplementation needs` : 'nutrient optimization'}. Assess market value and demand for each crop in ${state}. Calculate estimated revenue potential based on current market prices. Determine break-even scenarios and profit margins. Consider labor requirements and mechanization potential.

**Phase 4 - Risk Assessment:**
Evaluate disease and pest vulnerability under ${humidity > 85 ? 'high humidity' : 'current'} conditions. Assess climate change resilience and water stress tolerance. Analyze market price volatility and demand stability. Consider crop establishment time and initial investment requirements. Flag any crops that are high-risk for the given conditions.

**Phase 5 - Scoring Methodology Development:**
Create a comprehensive weighted scoring formula that includes:
- Data Evidence Weight (30%): Higher weight for crops with CSV records, bonus for multiple matching records, penalty for zero data crops
- NPK Match Weight (25%): Critical assessment of ${P < 15 ? `Phosphorus gap (P=${P})` : 'nutrient gaps'}, evaluation of Nitrogen and Potassium adequacy, fertilizer amendment feasibility
- Climate Match Weight (20%): Temperature, humidity, and rainfall alignment, disease pressure consideration ${humidity > 85 ? 'under high humidity' : ''}
- Yield Potential Weight (15%): Realistic yield under given conditions, economic return per hectare, time to first harvest for perennials
- Regional Success Weight (10%): Proven track record in ${state}, farmer adoption rates, availability of local expertise and supply chains

Calculate final scores for all 10 crops using this methodology. Show the calculation breakdown for transparency.

**CRITICAL RANKING RULE:**
- Crops with CSV evidence (verified/confidence_source="verified" OR matching_records > 0) MUST ALWAYS rank higher than AI-boosted crops
- NEVER rank an AI-boosted crop #1 if ANY verified crop exists in the top 10
- Within verified crops, sort by confidence score
- Within AI-boosted crops, sort by confidence score
- A verified crop with 0.7 confidence MUST rank above an AI-boosted crop with 0.95 confidence

**Initial Recommendations (to analyze):**
${JSON.stringify(initialRecs, null, 2)}
${csvDataSection}

**Your Task:**
Perform comprehensive analysis and generate a NEW curated top 10 ranking with detailed yield estimates, fertilizer requirements, and economic viability.

**Response Format:**
Return ONLY a valid JSON object with this exact structure:
{
  "curated_top10": [
    {
      "rank": 1,
      "crop_name": "Crop Name",
      "scientific_name": "Scientific name if relevant",
      "final_confidence_score": 0.85,
      "expected_yield_range": {
        "low_scenario": "X tons/hectare/year (with minimal input, P=${P})",
        "high_scenario": "Y tons/hectare/year (with optimal P amendment)"
      },
      "yield_limiting_factors": [
        "Factor 1",
        "Factor 2",
        "Factor 3"
      ],
      "fertilizer_amendment_requirements": {
        "nitrogen": "Add X kg/ha",
        "phosphorus": "Add Y kg/ha (CRITICAL - current P=${P})",
        "potassium": "Adequate or Add Z kg/ha",
        "estimated_annual_cost_inr": 50000
      },
      "comprehensive_reasoning": "4-5 sentences explaining ranking, CSV evidence, P deficiency handling, humidity/rainfall tolerance, regional success",
      "suitability_breakdown": {
        "npk_match": "excellent|good|moderate|poor|critical",
        "climate_match": "excellent|good|moderate|poor",
        "rainfall_match": "excellent|good|moderate|poor",
        "regional_success": "high|medium|low",
        "season_match": "perfect|good|poor",
        "ph_match": "excellent|good|moderate|poor",
        "yield_potential": "high|medium|low"
      },
      "data_support_level": "Strong|Moderate|Limited|Speculative",
      "csv_evidence": {
        "matching_records": 5,
        "states_found": ["State1"],
        "avg_parameters_in_data": "N=X, P=Y, K=Z, Temp=T, Humidity=H, Rainfall=R"
      },
      "key_success_requirements": [
        "Requirement 1",
        "Requirement 2",
        "Requirement 3",
        "Requirement 4"
      ],
      "time_to_first_harvest": "X years for perennials or X months for annuals",
      "market_viability": "Brief statement on market demand, price stability, marketability in ${state}",
      "investment_level": "Low|Medium|High (flag if >100,000 INR/hectare)"
    }
    // ... 10 total
  ],
  "summary_analysis": {
    "major_ranking_changes": "Explanation of changes from initial recommendations",
    "overall_condition_assessment": "Assessment of input conditions (challenging/favorable)",
    "top3_recommended_crops": [
      {
        "crop": "Crop Name",
        "rationale": "Brief rationale"
      }
    ],
    "demoted_crops": [
      {
        "crop": "Crop Name",
        "reason": "Why demoted"
      }
    ],
    "critical_warnings": [
      "Warning about P deficiency",
      "Other critical warnings"
    ],
    "recommended_soil_improvement": "Strategy before crop establishment",
    "estimated_total_investment": {
      "top3_crops": "X INR/hectare including land prep, fertilizer, planting, first-year maintenance"
    }
  },
  "data_validation": [
    {
      "crop_name": "Crop Name",
      "input_parameters": "N=${N}, P=${P}, K=${K}, T=${temperature}, H=${humidity}, R=${updated_rainfall}, pH=${ph}",
      "csv_avg_parameters": "N=X, P=Y, K=Z, T=T, H=H, R=R, pH=p",
      "parameter_delta": "N=±X, P=±Y, K=±Z, etc.",
      "match_quality_score": "X%"
    }
    // For crops with CSV evidence
  ]
}

**Critical Requirements:**
1. Account for P=${P} deficiency in EVERY yield estimate
2. Provide realistic, conservative yield estimates (not optimistic)
3. **MANDATORY: Prioritize crops with CSV evidence (verified) - they MUST rank higher than AI-boosted crops, even if AI-boosted has higher confidence**
4. Flag high investment requirements (>100,000 INR/hectare)
5. Be honest about poor fits and explain lower rankings
6. Use farmer-centric, practical language
7. All scores must be mathematically derived and explainable
8. **NEVER rank an AI-boosted crop #1 if any verified crop exists in the top 10**

Return ONLY the JSON object, no markdown formatting.`;

    try {
      const result = await model.generateContent(comprehensivePrompt);
      const response = await result.response;
      let responseText = response.text().trim();

      // Clean up the response
      if (responseText.startsWith('```json')) {
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (responseText.startsWith('```')) {
        responseText = responseText.replace(/```\n?/g, '');
      }

      const comprehensiveAnalysis = JSON.parse(responseText);

      res.json({
        state,
        season: season || 'All Seasons',
        inputParameters: {
          N, P, K, temperature, humidity, ph, updated_rainfall
        },
        analysisDate: new Date().toISOString(),
        ...comprehensiveAnalysis
      });
    } catch (geminiError) {
      console.error('Comprehensive analysis error:', geminiError);
      return res.status(500).json({ 
        message: 'Failed to generate comprehensive analysis', 
        error: geminiError.message 
      });
    }
  } catch (error) {
    console.error('Overall analysis error:', error);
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
      predictedYield: parseFloat(safeYield.toFixed(2)),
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
      const { N, P, K, temperature, humidity, ph, updated_rainfall, States, season, includeIntercropping, multiCropMode } = req.body;
      inputParams = {
        N: parseFloat(N),
        P: parseFloat(P),
        K: parseFloat(K),
        temperature: parseFloat(temperature),
        humidity: parseFloat(humidity),
        ph: parseFloat(ph),
        updated_rainfall: parseFloat(updated_rainfall),
        States: States || '',
        season: season || 'Kharif',
        includeIntercropping: includeIntercropping || false,
        multiCropMode: multiCropMode || false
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
        console.error('Gemini API Key check failed. USE_GEMINI_API:', process.env.USE_GEMINI_API, 'GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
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
        
        // Add intercropping suggestions if requested
        const { findCompatibleCrops } = require('../utils/intercroppingLoader');
        const includeIntercropping = inputParams.includeIntercropping || false;
        const multiCropMode = inputParams.multiCropMode || false;
        
        if (includeIntercropping || multiCropMode) {
          for (const rec of uniqueRecommendations.slice(0, 10)) {
            try {
              // Use enhanced findCompatibleCrops which combines Excel data + AI suggestions
              const compatibleCrops = await findCompatibleCrops(
                rec.crop_name,
                inputParams.States || null,
                inputParams.season || null,
                {
                  N: inputParams.N,
                  P: inputParams.P,
                  K: inputParams.K,
                  ph: inputParams.ph,
                  temperature: inputParams.temperature,
                  humidity: inputParams.humidity,
                  updated_rainfall: inputParams.updated_rainfall
                },
                true // Use AI enhancement
              );
              
              if (compatibleCrops.length > 0) {
                // Prioritize Excel data, then add AI suggestions
                const excelCrops = compatibleCrops.filter(c => c.source === 'excel_data');
                const aiCrops = compatibleCrops.filter(c => c.source === 'ai_enhanced');
                
                // Combine: Excel crops first (up to 2), then AI crops (up to 3), total max 5
                rec.intercropping_options = [
                  ...excelCrops.slice(0, 2),
                  ...aiCrops.slice(0, 3)
                ].slice(0, 5);
              }
            } catch (err) {
              console.error(`Error finding intercropping for ${rec.crop_name}:`, err);
            }
          }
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
      
      // Add intercropping suggestions if requested
      const { findCompatibleCrops } = require('../utils/intercroppingLoader');
      const includeIntercropping = inputParams.includeIntercropping || false;
      const multiCropMode = inputParams.multiCropMode || false;
      
      if (includeIntercropping || multiCropMode) {
        for (const rec of recommendations.recommendations.slice(0, 10)) {
          try {
            // Use enhanced findCompatibleCrops which combines Excel data + AI suggestions
            const compatibleCrops = await findCompatibleCrops(
              rec.crop_name,
              inputParams.States || null,
              inputParams.season || null,
              {
                N: inputParams.N,
                P: inputParams.P,
                K: inputParams.K,
                ph: inputParams.ph,
                temperature: inputParams.temperature,
                humidity: inputParams.humidity,
                updated_rainfall: inputParams.updated_rainfall
              },
              true // Use AI enhancement
            );
            
            if (compatibleCrops.length > 0) {
              // Prioritize Excel data, then add AI suggestions
              const excelCrops = compatibleCrops.filter(c => c.source === 'excel_data');
              const aiCrops = compatibleCrops.filter(c => c.source === 'ai_enhanced');
              
              // Combine: Excel crops first (up to 2), then AI crops (up to 3), total max 5
              rec.intercropping_options = [
                ...excelCrops.slice(0, 2),
                ...aiCrops.slice(0, 3)
              ].slice(0, 5);
            }
          } catch (err) {
            console.error(`Error finding intercropping for ${rec.crop_name}:`, err);
          }
        }
      }
      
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

// @route   POST /api/crops/bulk-yield-prediction
// @desc    Get yield predictions for multiple crops in a single request
// @access  Private
router.post('/bulk-yield-prediction', auth, async (req, res) => {
  try {
    const { crops, state, season, predictYears = 5 } = req.body;

    if (!crops || !Array.isArray(crops) || crops.length === 0) {
      return res.status(400).json({ 
        message: 'Crops array is required and must contain at least one crop' 
      });
    }

    if (!state) {
      return res.status(400).json({ 
        message: 'State is required' 
      });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      return res.status(500).json({ 
        message: 'Gemini API key not configured' 
      });
    }

    // Get historical data for all crops
    const allHistoricalData = {};

    for (const cropName of crops) {
      const query = { crop: cropName, state };
      if (season) {
        query.season = season.trim();
      }

      const historicalData = await CropYield.find(query)
        .sort({ year: 1 })
        .select('year season area production fertilizer pesticide yield')
        .lean();

      allHistoricalData[cropName] = historicalData;
    }

    // Use AI to generate predictions for all crops in one call
    const genAI = new GoogleGenerativeAI(geminiApiKey);
    // Use same model as other endpoints for consistency
    const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: modelName });

    const currentYear = new Date().getFullYear();
    const seasonInfo = season ? `Season: ${season}\n` : '';

    // Prepare historical data summary for prompt
    const historicalSummary = crops.map(crop => {
      const data = allHistoricalData[crop] || [];
      return {
        crop,
        recordCount: data.length,
        averageYield: data.length > 0 
          ? data.reduce((sum, d) => sum + (d.yield || 0), 0) / data.length 
          : null,
        yearRange: data.length > 0 
          ? { from: Math.min(...data.map(d => d.year)), to: Math.max(...data.map(d => d.year)) }
          : null
      };
    });

    const prompt = `You are an expert agricultural AI assistant. Generate yield predictions for multiple crops in a single analysis.

**Request Details:**
- Crops: ${crops.join(', ')}
- State: ${state}
${seasonInfo}- Prediction Years: ${predictYears} years (starting from ${currentYear + 1})

**Historical Data Summary:**
${JSON.stringify(historicalSummary, null, 2)}

**Task:**
Generate realistic yield predictions for all ${crops.length} crops. For each crop:
1. If historical data exists, use it to inform predictions
2. If no historical data, use agricultural knowledge for the crop and region
3. Provide ${predictYears} years of future predictions
4. Include confidence scores based on data availability

**Response Format:**
Return ONLY a valid JSON object with this exact structure:
{
  "predictions": {
    "Crop Name 1": {
      "historical": [
        {
          "year": 2020,
          "season": "${season || 'Kharif'}",
          "area": 1000,
          "production": 2500,
          "fertilizer": 50,
          "pesticide": 10,
          "yield": 2500
        }
      ],
      "predictions": [
        {
          "year": ${currentYear + 1},
          "predictedYield": 2500.5,
          "confidence": 75.5
        }
      ],
      "statistics": {
        "averageYield": 2500,
        "maxYield": 2800,
        "minYield": 2200
      }
    }
  }
}

Important:
- Yield values should be in kg/hectare
- Confidence scores: 80-95% for crops with historical data, 60-80% for AI-generated
- Generate predictions for ALL ${crops.length} crops listed
- Return ONLY the JSON object, no markdown formatting`;

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      let responseText = response.text().trim();

      // Clean up the response
      if (responseText.startsWith('```json')) {
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (responseText.startsWith('```')) {
        responseText = responseText.replace(/```\n?/g, '');
      }

      const aiData = JSON.parse(responseText);
      
      // Format the response
      const formattedPredictions = {};
      for (const cropName of crops) {
        const cropData = aiData.predictions?.[cropName] || {};
        const historical = allHistoricalData[cropName] || cropData.historical || [];
        
        formattedPredictions[cropName] = {
          historical: historical.map(d => ({
            year: d.year,
            season: d.season,
            area: d.area || 0,
            production: d.production || 0,
            fertilizer: d.fertilizer || 0,
            pesticide: d.pesticide || 0,
            yield: d.yield
          })),
          predictions: (cropData.predictions || []).map(p => ({
            year: p.year || (currentYear + 1),
            predictedYield: p.predictedYield || p.yield || 0,
            confidence: p.confidence || 70
          })),
          statistics: cropData.statistics || {
            averageYield: historical.length > 0 
              ? historical.reduce((sum, d) => sum + (d.yield || 0), 0) / historical.length 
              : 0,
            maxYield: historical.length > 0 ? Math.max(...historical.map(d => d.yield || 0)) : 0,
            minYield: historical.length > 0 ? Math.min(...historical.map(d => d.yield || 0)) : 0
          }
        };
      }

      res.json({
        state,
        season: season || 'All Seasons',
        crops: crops,
        predictions: formattedPredictions,
        generatedAt: new Date().toISOString()
      });
    } catch (geminiError) {
      console.error('Bulk yield prediction error:', geminiError);
      return res.status(500).json({ 
        message: 'Failed to generate bulk yield predictions', 
        error: geminiError.message 
      });
    }
  } catch (error) {
    console.error('Bulk yield prediction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/crops/analytics
// @desc    Get predictive analytics based on user's location and season
// @access  Private
router.get('/analytics', auth, async (req, res) => {
  try {
    // Get user profile to extract state and season
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const state = user?.location?.state || user?.soilMetrics?.States || null;
    const season = user?.soilMetrics?.season || null;

    // If no state/season, return basic analytics
    if (!state) {
      return res.json({
        state: 'Not specified',
        season: season || 'Not specified',
        totalCrops: 0,
        averageYield: 0,
        bestPerformingCrop: 'N/A',
        bestCropAverageYield: 0,
        growthRate: 0,
        seasonalTrends: [],
        insights: [
          {
            type: 'info',
            title: 'Location Required',
            message: 'Please update your profile with your state/location to see personalized analytics.'
          }
        ],
        dataQuality: 'Low'
      });
    }

    // Build query
    const query = { state: state };
    if (season) {
      query.season = season;
    }

    // Get all yield data for the state/season
    const yieldData = await CropYield.find(query)
      .select('crop year season yield area production')
      .sort({ year: -1, crop: 1 })
      .lean();

    // If no database records, use AI to generate analytics
    if (!yieldData || yieldData.length === 0) {
      // Get user's soil metrics for AI analysis
      const soilMetrics = user?.soilMetrics || {};
      const N = soilMetrics.N || 50;
      const P = soilMetrics.P || 20;
      const K = soilMetrics.K || 30;
      const temperature = soilMetrics.temperature || 25;
      const humidity = soilMetrics.humidity || 70;
      const ph = soilMetrics.ph || 6.5;
      const rainfall = soilMetrics.updated_rainfall || soilMetrics.rainfall || 100;

      // Use AI to generate analytics
      try {
        const geminiApiKey = process.env.GEMINI_API_KEY;
        if (geminiApiKey) {
          const genAI = new GoogleGenerativeAI(geminiApiKey);
          const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
          const model = genAI.getGenerativeModel({ model: modelName });

          const aiPrompt = `You are an expert agricultural data scientist. Generate comprehensive predictive analytics for a farmer based on their location, soil conditions, and climate.

**Location & Season:**
- State/Region: ${state}
- Season: ${season || 'Not specified'}

**Soil Conditions:**
- Nitrogen (N): ${N} kg/ha ${N < 30 ? '(LOW - may limit yields)' : N > 80 ? '(HIGH - may cause excessive growth)' : '(Adequate)'}
- Phosphorus (P): ${P} kg/ha ${P < 15 ? '(CRITICALLY LOW - will significantly impact yields, requires supplementation)' : P < 25 ? '(LOW - may limit yields)' : P > 60 ? '(HIGH)' : '(Adequate)'}
- Potassium (K): ${K} kg/ha ${K < 20 ? '(LOW)' : K > 50 ? '(HIGH)' : '(Adequate)'}
- pH: ${ph} ${ph < 5.5 ? '(Acidic - may need liming)' : ph > 7.5 ? '(Alkaline - may need acidification)' : '(Optimal range)'}

**Climate Conditions:**
- Temperature: ${temperature}°C ${temperature < 15 ? '(Cool - suitable for temperate crops)' : temperature > 30 ? '(Hot - suitable for tropical crops)' : '(Moderate - wide crop range)'}
- Humidity: ${humidity}% ${humidity > 85 ? '(Very High - disease pressure risk, good for rice/tropical crops)' : humidity < 40 ? '(Low - may need irrigation)' : '(Moderate)'}
- Rainfall: ${rainfall}mm ${rainfall > 200 ? '(Very High - excellent for rice, ensure drainage)' : rainfall < 50 ? '(Low - irrigation essential)' : '(Moderate)'}

**Critical Analysis Required:**
${P < 15 ? `⚠️ CRITICAL: Phosphorus is extremely low (${P} kg/ha). Most crops need 20-80 kg/ha. This will severely limit yields unless amended.` : ''}
${N < 30 ? `⚠️ Nitrogen is low (${N} kg/ha). Many crops need 60-120 kg/ha for optimal yields.` : ''}
${humidity > 85 ? `⚠️ Very high humidity (${humidity}%) increases disease risk. Recommend disease-resistant varieties and proper spacing.` : ''}
${rainfall > 200 ? `⚠️ High rainfall (${rainfall}mm) requires excellent drainage. Waterlogging can damage crops.` : ''}

**Task:**
Generate realistic predictive analytics based on agricultural knowledge for ${state}${season ? ` during ${season} season` : ''}. Consider:
1. Common crops grown in ${state}
2. How soil conditions (especially P=${P}) affect yields
3. Climate suitability for different crops
4. Realistic yield expectations given the constraints
5. Growth trends based on modern farming practices
6. Seasonal variations

**Response Format (JSON only, no markdown):**
{
  "totalCrops": 12,
  "averageYield": 2500.5,
  "bestPerformingCrop": "Crop Name",
  "bestCropAverageYield": 3200.0,
  "growthRate": 3.5,
  "seasonalTrends": [
    {
      "season": "${season || 'Kharif'}",
      "value": "2800.50 kg/ha",
      "records": 25,
      "averageYield": 2800.5
    },
    {
      "season": "Rabi",
      "value": "2200.00 kg/ha",
      "records": 20,
      "averageYield": 2200.0
    }
  ],
  "insights": [
    {
      "type": "success|warning|info",
      "title": "Insight Title",
      "message": "Detailed insight message explaining the analysis",
      "crops": [
        {
          "crop": "Crop Name",
          "avgYield": 3000.0
        }
      ]
    }
  ],
  "dataQuality": "AI Generated",
  "aiReasoning": "Analytics generated using agricultural knowledge for ${state} considering soil conditions (N=${N}, P=${P}, K=${K}, pH=${ph}) and climate (${temperature}°C, ${humidity}% humidity, ${rainfall}mm rainfall). ${P < 15 ? 'Note: Low phosphorus will limit yields unless amended.' : ''}"
}

**Critical Requirements:**
- Account for P=${P} deficiency in ALL yield estimates (reduce by 20-40% if P < 15)
- Use realistic yields based on ${state} agricultural data
- Include 3-5 seasonal trends if ${season ? 'season is specified' : 'multiple seasons are common'}
- Provide top 5 crops with yield estimates considering soil constraints
- Growth rate should reflect modern farming trends (typically 2-5% positive)
- Include actionable insights about soil amendments needed
- Return ONLY valid JSON, no markdown formatting`;

          const result = await model.generateContent(aiPrompt);
          const response = await result.response;
          let responseText = response.text().trim();

          // Clean up the response
          if (responseText.startsWith('```json')) {
            responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
          } else if (responseText.startsWith('```')) {
            responseText = responseText.replace(/```\n?/g, '');
          }

          const aiAnalytics = JSON.parse(responseText);

          return res.json({
            state: state,
            season: season || 'All Seasons',
            totalCrops: aiAnalytics.totalCrops || 0,
            averageYield: aiAnalytics.averageYield || 0,
            bestPerformingCrop: aiAnalytics.bestPerformingCrop || 'N/A',
            bestCropAverageYield: aiAnalytics.bestCropAverageYield || 0,
            growthRate: aiAnalytics.growthRate || 0,
            seasonalTrends: aiAnalytics.seasonalTrends || [],
            insights: aiAnalytics.insights || [
              {
                type: 'info',
                title: 'AI-Generated Analytics',
                message: aiAnalytics.aiReasoning || 'Analytics generated using AI based on your location and soil conditions.'
              }
            ],
            dataQuality: 'AI Generated',
            aiGenerated: true,
            aiReasoning: aiAnalytics.aiReasoning || 'Generated using agricultural knowledge for your region and conditions.'
          });
        }
      } catch (aiError) {
        console.error('AI analytics generation error:', aiError);
        // Fall through to return basic response
      }

      // Fallback if AI fails
      return res.json({
        state: state,
        season: season || 'All Seasons',
        totalCrops: 0,
        averageYield: 0,
        bestPerformingCrop: 'N/A',
        bestCropAverageYield: 0,
        growthRate: 0,
        seasonalTrends: [],
        insights: [
          {
            type: 'warning',
            title: 'No Data Available',
            message: `No yield data found for ${state}${season ? ` in ${season} season` : ''}. Please use Crop Recommendations to get AI-powered suggestions based on your soil and climate conditions.`
          }
        ],
        dataQuality: 'Low'
      });
    }

    // Calculate analytics
    const totalCrops = new Set(yieldData.map(d => d.crop)).size;
    const totalYield = yieldData.reduce((sum, d) => sum + (d.yield || 0), 0);
    const averageYield = totalYield / yieldData.length;

    // Find best performing crop
    const cropStats = {};
    yieldData.forEach(record => {
      if (!cropStats[record.crop]) {
        cropStats[record.crop] = {
          totalYield: 0,
          count: 0,
          years: []
        };
      }
      if (record.yield) {
        cropStats[record.crop].totalYield += record.yield;
        cropStats[record.crop].count += 1;
        cropStats[record.crop].years.push(record.year);
      }
    });

    let bestPerformingCrop = 'N/A';
    let bestCropAverageYield = 0;
    let bestCropData = null;

    Object.entries(cropStats).forEach(([crop, stats]) => {
      if (stats.count > 0) {
        const avgYield = stats.totalYield / stats.count;
        if (avgYield > bestCropAverageYield) {
          bestCropAverageYield = avgYield;
          bestPerformingCrop = crop;
          bestCropData = stats;
        }
      }
    });

    // Calculate growth rate (comparing last 3 years vs previous 3 years)
    const sortedByYear = yieldData.sort((a, b) => b.year - a.year);
    const recentYears = sortedByYear.slice(0, Math.min(3, sortedByYear.length));
    const olderYears = sortedByYear.slice(3, Math.min(6, sortedByYear.length));
    
    let growthRate = 0;
    if (recentYears.length > 0 && olderYears.length > 0) {
      const recentAvg = recentYears.reduce((sum, d) => sum + (d.yield || 0), 0) / recentYears.length;
      const olderAvg = olderYears.reduce((sum, d) => sum + (d.yield || 0), 0) / olderYears.length;
      if (olderAvg > 0) {
        growthRate = ((recentAvg - olderAvg) / olderAvg) * 100;
      }
    }

    // Seasonal trends
    const seasonalData = {};
    yieldData.forEach(record => {
      const seasonKey = record.season || 'Unknown';
      if (!seasonalData[seasonKey]) {
        seasonalData[seasonKey] = {
          totalYield: 0,
          count: 0,
          records: 0
        };
      }
      if (record.yield) {
        seasonalData[seasonKey].totalYield += record.yield;
        seasonalData[seasonKey].count += 1;
      }
      seasonalData[seasonKey].records += 1;
    });

    const seasonalTrends = Object.entries(seasonalData)
      .map(([season, stats]) => ({
        season: season,
        value: stats.count > 0 ? `${(stats.totalYield / stats.count).toFixed(2)} kg/ha` : 'N/A',
        records: stats.records,
        averageYield: stats.count > 0 ? stats.totalYield / stats.count : 0
      }))
      .sort((a, b) => b.averageYield - a.averageYield);

    // Generate insights
    const insights = [];

    // Top performing crops insight
    const topCrops = Object.entries(cropStats)
      .map(([crop, stats]) => ({
        crop: crop,
        avgYield: stats.count > 0 ? stats.totalYield / stats.count : 0,
        count: stats.count
      }))
      .filter(c => c.count >= 2) // At least 2 records
      .sort((a, b) => b.avgYield - a.avgYield)
      .slice(0, 5);

    if (topCrops.length > 0) {
      insights.push({
        type: 'success',
        title: 'Top Performing Crops',
        message: `Based on historical data for ${state}${season ? ` in ${season} season` : ''}, these crops have shown the best average yields.`,
        crops: topCrops
      });
    }

    // Growth trend insight
    if (Math.abs(growthRate) > 5) {
      insights.push({
        type: growthRate > 0 ? 'success' : 'warning',
        title: growthRate > 0 ? 'Positive Growth Trend' : 'Declining Yield Trend',
        message: growthRate > 0 
          ? `Yields have increased by ${growthRate.toFixed(1)}% in recent years compared to previous periods.`
          : `Yields have decreased by ${Math.abs(growthRate).toFixed(1)}% in recent years. Consider reviewing farming practices.`
      });
    }

    // Data quality assessment
    let dataQuality = 'Low';
    if (yieldData.length >= 50) {
      dataQuality = 'High';
    } else if (yieldData.length >= 20) {
      dataQuality = 'Medium';
    }

    // Data coverage insight
    if (yieldData.length < 10) {
      insights.push({
        type: 'info',
        title: 'Limited Data Available',
        message: `Only ${yieldData.length} records found. For more accurate analytics, consider using crop recommendations which use comprehensive AI analysis.`
      });
    }

    res.json({
      state: state,
      season: season || 'All Seasons',
      totalCrops: totalCrops,
      averageYield: averageYield,
      bestPerformingCrop: bestPerformingCrop,
      bestCropAverageYield: bestCropAverageYield,
      growthRate: growthRate,
      seasonalTrends: seasonalTrends,
      insights: insights,
      dataQuality: dataQuality,
      totalRecords: yieldData.length
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ 
      message: 'Failed to load analytics', 
      error: error.message 
    });
  }
});

module.exports = router;





