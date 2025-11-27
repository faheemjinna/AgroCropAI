/**
 * Soil Compatibility Utility
 * Validates if crops can grow in given soil conditions
 */

// Crop-specific soil requirements (can be enhanced with more data)
const CROP_SOIL_REQUIREMENTS = {
  // Cereals
  'rice': {
    ph: { min: 5.0, max: 8.0, optimal: 6.0 },
    npk: { N: { min: 20, optimal: 50 }, P: { min: 10, optimal: 25 }, K: { min: 15, optimal: 30 } },
    temperature: { min: 20, max: 35, optimal: 28 },
    humidity: { min: 50, optimal: 80 },
    rainfall: { min: 100, optimal: 150 },
    soilType: ['clay', 'clay loam', 'loam'],
  },
  'wheat': {
    ph: { min: 6.0, max: 7.5, optimal: 6.5 },
    npk: { N: { min: 30, optimal: 60 }, P: { min: 15, optimal: 30 }, K: { min: 20, optimal: 40 } },
    temperature: { min: 10, max: 25, optimal: 18 },
    humidity: { min: 40, optimal: 60 },
    rainfall: { min: 50, optimal: 100 },
    soilType: ['loam', 'sandy loam', 'clay loam'],
  },
  'maize': {
    ph: { min: 5.5, max: 7.5, optimal: 6.5 },
    npk: { N: { min: 25, optimal: 50 }, P: { min: 12, optimal: 25 }, K: { min: 18, optimal: 35 } },
    temperature: { min: 18, max: 30, optimal: 24 },
    humidity: { min: 50, optimal: 70 },
    rainfall: { min: 60, optimal: 100 },
    soilType: ['loam', 'sandy loam'],
  },
  // Vegetables
  'tomato': {
    ph: { min: 6.0, max: 7.0, optimal: 6.5 },
    npk: { N: { min: 30, optimal: 60 }, P: { min: 20, optimal: 40 }, K: { min: 25, optimal: 50 } },
    temperature: { min: 18, max: 28, optimal: 22 },
    humidity: { min: 50, optimal: 70 },
    rainfall: { min: 50, optimal: 100 },
    soilType: ['loam', 'sandy loam'],
  },
  'potato': {
    ph: { min: 5.0, max: 6.5, optimal: 5.5 },
    npk: { N: { min: 25, optimal: 50 }, P: { min: 20, optimal: 40 }, K: { min: 30, optimal: 60 } },
    temperature: { min: 15, max: 25, optimal: 20 },
    humidity: { min: 60, optimal: 80 },
    rainfall: { min: 50, optimal: 100 },
    soilType: ['loam', 'sandy loam'],
  },
  'onion': {
    ph: { min: 6.0, max: 7.5, optimal: 6.5 },
    npk: { N: { min: 20, optimal: 40 }, P: { min: 15, optimal: 30 }, K: { min: 20, optimal: 40 } },
    temperature: { min: 15, max: 25, optimal: 20 },
    humidity: { min: 50, optimal: 70 },
    rainfall: { min: 50, optimal: 100 },
    soilType: ['loam', 'sandy loam'],
  },
  // Fruits
  'mango': {
    ph: { min: 5.5, max: 7.5, optimal: 6.5 },
    npk: { N: { min: 20, optimal: 40 }, P: { min: 10, optimal: 20 }, K: { min: 15, optimal: 30 } },
    temperature: { min: 20, max: 35, optimal: 28 },
    humidity: { min: 50, optimal: 70 },
    rainfall: { min: 100, optimal: 200 },
    soilType: ['loam', 'sandy loam', 'clay loam'],
  },
  'banana': {
    ph: { min: 5.5, max: 7.0, optimal: 6.0 },
    npk: { N: { min: 25, optimal: 50 }, P: { min: 15, optimal: 30 }, K: { min: 30, optimal: 60 } },
    temperature: { min: 20, max: 35, optimal: 28 },
    humidity: { min: 60, optimal: 80 },
    rainfall: { min: 100, optimal: 200 },
    soilType: ['loam', 'clay loam'],
  },
  // Default requirements for unknown crops
  'default': {
    ph: { min: 5.5, max: 7.5, optimal: 6.5 },
    npk: { N: { min: 20, optimal: 50 }, P: { min: 10, optimal: 25 }, K: { min: 15, optimal: 30 } },
    temperature: { min: 15, max: 30, optimal: 22 },
    humidity: { min: 50, optimal: 70 },
    rainfall: { min: 50, optimal: 100 },
    soilType: ['loam'],
  },
};

/**
 * Check if soil conditions are compatible with crop requirements
 * @param {string} cropName - Name of the crop
 * @param {Object} soilMetrics - Soil metrics (N, P, K, ph, temperature, humidity, rainfall)
 * @returns {Object} Compatibility assessment
 */
