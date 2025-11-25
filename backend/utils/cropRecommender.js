/**
 * Crop Recommendation Engine
 * Implements similarity matching algorithm based on CSV data
 */

/**
 * Calculate similarity score between input parameters and CSV record
 * @param {Object} input - Input parameters
 * @param {Object} record - CSV record
 * @returns {Object} Similarity scores and match details
 */
function calculateSimilarity(input, record) {
  let totalScore = 0;
  let maxScore = 0;
  const details = {};

  // 1. State match: 25%
  maxScore += 25;
  if (record.States && input.States && 
      record.States.toLowerCase() === input.States.toLowerCase()) {
    totalScore += 25;
    details.stateMatch = true;
  } else {
    details.stateMatch = false;
  }

  // 2. Season match: 20%
  maxScore += 20;
  if (record.season && input.season && 
      record.season.toLowerCase() === input.season.toLowerCase()) {
    totalScore += 20;
    details.seasonMatch = true;
  } else {
    details.seasonMatch = false;
  }

  // 3. NPK similarity: 25% (±20% tolerance)
  maxScore += 25;
  const npkScore = calculateNPKSimilarity(input, record);
  totalScore += npkScore;
  details.npkScore = npkScore;

  // 4. Climate similarity: 20% (temperature ±5°C, humidity ±15%, rainfall ±30%)
  maxScore += 20;
  const climateScore = calculateClimateSimilarity(input, record);
  totalScore += climateScore;
  details.climateScore = climateScore;

  // 5. pH compatibility: 10% (±0.5 tolerance)
  maxScore += 10;
  const phScore = calculatePHSimilarity(input, record);
  totalScore += phScore;
  details.phScore = phScore;

  const finalScore = totalScore / maxScore; // Normalize to 0-1

  return {
    score: finalScore,
    details,
    matched: finalScore > 0.3 // Minimum threshold
  };
}

/**
 * Calculate NPK similarity score (0-25 points)
 */
function calculateNPKSimilarity(input, record) {
  let score = 0;
  const tolerance = 0.20; // 20% tolerance

  // Nitrogen
  if (record.N > 0 && input.N > 0) {
    const diff = Math.abs(record.N - input.N) / input.N;
    if (diff <= tolerance) {
      score += 8.33 * (1 - diff / tolerance);
    }
  }

  // Phosphorus
  if (record.P > 0 && input.P > 0) {
    const diff = Math.abs(record.P - input.P) / input.P;
    if (diff <= tolerance) {
      score += 8.33 * (1 - diff / tolerance);
    }
  }

  // Potassium
  if (record.K > 0 && input.K > 0) {
    const diff = Math.abs(record.K - input.K) / input.K;
    if (diff <= tolerance) {
      score += 8.33 * (1 - diff / tolerance);
    }
  }

  return Math.min(25, score);
}

/**
 * Calculate climate similarity score (0-20 points)
 */
function calculateClimateSimilarity(input, record) {
  let score = 0;

  // Temperature: ±5°C tolerance
  const tempDiff = Math.abs(record.temperature - input.temperature);
  if (tempDiff <= 5) {
    score += 6.67 * (1 - tempDiff / 5);
  }

  // Humidity: ±15% tolerance
  const humidityDiff = Math.abs(record.humidity - input.humidity);
  if (humidityDiff <= 15) {
    score += 6.67 * (1 - humidityDiff / 15);
  }

  // Rainfall: ±30% tolerance
  const rainfall = record.updated_rainfall || record.rainfall || 0;
  if (rainfall > 0 && input.updated_rainfall > 0) {
    const rainfallDiff = Math.abs(rainfall - input.updated_rainfall) / input.updated_rainfall;
    if (rainfallDiff <= 0.30) {
      score += 6.67 * (1 - rainfallDiff / 0.30);
    }
  }

  return Math.min(20, score);
}

/**
 * Calculate pH similarity score (0-10 points)
 */
function calculatePHSimilarity(input, record) {
  const phDiff = Math.abs(record.ph - input.ph);
  if (phDiff <= 0.5) {
    return 10 * (1 - phDiff / 0.5);
  }
  return 0;
}

/**
 * Get suitability factor label based on score percentage
 */
function getSuitabilityLabel(score, maxScore) {
  const percentage = (score / maxScore) * 100;
  if (percentage >= 80) return 'excellent';
  if (percentage >= 60) return 'good';
  if (percentage >= 40) return 'moderate';
  return 'poor';
}

