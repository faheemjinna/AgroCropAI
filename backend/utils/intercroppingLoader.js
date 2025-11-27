const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Intercropping data cache
let intercroppingDataCache = null;

/**
 * Load and parse Excel file for intercropping data
 * @returns {Promise<Array>} Array of intercropping records
 */
async function loadIntercroppingData() {
  if (intercroppingDataCache !== null) {
    return intercroppingDataCache;
  }

  let filePath = null;
  const possiblePaths = [
    path.join(__dirname, '../data/Agrocrop_DB_3_India.xlsx'),
    path.join(__dirname, '../../backend/data/Agrocrop_DB_3_India.xlsx'),
    path.join(process.cwd(), 'backend/data/Agrocrop_DB_3_India.xlsx'),
    path.join(process.cwd(), 'data/Agrocrop_DB_3_India.xlsx'),
  ];

  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      filePath = possiblePath;
      break;
    }
  }

  if (!filePath) {
    console.warn('Intercropping Excel file not found. Intercropping features will be limited.');
    intercroppingDataCache = [];
    return intercroppingDataCache;
  }

  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    // Parse and normalize the data
    const intercroppingRecords = data.map((row, index) => {
      // Handle various column name variations
      const crop1 = row['Crop 1'] || row['Crop1'] || row['Primary Crop'] || row['PrimaryCrop'] || row['Crop'] || '';
      const crop2 = row['Crop 2'] || row['Crop2'] || row['Secondary Crop'] || row['SecondaryCrop'] || row['Companion Crop'] || row['CompanionCrop'] || '';
      const compatibility = row['Compatibility'] || row['Compatible'] || row['Status'] || row['Match'] || 'Unknown';
      const benefits = row['Benefits'] || row['Benefit'] || row['Advantages'] || row['Advantage'] || '';
      const spacing = row['Spacing'] || row['Spacing Ratio'] || row['SpacingRatio'] || row['Ratio'] || '';
      const season = row['Season'] || row['Best Season'] || row['BestSeason'] || '';
      const state = row['State'] || row['States'] || row['Region'] || '';
      const notes = row['Notes'] || row['Note'] || row['Remarks'] || row['Remark'] || '';

      return {
        id: index,
        crop1: String(crop1).trim(),
        crop2: String(crop2).trim(),
        compatibility: String(compatibility).trim().toLowerCase(),
        benefits: String(benefits).trim(),
        spacing: String(spacing).trim(),
        season: String(season).trim(),
        state: String(state).trim(),
        notes: String(notes).trim(),
        // Additional fields that might be in the Excel
        npk_requirements: row['NPK Requirements'] || row['NPK'] || '',
        soil_type: row['Soil Type'] || row['SoilType'] || row['Soil'] || '',
        ph_range: row['pH Range'] || row['pH'] || row['pH Range'] || '',
        water_requirements: row['Water Requirements'] || row['Water'] || '',
      };
    }).filter(record => record.crop1 && record.crop2); // Filter out empty records

    intercroppingDataCache = intercroppingRecords;
    console.log(`✓ Loaded ${intercroppingRecords.length} intercropping records from Excel`);
    return intercroppingRecords;
  } catch (error) {
    console.error('Error loading intercropping data:', error);
    intercroppingDataCache = [];
    return intercroppingDataCache;
  }
}

/**
 * Get cached intercropping data
 * @returns {Array|null} Cached data or null
 */
function getCachedIntercroppingData() {
  return intercroppingDataCache;
}

/**
 * Find compatible crops for intercropping
 * @param {string} primaryCrop - Primary crop name
 * @param {string} state - State name (optional)
 * @param {string} season - Season (optional)
 * @param {Object} soilMetrics - Soil metrics (optional, for AI enhancement)
 * @param {boolean} useAI - Whether to use AI for additional suggestions
 * @returns {Array} Array of compatible crops
 */