function checkSoilCompatibility(cropName, soilMetrics) {
  const crop = cropName.toLowerCase();
  const requirements = CROP_SOIL_REQUIREMENTS[crop] || CROP_SOIL_REQUIREMENTS.default;
  
  const compatibility = {
    compatible: true,
    score: 100,
    issues: [],
    warnings: [],
    recommendations: [],
  };

  // Check pH
  const ph = parseFloat(soilMetrics.ph);
  if (isNaN(ph)) {
    compatibility.warnings.push('pH value not provided');
  } else {
    if (ph < requirements.ph.min || ph > requirements.ph.max) {
      compatibility.compatible = false;
      compatibility.issues.push(`pH (${ph.toFixed(1)}) is outside optimal range (${requirements.ph.min}-${requirements.ph.max})`);
      compatibility.score -= 20;
    } else if (Math.abs(ph - requirements.ph.optimal) > 1) {
      compatibility.warnings.push(`pH (${ph.toFixed(1)}) is not optimal (optimal: ${requirements.ph.optimal})`);
      compatibility.score -= 5;
    }
  }

  // Check NPK
  const N = parseFloat(soilMetrics.N);
  const P = parseFloat(soilMetrics.P);
  const K = parseFloat(soilMetrics.K);

  if (!isNaN(N)) {
    if (N < requirements.npk.N.min) {
      compatibility.issues.push(`Nitrogen (${N.toFixed(1)}) is below minimum (${requirements.npk.N.min})`);
      compatibility.score -= 15;
      compatibility.recommendations.push(`Add ${(requirements.npk.N.optimal - N).toFixed(1)} kg/ha of nitrogen fertilizer`);
    } else if (N > requirements.npk.N.optimal * 1.5) {
      compatibility.warnings.push(`Nitrogen (${N.toFixed(1)}) is very high, may cause excessive vegetative growth`);
      compatibility.score -= 5;
    }
  }

  if (!isNaN(P)) {
    if (P < requirements.npk.P.min) {
      compatibility.compatible = false;
      compatibility.issues.push(`Phosphorus (${P.toFixed(1)}) is critically low (minimum: ${requirements.npk.P.min})`);
      compatibility.score -= 20;
      compatibility.recommendations.push(`Add ${(requirements.npk.P.optimal - P).toFixed(1)} kg/ha of phosphorus fertilizer (CRITICAL)`);
    } else if (P < requirements.npk.P.optimal * 0.7) {
      compatibility.warnings.push(`Phosphorus (${P.toFixed(1)}) is below optimal (optimal: ${requirements.npk.P.optimal})`);
      compatibility.score -= 10;
    }
  }

  if (!isNaN(K)) {
    if (K < requirements.npk.K.min) {
      compatibility.issues.push(`Potassium (${K.toFixed(1)}) is below minimum (${requirements.npk.K.min})`);
      compatibility.score -= 10;
      compatibility.recommendations.push(`Add ${(requirements.npk.K.optimal - K).toFixed(1)} kg/ha of potassium fertilizer`);
    }
  }

  // Check temperature
  const temperature = parseFloat(soilMetrics.temperature);
  if (!isNaN(temperature)) {
    if (temperature < requirements.temperature.min || temperature > requirements.temperature.max) {
      compatibility.compatible = false;
      compatibility.issues.push(`Temperature (${temperature.toFixed(1)}°C) is outside suitable range (${requirements.temperature.min}-${requirements.temperature.max}°C)`);
      compatibility.score -= 15;
    } else if (Math.abs(temperature - requirements.temperature.optimal) > 5) {
      compatibility.warnings.push(`Temperature (${temperature.toFixed(1)}°C) is not optimal (optimal: ${requirements.temperature.optimal}°C)`);
      compatibility.score -= 5;
    }
  }

  // Check humidity
  const humidity = parseFloat(soilMetrics.humidity);
  if (!isNaN(humidity)) {
    if (humidity < requirements.humidity.min) {
      compatibility.warnings.push(`Humidity (${humidity.toFixed(1)}%) is below optimal (optimal: ${requirements.humidity.optimal}%)`);
      compatibility.score -= 5;
    } else if (humidity > 90) {
      compatibility.warnings.push(`Humidity (${humidity.toFixed(1)}%) is very high, may cause disease issues`);
      compatibility.score -= 5;
    }
  }

  // Check rainfall
  const rainfall = parseFloat(soilMetrics.updated_rainfall || soilMetrics.rainfall);
  if (!isNaN(rainfall)) {
    if (rainfall < requirements.rainfall.min) {
      compatibility.warnings.push(`Rainfall (${rainfall.toFixed(1)}mm) is below optimal, irrigation may be needed`);
      compatibility.score -= 10;
      compatibility.recommendations.push('Consider irrigation system for consistent water supply');
    } else if (rainfall > requirements.rainfall.optimal * 2) {
      compatibility.warnings.push(`Rainfall (${rainfall.toFixed(1)}mm) is very high, ensure proper drainage`);
      compatibility.score -= 5;
    }
  }

  // Normalize score
  compatibility.score = Math.max(0, Math.min(100, compatibility.score));
  
  // Determine compatibility level
  if (compatibility.score >= 80) {
    compatibility.level = 'excellent';
  } else if (compatibility.score >= 60) {
    compatibility.level = 'good';
  } else if (compatibility.score >= 40) {
    compatibility.level = 'moderate';
  } else {
    compatibility.level = 'poor';
    compatibility.compatible = false;
  }

  return compatibility;
}

/**
 * Get soil improvement recommendations for a crop
 * @param {string} cropName - Name of the crop
 * @param {Object} soilMetrics - Current soil metrics
 * @returns {Array} Array of recommendations
 */
function getSoilImprovementRecommendations(cropName, soilMetrics) {
  const compatibility = checkSoilCompatibility(cropName, soilMetrics);
  return compatibility.recommendations;
}

module.exports = {
  checkSoilCompatibility,
  getSoilImprovementRecommendations,
  CROP_SOIL_REQUIREMENTS,
};