/**
 * Analyze CSV data and generate crop recommendations
 * @param {Object} input - Input parameters
 * @param {Array} csvData - CSV records
 * @returns {Object} Recommendations and statistics
 */
function generateRecommendations(input, csvData) {
  // Filter records by state (if provided)
  let filteredData = csvData;
  if (input.States) {
    filteredData = csvData.filter(r => 
      r.States && r.States.toLowerCase() === input.States.toLowerCase()
    );
  }

  // Group by crop label
  const cropGroups = {};
  
  filteredData.forEach(record => {
    const cropName = record.label || 'Unknown';
    if (!cropGroups[cropName]) {
      cropGroups[cropName] = [];
    }
    cropGroups[cropName].push(record);
  });

  // Calculate similarity for each crop
  const cropScores = [];

  Object.keys(cropGroups).forEach(cropName => {
    const records = cropGroups[cropName];
    const similarities = records.map(record => ({
      record,
      similarity: calculateSimilarity(input, record)
    }));

    // Filter matches above threshold
    const matches = similarities.filter(s => s.similarity.matched);
    
    if (matches.length === 0) return;

    // Calculate average similarity score
    const avgScore = matches.reduce((sum, m) => sum + m.similarity.score, 0) / matches.length;

    // Calculate average NPK and climate from matching records
    const avgN = matches.reduce((sum, m) => sum + m.record.N, 0) / matches.length;
    const avgP = matches.reduce((sum, m) => sum + m.record.P, 0) / matches.length;
    const avgK = matches.reduce((sum, m) => sum + m.record.K, 0) / matches.length;
    const avgTemp = matches.reduce((sum, m) => sum + m.record.temperature, 0) / matches.length;
    const avgHumidity = matches.reduce((sum, m) => sum + m.record.humidity, 0) / matches.length;
    const avgRainfall = matches.reduce((sum, m) => sum + (m.record.updated_rainfall || m.record.rainfall || 0), 0) / matches.length;

    // Get unique states
    const statesFound = [...new Set(records.map(r => r.States).filter(Boolean))];

    // Calculate suitability factors
    const npkScore = matches.reduce((sum, m) => sum + m.similarity.details.npkScore, 0) / matches.length;
    const climateScore = matches.reduce((sum, m) => sum + m.similarity.details.climateScore, 0) / matches.length;
    const phScore = matches.reduce((sum, m) => sum + m.similarity.details.phScore, 0) / matches.length;
    
    // Rainfall match (from climate score)
    const rainfallScore = climateScore * 0.33; // Part of climate score
    
    // Regional success (based on number of matching records)
    const regionalSuccess = matches.length >= 10 ? 'high' : 
                           matches.length >= 5 ? 'medium' : 'low';
    
    // Season match
    const seasonMatches = matches.filter(m => m.similarity.details.seasonMatch).length;
    const seasonMatchRatio = seasonMatches / matches.length;
    const seasonMatch = seasonMatchRatio >= 0.8 ? 'perfect' :
                       seasonMatchRatio >= 0.6 ? 'good' :
                       seasonMatchRatio >= 0.4 ? 'moderate' : 'poor';

    cropScores.push({
      cropName,
      confidenceScore: avgScore,
      matchingRecords: matches.length,
      statesFound,
      avgNPK: { N: avgN, P: avgP, K: avgK },
      avgClimate: { temp: avgTemp, humidity: avgHumidity, rainfall: avgRainfall },
      suitabilityFactors: {
        npkMatch: getSuitabilityLabel(npkScore, 25),
        climateMatch: getSuitabilityLabel(climateScore, 20),
        rainfallMatch: getSuitabilityLabel(rainfallScore, 6.67),
        regionalSuccess,
        seasonMatch,
        phMatch: getSuitabilityLabel(phScore, 10)
      },
      allRecords: records
    });
  });

  // Sort by confidence score (descending)
  cropScores.sort((a, b) => b.confidenceScore - a.confidenceScore);

  // Get top 10
  const topCrops = cropScores.slice(0, 10);

  // Generate recommendations with reasoning
  const recommendations = topCrops.map((crop, index) => {
    const reasoning = generateReasoning(input, crop, index);
    
    return {
      rank: index + 1,
      crop_name: crop.cropName,
      confidence_score: parseFloat(crop.confidenceScore.toFixed(3)),
      reasoning,
      csv_evidence: {
        matching_records: crop.matchingRecords,
        states_found: crop.statesFound,
        avg_npk_in_data: `N=${Math.round(crop.avgNPK.N)}, P=${Math.round(crop.avgNPK.P)}, K=${Math.round(crop.avgNPK.K)}`,
        avg_climate_in_data: `Temp=${crop.avgClimate.temp.toFixed(1)}°C, Humidity=${crop.avgClimate.humidity.toFixed(1)}%, Rainfall=${crop.avgClimate.rainfall.toFixed(1)}mm`
      },
      suitability_factors: crop.suitabilityFactors
    };
  });

  // Generate statistics
  const stateMatches = input.States ? 
    csvData.filter(r => r.States && r.States.toLowerCase() === input.States.toLowerCase()).length : 
    csvData.length;
  
  const seasonMatches = input.season ?
    csvData.filter(r => r.season && r.season.toLowerCase() === input.season.toLowerCase()).length :
    csvData.length;

  const cropsFound = [...new Set(csvData.map(r => r.label).filter(Boolean))];

  const analysisSummary = `Analyzed ${csvData.length} records from CSV. ` +
    `Found ${topCrops.length} crops with matching conditions. ` +
    (input.States ? `State filter: ${input.States}. ` : '') +
    (input.season ? `Season filter: ${input.season}. ` : '') +
    `Top recommendations are ranked by similarity score.`;

  return {
    recommendations,
    analysis_summary: analysisSummary,
    data_statistics: {
      total_records_analyzed: csvData.length,
      matching_state_records: stateMatches,
      matching_season_records: seasonMatches,
      crops_found_in_data: cropsFound
    }
  };
}

