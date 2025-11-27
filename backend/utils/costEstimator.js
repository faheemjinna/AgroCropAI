/**
 * Cost Estimation Utility
 * Estimates farming costs based on crop, farm size, and location
 */

// Base cost data (per hectare) - can be enhanced with real market data
const BASE_COSTS = {
  // Land preparation
  land_preparation: {
    plowing: 2000,
    harrowing: 1500,
    leveling: 1000,
  },
  // Seed costs per kg (varies by crop)
  seeds: {
    'rice': 50,
    'wheat': 40,
    'maize': 60,
    'cotton': 200,
    'sugarcane': 15,
    'potato': 80,
    'tomato': 500,
    'onion': 300,
    'chilli': 800,
    'brinjal': 400,
    'cucumber': 600,
    'watermelon': 400,
    'mango': 150,
    'banana': 20,
    'default': 100,
  },
  // Seed rate per hectare (kg/ha)
  seed_rate: {
    'rice': 40,
    'wheat': 100,
    'maize': 20,
    'cotton': 5,
    'sugarcane': 5000,
    'potato': 2000,
    'tomato': 0.5,
    'onion': 8,
    'chilli': 1,
    'brinjal': 0.5,
    'cucumber': 2,
    'watermelon': 3,
    'mango': 0, // Perennial - planting material
    'banana': 0, // Perennial - suckers
    'default': 20,
  },
  // Fertilizer costs (per kg)
  fertilizers: {
    nitrogen: 25, // Urea
    phosphorus: 35, // DAP
    potassium: 30, // MOP
    organic: 8, // Organic manure per kg
  },
  // Pesticide costs (per liter/kg)
  pesticides: {
    insecticide: 500,
    fungicide: 600,
    herbicide: 400,
    bio_pesticide: 800,
  },
  // Labor costs
  labor: {
    daily_wage: 300, // Per day
    skilled_labor: 500,
  },
  // Irrigation costs
  irrigation: {
    diesel_per_hour: 200,
    electricity_per_unit: 8,
    drip_system_maintenance: 5000, // Annual
    sprinkler_maintenance: 3000, // Annual
  },
  // Harvesting and post-harvest
  harvesting: {
    manual_per_acre: 3000,
    machine_per_acre: 5000,
    transportation: 2, // Per km per ton
    storage: 500, // Per ton per month
  },
};

/**
 * Estimate total cost for a crop
 * @param {Object} params - Parameters
 * @param {string} params.cropName - Crop name
 * @param {number} params.farmSize - Farm size in hectares
 * @param {string} params.irrigationType - Type of irrigation
 * @param {Object} params.soilMetrics - Soil metrics (N, P, K)
 * @param {string} params.state - State name
 * @param {boolean} params.includeIntercropping - Whether intercropping is included
 * @returns {Object} Cost breakdown
 */