async function findCompatibleCrops(primaryCrop, state = null, season = null, soilMetrics = null, useAI = true) {
  const data = await loadIntercroppingData();
  
  // Normalize crop name for matching
  const normalizedPrimary = primaryCrop.toLowerCase().trim();
  
  let compatible = data.filter(record => {
    const crop1Norm = (record.crop1 || '').toLowerCase().trim();
    const crop2Norm = (record.crop2 || '').toLowerCase().trim();
    
    const matchesCrop = crop1Norm === normalizedPrimary || crop2Norm === normalizedPrimary;
    
    if (!matchesCrop) return false;
    
    // More flexible compatibility check
    const compatLower = (record.compatibility || '').toLowerCase();
    const isCompatible = compatLower.includes('compatible') || 
                        compatLower.includes('good') ||
                        compatLower.includes('yes') ||
                        compatLower === 'true' ||
                        compatLower.includes('suitable') ||
                        compatLower.includes('recommended') ||
                        (!compatLower.includes('not') && !compatLower.includes('incompatible') && !compatLower.includes('poor'));
    
    if (!isCompatible) return false;
    
    // Optional state filter (if state provided and record has state)
    if (state && record.state) {
      const stateNorm = state.toLowerCase().trim();
      const recordStateNorm = (record.state || '').toLowerCase().trim();
      if (recordStateNorm && !recordStateNorm.includes(stateNorm) && !stateNorm.includes(recordStateNorm)) {
        // Don't filter out if state doesn't match - just note it
      }
    }
    
    // Optional season filter (if season provided and record has season)
    if (season && record.season) {
      const seasonNorm = season.toLowerCase().trim();
      const recordSeasonNorm = (record.season || '').toLowerCase().trim();
      if (recordSeasonNorm && !recordSeasonNorm.includes(seasonNorm) && !seasonNorm.includes(recordSeasonNorm)) {
        // Don't filter out if season doesn't match - just note it
      }
    }
    
    return true;
  });

  // Return the companion crop (the one that's not the primary)
  const excelResults = compatible.map(record => {
    const companionCrop = record.crop1.toLowerCase().trim() === normalizedPrimary 
      ? record.crop2 
      : record.crop1;
    
    return {
      crop: companionCrop,
      benefits: record.benefits || `Compatible intercropping partner for ${primaryCrop}. Provides complementary benefits.`,
      spacing: record.spacing || 'Standard intercropping spacing recommended',
      notes: record.notes || `Can be grown alongside ${primaryCrop} for better land utilization.`,
      season: record.season || season || 'All seasons',
      state: record.state || state || 'All regions',
      npk_requirements: record.npk_requirements || '',
      soil_type: record.soil_type || '',
      ph_range: record.ph_range || '',
      water_requirements: record.water_requirements || '',
      source: 'excel_data'
    };
  });

  // Use AI to get additional suggestions beyond Excel data
  if (useAI && process.env.GEMINI_API_KEY) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const model = genAI.getGenerativeModel({ model: modelName });

      const soilInfo = soilMetrics ? `
**Soil Conditions:**
- Nitrogen: ${soilMetrics.N || 'N/A'} kg/ha
- Phosphorus: ${soilMetrics.P || 'N/A'} kg/ha
- Potassium: ${soilMetrics.K || 'N/A'} kg/ha
- pH: ${soilMetrics.ph || 'N/A'}
- Temperature: ${soilMetrics.temperature || 'N/A'}°C
- Humidity: ${soilMetrics.humidity || 'N/A'}%
- Rainfall: ${soilMetrics.updated_rainfall || soilMetrics.rainfall || 'N/A'}mm` : '';

      const excelCropsList = excelResults.length > 0 
        ? `\n**Already found in Excel data:** ${excelResults.map(r => r.crop).join(', ')}` 
        : '';

      const aiPrompt = `You are an expert agricultural scientist specializing in intercropping systems. Suggest compatible crops for intercropping with ${primaryCrop}${state ? ` in ${state}` : ''}${season ? ` during ${season} season` : ''}.

${soilInfo}

${excelCropsList}

**Task:**
Provide 3-5 additional compatible crops for intercropping with ${primaryCrop} that are NOT already in the Excel data list above. Consider:
1. Complementary root systems (shallow vs deep)
2. Nitrogen fixation capabilities
3. Pest and disease control benefits
4. Shade tolerance and canopy management
5. Water and nutrient requirements compatibility
6. Market value and economic benefits
7. Soil conditions provided (if available)

**Response Format (JSON only, no markdown):**
{
  "suggestions": [
    {
      "crop": "Crop Name",
      "benefits": "Detailed explanation of benefits (pest control, nitrogen fixation, shade provision, etc.)",
      "spacing": "Recommended spacing or planting ratio (e.g., '2:1 ratio', 'Alternate rows', 'Border planting')",
      "notes": "Additional notes about compatibility, timing, or management practices",
      "soil_compatibility": "How this crop matches the provided soil conditions",
      "economic_benefit": "Brief note on economic advantages"
    }
  ]
}

Important:
- Focus on crops NOT already suggested from Excel data
- Provide practical, actionable recommendations
- Consider ${state ? `regional practices in ${state}` : 'Indian agricultural practices'}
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

      const aiData = JSON.parse(responseText);
      const aiSuggestions = (aiData.suggestions || []).map(suggestion => ({
        crop: suggestion.crop,
        benefits: suggestion.benefits || `AI-recommended intercropping partner for ${primaryCrop}`,
        spacing: suggestion.spacing || 'Standard intercropping spacing',
        notes: suggestion.notes || suggestion.soil_compatibility || '',
        season: season || 'All seasons',
        state: state || 'All regions',
        source: 'ai_enhanced',
        economic_benefit: suggestion.economic_benefit || ''
      }));

      // Combine Excel and AI results, removing duplicates
      const allResults = [...excelResults];
      const excelCropNames = new Set(excelResults.map(r => r.crop.toLowerCase()));
      
      aiSuggestions.forEach(aiSuggestion => {
        if (!excelCropNames.has(aiSuggestion.crop.toLowerCase())) {
          allResults.push(aiSuggestion);
        }
      });

      return allResults;
    } catch (aiError) {
      console.error('AI intercropping enhancement error:', aiError);
      // Return Excel results if AI fails
      return excelResults;
    }
  }

  // Return Excel results if AI is disabled or not available
  return excelResults;
}

/**
 * Check if two crops are compatible for intercropping
 * @param {string} crop1 - First crop name
 * @param {string} crop2 - Second crop name
 * @returns {Object|null} Compatibility information or null
 */
async function checkCompatibility(crop1, crop2) {
  const data = await loadIntercroppingData();
  
  const match = data.find(record => {
    const hasCrop1 = record.crop1.toLowerCase() === crop1.toLowerCase() || 
                    record.crop2.toLowerCase() === crop1.toLowerCase();
    const hasCrop2 = record.crop1.toLowerCase() === crop2.toLowerCase() || 
                    record.crop2.toLowerCase() === crop2.toLowerCase();
    return hasCrop1 && hasCrop2;
  });

  if (!match) return null;

  const isCompatible = match.compatibility.includes('compatible') || 
                      match.compatibility.includes('good') ||
                      match.compatibility.includes('yes') ||
                      match.compatibility === 'true';

  return {
    compatible: isCompatible,
    benefits: match.benefits,
    spacing: match.spacing,
    notes: match.notes,
    season: match.season,
    state: match.state,
  };
}

module.exports = {
  loadIntercroppingData,
  getCachedIntercroppingData,
  findCompatibleCrops,
  checkCompatibility,
};