/**
 * Generate reasoning text for a crop recommendation
 */
function generateReasoning(input, crop, rank) {
  const parts = [];

  // NPK comparison
  const npkDiff = {
    N: Math.abs(crop.avgNPK.N - input.N) / input.N,
    P: Math.abs(crop.avgNPK.P - input.P) / input.P,
    K: Math.abs(crop.avgNPK.K - input.K) / input.K
  };
  
  const avgNPKDiff = (npkDiff.N + npkDiff.P + npkDiff.K) / 3;
  
  if (avgNPKDiff < 0.15) {
    parts.push(`The input NPK (N=${input.N}, P=${input.P}, K=${input.K}) closely matches the average successful NPK for ${crop.cropName} (N=${Math.round(crop.avgNPK.N)}, P=${Math.round(crop.avgNPK.P)}, K=${Math.round(crop.avgNPK.K)}).`);
  } else if (avgNPKDiff < 0.25) {
    parts.push(`The input NPK values are reasonably close to the average successful NPK for ${crop.cropName}.`);
  } else {
    parts.push(`The input NPK values show some variation from the average successful NPK for ${crop.cropName}.`);
  }

  // Climate comparison
  const tempDiff = Math.abs(crop.avgClimate.temp - input.temperature);
  const humidityDiff = Math.abs(crop.avgClimate.humidity - input.humidity);
  const rainfallDiff = Math.abs(crop.avgClimate.rainfall - input.updated_rainfall) / input.updated_rainfall;

  if (tempDiff <= 3 && humidityDiff <= 10 && rainfallDiff <= 0.2) {
    parts.push(`Climate conditions (temperature, humidity, rainfall) align excellently with successful ${crop.cropName} cultivation.`);
  } else {
    parts.push(`Climate conditions show moderate alignment with ${crop.cropName} requirements.`);
  }

  // Regional success
  if (crop.matchingRecords >= 10) {
    parts.push(`Found ${crop.matchingRecords} matching records, indicating strong regional success for ${crop.cropName}.`);
  } else if (crop.matchingRecords >= 5) {
    parts.push(`Found ${crop.matchingRecords} matching records in the data for ${crop.cropName}.`);
  } else {
    parts.push(`Found ${crop.matchingRecords} matching records for ${crop.cropName}.`);
  }

  // Season match
  if (crop.suitabilityFactors.seasonMatch === 'perfect') {
    parts.push(`Season match is perfect for ${crop.cropName}.`);
  } else if (crop.suitabilityFactors.seasonMatch === 'good') {
    parts.push(`Season compatibility is good for ${crop.cropName}.`);
  }

  return parts.join(' ');
}

module.exports = {
  generateRecommendations,
  calculateSimilarity,
};