function estimateCosts(params) {
  const {
    cropName,
    farmSize = 1,
    irrigationType = 'mixed',
    soilMetrics = {},
    state = '',
    includeIntercropping = false,
  } = params;

  const crop = cropName.toLowerCase();
  const costs = {
    land_preparation: 0,
    seeds: 0,
    fertilizers: 0,
    pesticides: 0,
    labor: 0,
    irrigation: 0,
    harvesting: 0,
    miscellaneous: 0,
    total: 0,
  };

  // Land preparation (one-time per season)
  costs.land_preparation = (
    BASE_COSTS.land_preparation.plowing +
    BASE_COSTS.land_preparation.harrowing +
    BASE_COSTS.land_preparation.leveling
  ) * farmSize;

  // Seed costs
  const seedPrice = BASE_COSTS.seeds[crop] || BASE_COSTS.seeds.default;
  const seedRate = BASE_COSTS.seed_rate[crop] || BASE_COSTS.seed_rate.default;
  costs.seeds = seedPrice * seedRate * farmSize;

  // Fertilizer costs
  // Calculate based on soil metrics and crop requirements
  const nDeficit = Math.max(0, (soilMetrics.requiredN || 100) - (soilMetrics.N || 0));
  const pDeficit = Math.max(0, (soilMetrics.requiredP || 50) - (soilMetrics.P || 0));
  const kDeficit = Math.max(0, (soilMetrics.requiredK || 50) - (soilMetrics.K || 0));

  costs.fertilizers = (
    nDeficit * BASE_COSTS.fertilizers.nitrogen +
    pDeficit * BASE_COSTS.fertilizers.phosphorus +
    kDeficit * BASE_COSTS.fertilizers.potassium
  ) * farmSize;

  // Add organic manure (recommended 10 tons/ha)
  costs.fertilizers += 10000 * BASE_COSTS.fertilizers.organic * farmSize;

  // Pesticide costs (estimated based on crop type)
  const pesticideCost = crop.includes('vegetable') || crop.includes('fruit') 
    ? BASE_COSTS.pesticides.insecticide * 2 + BASE_COSTS.pesticides.fungicide * 1.5
    : BASE_COSTS.pesticides.insecticide * 1 + BASE_COSTS.pesticides.herbicide * 1;
  costs.pesticides = pesticideCost * farmSize;

  // Labor costs
  // Estimated days per hectare: 30-60 days depending on crop
  const laborDays = crop.includes('vegetable') ? 60 : 40;
  costs.labor = BASE_COSTS.labor.daily_wage * laborDays * farmSize;

  // Irrigation costs
  if (irrigationType === 'irrigated') {
    // Drip or sprinkler system
    costs.irrigation = BASE_COSTS.irrigation.drip_system_maintenance * farmSize;
    // Water costs (estimated 1000 hours per hectare per season)
    costs.irrigation += BASE_COSTS.irrigation.electricity_per_unit * 1000 * 2 * farmSize;
  } else if (irrigationType === 'mixed') {
    // Partial irrigation
    costs.irrigation = BASE_COSTS.irrigation.diesel_per_hour * 500 * farmSize;
  } else {
    // Rainfed - minimal irrigation costs
    costs.irrigation = BASE_COSTS.irrigation.diesel_per_hour * 100 * farmSize;
  }

  // Harvesting costs
  costs.harvesting = BASE_COSTS.harvesting.manual_per_acre * (farmSize * 2.47); // Convert hectares to acres

  // Miscellaneous (tools, equipment maintenance, etc.)
  costs.miscellaneous = 5000 * farmSize;

  // Calculate total
  costs.total = Object.values(costs).reduce((sum, val) => 
    typeof val === 'number' ? sum + val : sum, 0
  );

  // If intercropping, add 30% additional cost for companion crop
  if (includeIntercropping) {
    const intercroppingCost = costs.total * 0.3;
    costs.intercropping_additional = intercroppingCost;
    costs.total += intercroppingCost;
  }

  // Round all values
  Object.keys(costs).forEach(key => {
    if (typeof costs[key] === 'number') {
      costs[key] = Math.round(costs[key]);
    }
  });

  return costs;
}

/**
 * Estimate revenue and profit
 * @param {Object} params - Parameters
 * @param {string} params.cropName - Crop name
 * @param {number} params.expectedYield - Expected yield in tons/hectare
 * @param {number} params.farmSize - Farm size in hectares
 * @param {number} params.marketPrice - Market price per ton (optional)
 * @param {Object} params.costs - Cost breakdown from estimateCosts
 * @returns {Object} Revenue and profit analysis
 */
