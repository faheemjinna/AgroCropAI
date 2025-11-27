import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { FiBarChart2, FiTrendingUp, FiCrop, FiCalendar, FiDroplet, FiCloud, FiMapPin } from 'react-icons/fi';
import '../App.css';

const YieldPrediction = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [overallAnalysis, setOverallAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [formData, setFormData] = useState({
    cropName: location.state?.cropName || user?.farmDetails?.selectedCrop || '',
    season: user?.soilMetrics?.season || 'Kharif',
    expectedRainfall: user?.soilMetrics?.updated_rainfall || '',
    expectedTemperature: user?.soilMetrics?.temperature || '',
    farmSize: user?.farmDetails?.farmSize || '',
    state: user?.soilMetrics?.States || user?.location?.state || '',
  });

  const seasons = ['Kharif', 'Rabi', 'Zaid', 'Summer', 'Winter', 'Spring', 'Autumn'];

  // Prefill from saved soil metrics and selected crop when user changes
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        cropName: prev.cropName || user?.farmDetails?.selectedCrop || '',
        season: user?.soilMetrics?.season || 'Kharif',
        expectedRainfall: user?.soilMetrics?.updated_rainfall || prev.expectedRainfall,
        expectedTemperature: user?.soilMetrics?.temperature || prev.expectedTemperature,
        farmSize: user?.farmDetails?.farmSize || prev.farmSize,
      }));
    }
  }, [user?.soilMetrics, user?.farmDetails]);

  // Handle crop name from navigation state and auto-submit
  useEffect(() => {
    if (location.state?.cropName && location.state?.autoSubmit) {
      const newFormData = {
        cropName: location.state.cropName,
        state: location.state.state || formData.state || user?.soilMetrics?.States || user?.location?.state || '',
        season: location.state.season || formData.season || user?.soilMetrics?.season || 'Kharif',
        expectedRainfall: formData.expectedRainfall,
        expectedTemperature: formData.expectedTemperature,
        farmSize: formData.farmSize,
      };
      setFormData(newFormData);
      
      // Auto-submit after a short delay to ensure form is updated
      const timer = setTimeout(() => {
        if (newFormData.cropName && newFormData.state) {
          handleSubmit(null, newFormData);
        }
      }, 300);
      
      return () => clearTimeout(timer);
    } else if (location.state?.cropName) {
      setFormData(prev => ({
        ...prev,
        cropName: location.state.cropName,
      }));
    }
  }, [location.state]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e, dataToUse = null) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    
    const data = dataToUse || formData;
    
    if (!data.cropName || !data.state) {
      toast.error('Crop name and state are required');
      return;
    }

    setLoading(true);
    setPrediction(null);
    
    try {
      const params = new URLSearchParams({
        crop: data.cropName,
        state: data.state,
        predictYears: '5',
      });
      
      if (data.season) {
        params.append('season', data.season);
      }

      const response = await api.get(`/crops/yield-data?${params.toString()}`);
      setPrediction(response.data);
      toast.success('Yield prediction generated successfully!');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.detail || 'Failed to predict yield';
      toast.error(errorMsg);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOverallAnalysis = async () => {
    if (!formData.state) {
      toast.error('State is required for overall analysis');
      return;
    }

    // Get soil parameters from user profile or form
    const soilParams = {
      N: user?.soilMetrics?.N || 50,
      P: user?.soilMetrics?.P || 20,
      K: user?.soilMetrics?.K || 30,
      temperature: formData.expectedTemperature || user?.soilMetrics?.temperature || 25,
      humidity: user?.soilMetrics?.humidity || 70,
      ph: user?.soilMetrics?.ph || 6.5,
      updated_rainfall: formData.expectedRainfall || user?.soilMetrics?.updated_rainfall || 100
    };

    // Validate required parameters
    if (!soilParams.N || !soilParams.P || !soilParams.K || 
        !soilParams.temperature || !soilParams.humidity || 
        !soilParams.ph || !soilParams.updated_rainfall) {
      toast.error('Please ensure all soil and climate parameters are available. You may need to update your soil metrics first.');
      return;
    }

    setAnalyzing(true);
    setOverallAnalysis(null);

    try {
      const requestData = {
        state: formData.state,
        season: formData.season || 'Kharif',
        ...soilParams
      };

      const response = await api.post('/crops/overall-analysis', requestData);
      setOverallAnalysis(response.data);
      toast.success('Comprehensive overall analysis generated successfully!');
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.detail || 'Failed to generate overall analysis';
      toast.error(errorMsg);
      console.error('Error:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Yield Prediction</h1>
        <p className="page-subtitle">Predict crop yields using advanced AI models and historical data</p>
      </div>

      <div 
        className="card" 
        style={{ marginBottom: '30px' }}
      >
        <div className="card-header">
          <div className="card-header-icon">
            <FiBarChart2 size={24} />
          </div>
          <h3 className="card-title">Prediction Parameters</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cropName">
                <FiCrop size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Crop Name
              </label>
              <input
                type="text"
                id="cropName"
                name="cropName"
                value={formData.cropName}
                onChange={handleChange}
                placeholder="e.g., Wheat, Rice, Corn"
                required
                list="crop-suggestions"
              />
              <datalist id="crop-suggestions">
                {/* Suggestions can be added here if needed */}
              </datalist>
            </div>

            <div className="form-group">
              <label htmlFor="state">
                <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                State
              </label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="e.g., Maharashtra, Kerala"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="season">
                <FiCalendar size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Season
              </label>
              <select
                id="season"
                name="season"
                value={formData.season}
                onChange={handleChange}
                required
              >
                <option value="">Select Season</option>
                {seasons.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="expectedRainfall">
                <FiCloud size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Expected Rainfall (mm)
              </label>
              <input
                type="number"
                id="expectedRainfall"
                name="expectedRainfall"
                value={formData.expectedRainfall}
                onChange={handleChange}
                placeholder="Expected rainfall"
                step="0.1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="expectedTemperature">Expected Temperature (°C)</label>
              <input
                type="number"
                id="expectedTemperature"
                name="expectedTemperature"
                value={formData.expectedTemperature}
                onChange={handleChange}
                placeholder="Expected temperature"
                step="0.1"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="farmSize">Farm Size (acres/hectares)</label>
            <input
              type="number"
              id="farmSize"
              name="farmSize"
              value={formData.farmSize}
              onChange={handleChange}
              placeholder="Farm size"
              step="0.01"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
          >
            {loading ? 'Predicting Yield...' : 'Predict Yield'}
          </button>
        </form>

        <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border-color)' }}>
          <button 
            type="button"
            onClick={handleOverallAnalysis}
            className="btn btn-primary btn-block" 
            disabled={analyzing || !formData.state}
          >
            {analyzing ? 'Performing Comprehensive Analysis...' : 'Get Comprehensive Overall Analysis'}
          </button>
          <p style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center' }}>
            Get a curated top 10 crops with detailed yield estimates, fertilizer requirements, economic viability, and risk assessment based on your soil and climate conditions
          </p>
        </div>
      </div>

      {overallAnalysis && overallAnalysis.curated_top10 && (
        <>
          {/* Summary Analysis */}
          {overallAnalysis.summary_analysis && (
            <div className="card" style={{ marginBottom: '30px' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiBarChart2 size={24} />
                </div>
                <h3 className="card-title">Summary Analysis</h3>
              </div>
              <div style={{ padding: '20px' }}>
                {overallAnalysis.summary_analysis.overall_condition_assessment && (
                  <div style={{ marginBottom: '20px', padding: '15px', background: 'var(--green-gradient-light)', borderRadius: '8px' }}>
                    <h4 style={{ marginBottom: '10px', color: 'var(--text-primary)' }}>Overall Condition Assessment</h4>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>{overallAnalysis.summary_analysis.overall_condition_assessment}</p>
                  </div>
                )}
                
                {overallAnalysis.summary_analysis.top3_recommended_crops && (
                  <div style={{ marginBottom: '20px' }}>
                    <h4 style={{ marginBottom: '10px', color: 'var(--text-primary)' }}>Top 3 Recommended Crops</h4>
                    {overallAnalysis.summary_analysis.top3_recommended_crops.map((crop, idx) => (
                      <div key={idx} style={{ padding: '10px', marginBottom: '8px', background: 'var(--bg-tertiary)', borderRadius: '6px' }}>
                        <strong style={{ color: 'var(--primary-green)' }}>{crop.crop}:</strong> {crop.rationale}
                      </div>
                    ))}
                  </div>
                )}

                {overallAnalysis.summary_analysis.critical_warnings && overallAnalysis.summary_analysis.critical_warnings.length > 0 && (
                  <div style={{ marginBottom: '20px', padding: '15px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', borderLeft: '4px solid #ef4444' }}>
                    <h4 style={{ marginBottom: '10px', color: '#dc2626' }}>⚠️ Critical Warnings</h4>
                    <ul style={{ margin: 0, paddingLeft: '20px', color: '#555' }}>
                      {overallAnalysis.summary_analysis.critical_warnings.map((warning, idx) => (
                        <li key={idx} style={{ marginBottom: '5px' }}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {overallAnalysis.summary_analysis.recommended_soil_improvement && (
                  <div style={{ marginBottom: '20px', padding: '15px', background: 'var(--green-gradient-light)', borderRadius: '8px' }}>
                    <h4 style={{ marginBottom: '10px', color: 'var(--primary-green)' }}>Recommended Soil Improvement Strategy</h4>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>{overallAnalysis.summary_analysis.recommended_soil_improvement}</p>
                  </div>
                )}

                {overallAnalysis.summary_analysis.estimated_total_investment && (
                  <div style={{ padding: '15px', background: 'var(--green-gradient-light)', borderRadius: '8px' }}>
                    <h4 style={{ marginBottom: '10px', color: 'var(--text-primary)' }}>Estimated Total Investment (Top 3 Crops)</h4>
                    <p style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '600' }}>
                      {overallAnalysis.summary_analysis.estimated_total_investment.top3_crops}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Curated Top 10 */}
          <div className="card" style={{ marginBottom: '30px' }}>
            <div className="card-header">
              <div className="card-header-icon">
                <FiTrendingUp size={24} />
              </div>
              <h3 className="card-title">Curated Top 10 Crops - Comprehensive Analysis</h3>
            </div>
            <div style={{ padding: '20px' }}>
              {overallAnalysis.curated_top10.map((crop, index) => (
                <div 
                  key={index}
                  style={{
                    marginBottom: '30px',
                    padding: '20px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    background: index < 3 ? 'var(--green-gradient-light)' : 'var(--bg-secondary)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <div>
                      <h3 style={{ margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ 
                          background: 'var(--green-gradient)',
                          color: 'white',
                          padding: '6px 12px',
                          borderRadius: '20px',
                          fontSize: '14px',
                          fontWeight: 'bold'
                        }}>
                          #{crop.rank}
                        </span>
                        {crop.crop_name}
                        {crop.scientific_name && (
                          <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'normal', fontStyle: 'italic' }}>
                            ({crop.scientific_name})
                          </span>
                        )}
                      </h3>
                      <div style={{ marginTop: '5px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ 
                          padding: '4px 10px',
                          background: crop.final_confidence_score > 0.7 ? 'var(--primary-green)' : crop.final_confidence_score > 0.5 ? '#f59e0b' : '#ef4444',
                          color: 'white',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          Confidence: {(crop.final_confidence_score * 100).toFixed(1)}%
                        </span>
                        <span style={{
                          padding: '4px 10px',
                          background: crop.data_support_level === 'Strong' ? 'var(--primary-green)' : 
                                     crop.data_support_level === 'Moderate' ? '#f59e0b' : '#ef4444',
                          color: 'white',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {crop.data_support_level} Data Support
                        </span>
                        {crop.investment_level === 'High' && (
                          <span style={{
                            padding: '4px 10px',
                            background: '#ef4444',
                            color: 'white',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            ⚠️ High Investment Required
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Yield Range */}
                  {crop.expected_yield_range && (
                    <div style={{ marginBottom: '15px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Expected Yield Range:</strong>
                      <div style={{ marginTop: '5px', color: 'var(--text-secondary)' }}>
                        <div>📉 Low: {crop.expected_yield_range.low_scenario}</div>
                        <div>📈 High: {crop.expected_yield_range.high_scenario}</div>
                      </div>
                    </div>
                  )}

                  {/* Fertilizer Requirements */}
                  {crop.fertilizer_amendment_requirements && (
                    <div style={{ marginBottom: '15px', padding: '12px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', borderLeft: '3px solid #ef4444' }}>
                      <strong style={{ color: '#333' }}>Fertilizer Amendment Requirements:</strong>
                      <div style={{ marginTop: '5px', color: 'var(--text-secondary)' }}>
                        <div>N: {crop.fertilizer_amendment_requirements.nitrogen}</div>
                        <div style={{ fontWeight: '600', color: '#dc2626' }}>P: {crop.fertilizer_amendment_requirements.phosphorus}</div>
                        <div>K: {crop.fertilizer_amendment_requirements.potassium}</div>
                        {crop.fertilizer_amendment_requirements.estimated_annual_cost_inr && (
                          <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #ddd', fontWeight: '600' }}>
                            Estimated Annual Cost: ₹{crop.fertilizer_amendment_requirements.estimated_annual_cost_inr.toLocaleString()}/hectare
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Yield Limiting Factors */}
                  {crop.yield_limiting_factors && crop.yield_limiting_factors.length > 0 && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong style={{ color: '#333' }}>Yield Limiting Factors:</strong>
                      <ul style={{ marginTop: '5px', paddingLeft: '20px', color: '#555' }}>
                        {crop.yield_limiting_factors.map((factor, idx) => (
                          <li key={idx}>{factor}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Comprehensive Reasoning */}
                  {crop.comprehensive_reasoning && (
                    <div style={{ marginBottom: '15px', padding: '12px', background: 'rgba(102, 126, 234, 0.05)', borderRadius: '8px' }}>
                      <strong style={{ color: '#333' }}>Analysis:</strong>
                      <p style={{ marginTop: '5px', color: '#555', lineHeight: '1.6' }}>{crop.comprehensive_reasoning}</p>
                    </div>
                  )}

                  {/* Key Success Requirements */}
                  {crop.key_success_requirements && crop.key_success_requirements.length > 0 && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong style={{ color: '#333' }}>Key Success Requirements:</strong>
                      <ul style={{ marginTop: '5px', paddingLeft: '20px', color: '#555' }}>
                        {crop.key_success_requirements.map((req, idx) => (
                          <li key={idx}>{req}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Additional Info Grid */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                    gap: '10px',
                    marginTop: '15px',
                    padding: '12px',
                    background: '#f9f9f9',
                    borderRadius: '8px'
                  }}>
                    {crop.time_to_first_harvest && (
                      <div>
                        <strong style={{ fontSize: '12px', color: '#666' }}>Time to First Harvest:</strong>
                        <div style={{ color: '#333', fontWeight: '500' }}>{crop.time_to_first_harvest}</div>
                      </div>
                    )}
                    {crop.market_viability && (
                      <div>
                        <strong style={{ fontSize: '12px', color: '#666' }}>Market Viability:</strong>
                        <div style={{ color: '#333', fontWeight: '500' }}>{crop.market_viability}</div>
                      </div>
                    )}
                  </div>

                  {/* Suitability Breakdown */}
                  {crop.suitability_breakdown && (
                    <div style={{ marginTop: '15px', padding: '12px', background: '#f9f9f9', borderRadius: '8px' }}>
                      <strong style={{ color: '#333', marginBottom: '10px', display: 'block' }}>Suitability Breakdown:</strong>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', fontSize: '13px' }}>
                        {Object.entries(crop.suitability_breakdown).map(([key, value]) => (
                          <div key={key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#666', textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}:</span>
                            <span style={{ 
                              fontWeight: '600',
                              color: value === 'excellent' || value === 'high' || value === 'perfect' ? '#22c55e' :
                                     value === 'good' || value === 'medium' ? '#f59e0b' : '#ef4444'
                            }}>
                              {value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {prediction && (
        <div className="card" style={{ marginBottom: '30px' }}>
          <div className="card-header">
            <div className="card-header-icon">
              <FiTrendingUp size={24} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <h3 className="card-title">Yield Prediction Results</h3>
              {prediction.isAIGenerated && (
                <span 
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                  }}
                >
                  🤖 AI GENERATED
                </span>
              )}
            </div>
          </div>

          {/* AI Analysis Section */}
          {prediction.isAIGenerated && prediction.aiReasoning && (
            <div style={{
              padding: '20px',
              margin: '20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%)',
              borderRadius: '12px',
              borderLeft: '4px solid #667eea',
              fontSize: '14px',
              color: 'var(--text-primary)',
              lineHeight: '1.7'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <FiBarChart2 size={18} style={{ color: '#667eea' }} />
                <strong style={{ color: 'var(--text-primary)', fontSize: '16px' }}>AI Analysis</strong>
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{prediction.aiReasoning}</p>
            </div>
          )}

          {/* Key Statistics Grid */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px',
            padding: '20px',
            background: 'var(--bg-tertiary)',
            margin: '20px',
            borderRadius: '12px'
          }}>
            <div style={{
              padding: '20px',
              background: 'var(--bg-secondary)',
              borderRadius: '12px',
              border: '2px solid var(--primary-green)',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                <FiCrop size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Crop
              </div>
              <div style={{ fontSize: '22px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                {prediction.crop}
              </div>
            </div>

            <div style={{
              padding: '20px',
              background: 'var(--bg-secondary)',
              borderRadius: '12px',
              border: '2px solid var(--primary-green)',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                <FiMapPin size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                State
              </div>
              <div style={{ fontSize: '22px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                {prediction.state}
              </div>
            </div>

            {prediction.statistics && (
              <>
                <div style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, var(--primary-green)15 0%, var(--primary-green)05 100%)',
                  borderRadius: '12px',
                  border: '2px solid var(--primary-green)',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                    <FiTrendingUp size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Average Yield
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {prediction.statistics.averageYield.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    kg/hectare
                  </div>
                </div>

                <div style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, var(--primary-green-light)15 0%, var(--primary-green-light)05 100%)',
                  borderRadius: '12px',
                  border: '2px solid var(--primary-green-light)',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                    <FiTrendingUp size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Max Yield
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {prediction.statistics.maxYield.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    kg/hectare
                  </div>
                </div>

                <div style={{
                  padding: '20px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '12px',
                  border: '2px solid var(--border-color)',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
                    <FiTrendingUp size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Min Yield
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {prediction.statistics.minYield.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    kg/hectare
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Future Predictions Section */}
          {prediction.predictions && prediction.predictions.length > 0 && (
            <div style={{ padding: '20px', margin: '20px', background: 'var(--bg-secondary)', borderRadius: '12px' }}>
              <h4 style={{ 
                marginBottom: '20px', 
                color: 'var(--text-primary)',
                fontSize: '18px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <FiCalendar size={20} />
                Future Predictions (Next 5 Years)
              </h4>
              <div style={{ display: 'grid', gap: '12px' }}>
                {prediction.predictions.map((pred, index) => {
                  const confidenceColor = pred.confidence >= 80 ? 'var(--primary-green)' :
                                         pred.confidence >= 60 ? '#f59e0b' : '#ef4444';
                  return (
                    <div 
                      key={index}
                      style={{
                        padding: '16px',
                        background: 'var(--bg-tertiary)',
                        borderRadius: '10px',
                        border: `2px solid ${confidenceColor}40`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--green-gradient-light)';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'var(--bg-tertiary)';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                          Year {pred.year || (new Date().getFullYear() + index + 1)}
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: '700', color: confidenceColor }}>
                          {(pred.predictedYield || pred.yield || 0).toFixed(2)} kg/hectare
                        </div>
                      </div>
                      {pred.confidence && (
                        <div style={{
                          padding: '8px 14px',
                          background: `${confidenceColor}15`,
                          borderRadius: '20px',
                          border: `1px solid ${confidenceColor}40`
                        }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                            Confidence
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: '700', color: confidenceColor }}>
                            {pred.confidence.toFixed(1)}%
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Historical Data Summary */}
          {prediction.historical && prediction.historical.length > 0 && (
            <div style={{ padding: '20px', margin: '20px', background: 'var(--green-gradient-light)', borderRadius: '12px' }}>
              <h4 style={{ 
                marginBottom: '15px', 
                color: 'var(--text-primary)',
                fontSize: '16px',
                fontWeight: '600'
              }}>
                Historical Data Summary
              </h4>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                <p style={{ margin: 0 }}>
                  Based on <strong>{prediction.historical.length}</strong> historical records from {prediction.statistics?.yearRange?.from || 'N/A'} to {prediction.statistics?.yearRange?.to || 'N/A'}.
                  {prediction.season && ` Season: ${prediction.season}`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default YieldPrediction;