function estimateRevenue(params) {
  const {
    cropName,
    expectedYield = 0,
    farmSize = 1,
    marketPrice = null,
    costs = {},
  } = params;

  // Default market prices (per ton) - can be enhanced with real-time data
  const defaultPrices = {
    'rice': 25000,
    'wheat': 22000,
    'maize': 18000,
    'cotton': 6000,
    'sugarcane': 3000,
    'potato': 15000,
    'tomato': 20000,
    'onion': 18000,
    'chilli': 50000,
    'brinjal': 12000,
    'cucumber': 15000,
    'watermelon': 8000,
    'mango': 30000,
    'banana': 15000,
    'default': 20000,
  };

  const crop = cropName.toLowerCase();
  const pricePerTon = marketPrice || defaultPrices[crop] || defaultPrices.default;
  
  const totalYield = expectedYield * farmSize;
  const totalRevenue = totalYield * pricePerTon;
  const totalCosts = costs.total || 0;
  const profit = totalRevenue - totalCosts;
  const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
  const roi = totalCosts > 0 ? (profit / totalCosts) * 100 : 0;

  return {
    expectedYield: Math.round(totalYield * 100) / 100,
    yieldPerHectare: Math.round(expectedYield * 100) / 100,
    pricePerTon: Math.round(pricePerTon),
    totalRevenue: Math.round(totalRevenue),
    totalCosts: Math.round(totalCosts),
    profit: Math.round(profit),
    profitMargin: Math.round(profitMargin * 100) / 100,
    roi: Math.round(roi * 100) / 100,
    breakEvenYield: totalCosts > 0 && pricePerTon > 0 
      ? Math.round((totalCosts / pricePerTon) * 100) / 100 
      : 0,
  };
}

/**
 * Get size-specific recommendations
 * @param {Object} params - Parameters
 * @param {number} params.farmSize - Farm size in hectares
 * @param {string} params.farmType - Type of farm (small/medium/large/commercial)
 * @returns {Object} Size-specific recommendations
 */
function getSizeSpecificRecommendations(params) {
  const { farmSize = 1, farmType = 'medium' } = params;

  const recommendations = {
    mechanization_level: 'manual',
    recommended_crops: [],
    spacing_advice: '',
    labor_requirements: '',
    equipment_needed: [],
    scale_benefits: '',
  };

  if (farmSize < 1) {
    // Small farm (< 1 hectare)
    recommendations.mechanization_level = 'manual';
    recommendations.recommended_crops = ['vegetables', 'horticulture', 'spices'];
    recommendations.spacing_advice = 'Use intensive spacing for maximum yield per unit area';
    recommendations.labor_requirements = 'Family labor sufficient, minimal hired labor needed';
    recommendations.equipment_needed = ['hand_tools', 'small_irrigation'];
    recommendations.scale_benefits = 'Focus on high-value crops and organic farming for better returns';
  } else if (farmSize < 5) {
    // Medium farm (1-5 hectares)
    recommendations.mechanization_level = 'semi_mechanized';
    recommendations.recommended_crops = ['cereals', 'pulses', 'vegetables', 'oilseeds'];
    recommendations.spacing_advice = 'Standard spacing with some mechanization possible';
    recommendations.labor_requirements = 'Mix of family and hired labor';
    recommendations.equipment_needed = ['tractor', 'irrigation_system', 'harvesting_tools'];
    recommendations.scale_benefits = 'Can benefit from bulk purchasing and mechanization';
  } else if (farmSize < 20) {
    // Large farm (5-20 hectares)
    recommendations.mechanization_level = 'mechanized';
    recommendations.recommended_crops = ['cereals', 'commercial_crops', 'cash_crops'];
    recommendations.spacing_advice = 'Optimize for mechanized operations';
    recommendations.labor_requirements = 'Primarily hired labor with mechanization';
    recommendations.equipment_needed = ['tractor', 'harvester', 'irrigation_system', 'storage'];
    recommendations.scale_benefits = 'Significant economies of scale, better market access';
  } else {
    // Commercial farm (> 20 hectares)
    recommendations.mechanization_level = 'fully_mechanized';
    recommendations.recommended_crops = ['cereals', 'commercial_crops', 'export_crops'];
    recommendations.spacing_advice = 'Large-scale mechanized farming with precision agriculture';
    recommendations.labor_requirements = 'Professional farm management and skilled labor';
    recommendations.equipment_needed = ['advanced_machinery', 'precision_equipment', 'storage_facilities', 'processing'];
    recommendations.scale_benefits = 'Maximum economies of scale, direct market access, export opportunities';
  }

  return recommendations;
}

module.exports = {
  estimateCosts,
  estimateRevenue,
  getSizeSpecificRecommendations,
  BASE_COSTS,
};

