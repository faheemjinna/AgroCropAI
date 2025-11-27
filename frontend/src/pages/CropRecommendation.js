import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiCrop, 
  FiCheckCircle, 
  FiPackage, 
  FiDroplet, 
  FiLayers, 
  FiCalendar,
  FiThermometer,
  FiCloud,
  FiTrendingUp,
  FiMapPin,
  FiAward,
  FiBarChart2,
  FiInfo,
  FiChevronDown,
  FiChevronUp,
  FiZap
} from 'react-icons/fi';
import '../App.css';

const CropRecommendation = () => {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [availableStates, setAvailableStates] = useState([]);
  const [expandedCrop, setExpandedCrop] = useState(null);
  const [curatedRankings, setCuratedRankings] = useState(null);
  const [analyzingYields, setAnalyzingYields] = useState(false);
  const [formData, setFormData] = useState({
    N: user?.soilMetrics?.N || '',
    P: user?.soilMetrics?.P || '',
    K: user?.soilMetrics?.K || '',
    temperature: user?.soilMetrics?.temperature || '',
    humidity: user?.soilMetrics?.humidity || '',
    ph: user?.soilMetrics?.ph || '',
    updated_rainfall: user?.soilMetrics?.updated_rainfall || '',
    States: user?.soilMetrics?.States || user?.location?.state || '',
    season: user?.soilMetrics?.season || 'Kharif',
  });

  // Fetch available states on component mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await api.get('/crops/states');
        setAvailableStates(response.data.states || []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    fetchStates();
  }, []);

  // Prefill form data from saved soil metrics when component mounts or user changes
  useEffect(() => {
    if (user?.soilMetrics) {
      setFormData({
        N: user.soilMetrics.N || '',
        P: user.soilMetrics.P || '',
        K: user.soilMetrics.K || '',
        temperature: user.soilMetrics.temperature || '',
        humidity: user.soilMetrics.humidity || '',
        ph: user.soilMetrics.ph || '',
        updated_rainfall: user.soilMetrics.updated_rainfall || '',
        States: user.soilMetrics.States || user?.location?.state || '',
        season: user.soilMetrics.season || 'Kharif',
      });
    }
  }, [user?.soilMetrics]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setRecommendations(null);
    setExpandedCrop(null);
    
    try {
      const response = await api.post('/crops/recommend', {
        N: parseFloat(formData.N),
        P: parseFloat(formData.P),
        K: parseFloat(formData.K),
        temperature: parseFloat(formData.temperature),
        humidity: parseFloat(formData.humidity),
        ph: parseFloat(formData.ph),
        updated_rainfall: parseFloat(formData.updated_rainfall),
        States: formData.States,
        season: formData.season
      });
      setRecommendations(response.data);
      toast.success('Crop recommendations generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to get recommendations');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 0.8) return '#2d8659'; // Green
    if (score >= 0.6) return '#4a9d75'; // Light green
    if (score >= 0.4) return '#8b6f47'; // Brown
    return '#d4c4a8'; // Light brown
  };

  const getMatchBadgeColor = (match) => {
    switch(match?.toLowerCase()) {
      case 'excellent':
      case 'perfect':
      case 'high':
        return '#2d8659';
      case 'good':
        return '#4a9d75';
      case 'moderate':
      case 'medium':
        return '#8b6f47';
      default:
        return '#d4c4a8';
    }
  };

  const toggleExpand = (index) => {
    setExpandedCrop(expandedCrop === index ? null : index);
  };

  const handlePredictYield = async (cropName) => {
    try {
      // Save selected crop to user profile
      await updateProfile({
        farmDetails: {
          ...user?.farmDetails,
          selectedCrop: cropName
        }
      });
      // Navigate to Yield Prediction with auto-submit
      navigate('/yield-prediction', { 
        state: { 
          cropName,
          state: formData.States || user?.location?.state || '',
          season: formData.season,
          autoSubmit: true
        } 
      });
    } catch (error) {
      console.error('Error saving crop:', error);
      // Still navigate even if save fails
      navigate('/yield-prediction', { 
        state: { 
          cropName,
          state: formData.States || user?.location?.state || '',
          season: formData.season,
          autoSubmit: true
        } 
      });
    }
  };

  const handleBulkYieldAnalysis = async () => {
    if (!recommendations || !recommendations.recommendations || recommendations.recommendations.length === 0) {
      toast.error('No recommendations available. Please generate recommendations first.');
      return;
    }

    setAnalyzingYields(true);
    setCuratedRankings(null);

    try {
      const state = formData.States || user?.location?.state || '';
      const season = formData.season || '';

      if (!state) {
        toast.error('State is required for yield analysis');
        setAnalyzingYields(false);
        return;
      }

      // Get top 10 crops
      const topCrops = recommendations.recommendations.slice(0, 10);
      const yieldResults = [];

      // Predict yield for each crop
      for (const crop of topCrops) {
        try {
          const params = new URLSearchParams({
            crop: crop.crop_name,
            state: state,
            predictYears: '5',
          });
          
          if (season) {
            params.append('season', season);
          }

          const response = await api.get(`/crops/yield-data?${params.toString()}`);
          const yieldData = response.data;
          
          yieldResults.push({
            ...crop,
            yieldData: yieldData,
            averageYield: yieldData.statistics?.averageYield || 0,
            predictedYield: yieldData.predictions?.[0]?.predictedYield || yieldData.statistics?.averageYield || 0,
          });
        } catch (error) {
          // If yield data not found, use confidence score as fallback
          console.warn(`Yield data not found for ${crop.crop_name}:`, error);
          yieldResults.push({
            ...crop,
            yieldData: null,
            averageYield: 0,
            predictedYield: 0,
          });
        }
      }

      // Create curated ranking
      // Keep rank 1 unchanged, but adjust others based on yield
      const curated = yieldResults.map((item, index) => {
        const originalRank = index + 1;
        let newRank = originalRank;

        // Don't change rank 1
        if (originalRank === 1) {
          newRank = 1;
        } else {
          // Calculate yield-based score (weighted: 60% yield, 40% confidence)
          const yieldScore = item.averageYield > 0 ? (item.averageYield / 10000) : 0; // Normalize yield
          const confidenceScore = item.confidence_score || 0;
          const combinedScore = (yieldScore * 0.6) + (confidenceScore * 0.4);

          // Find position based on combined score
          const scores = yieldResults.map((r, i) => {
            if (i === 0) return { index: 0, score: 999 }; // Keep rank 1 at top
            const yScore = r.averageYield > 0 ? (r.averageYield / 10000) : 0;
            const cScore = r.confidence_score || 0;
            return { index: i, score: (yScore * 0.6) + (cScore * 0.4) };
          });

          scores.sort((a, b) => b.score - a.score);
          newRank = scores.findIndex(s => s.index === index) + 1;
        }

        return {
          ...item,
          originalRank,
          newRank,
          positionChange: originalRank - newRank, // Positive = moved up, negative = moved down
        };
      });

      // Sort by new rank
      curated.sort((a, b) => a.newRank - b.newRank);

      setCuratedRankings(curated);
      toast.success('Yield analysis completed! New curated rankings generated.');
    } catch (error) {
      console.error('Error in bulk yield analysis:', error);
      toast.error('Failed to analyze yields. Please try again.');
    } finally {
      setAnalyzingYields(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Crop Recommendation</h1>
        <p className="page-subtitle">Get AI-powered crop recommendations based on soil nutrients, climate, and regional data</p>
      </div>

      <div className="card" style={{ marginBottom: '30px' }}>
        <div className="card-header">
          <div className="card-header-icon">
            <FiCrop size={24} />
          </div>
          <h3 className="card-title">Input Parameters</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="N">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Nitrogen (N)
              </label>
              <input
                type="number"
                id="N"
                name="N"
                value={formData.N}
                onChange={handleChange}
                placeholder="e.g., 28"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="P">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Phosphorus (P)
              </label>
              <input
                type="number"
                id="P"
                name="P"
                value={formData.P}
                onChange={handleChange}
                placeholder="e.g., 80"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="K">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Potassium (K)
              </label>
              <input
                type="number"
                id="K"
                name="K"
                value={formData.K}
                onChange={handleChange}
                placeholder="e.g., 17"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="temperature">
                <FiThermometer size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Temperature (°C)
              </label>
              <input
                type="number"
                id="temperature"
                name="temperature"
                value={formData.temperature}
                onChange={handleChange}
                placeholder="e.g., 19.46"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="humidity">
                <FiCloud size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Humidity (%)
              </label>
              <input
                type="number"
                id="humidity"
                name="humidity"
                value={formData.humidity}
                onChange={handleChange}
                placeholder="e.g., 18.67"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="ph">
                <FiBarChart2 size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                pH Level
              </label>
              <input
                type="number"
                id="ph"
                name="ph"
                value={formData.ph}
                onChange={handleChange}
                placeholder="e.g., 6.50"
                step="0.01"
                min="0"
                max="14"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="updated_rainfall">
                <FiDroplet size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Rainfall (mm)
              </label>
              <input
                type="number"
                id="updated_rainfall"
                name="updated_rainfall"
                value={formData.updated_rainfall}
                onChange={handleChange}
                placeholder="e.g., 114.06"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="States">
                <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                State
              </label>
              <select
                id="States"
                name="States"
                value={formData.States}
                onChange={handleChange}
                required
              >
                <option value="">Select State</option>
                {availableStates.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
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
                <option value="Kharif">Kharif</option>
                <option value="Rabi">Rabi</option>
                <option value="Zaid">Zaid</option>
                <option value="Perennial">Perennial</option>
              </select>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
          >
            {loading ? 'Analyzing & Getting Recommendations...' : 'Get AI Recommendations'}
          </button>
        </form>
      </div>

      {recommendations && recommendations.recommendations && (
        <>
          {/* Analysis Summary */}
          {recommendations.analysis_summary && (
            <div className="card" style={{ marginBottom: '30px', background: 'linear-gradient(135deg, rgba(45, 134, 89, 0.1) 0%, rgba(74, 157, 117, 0.05) 100%)' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiInfo size={24} />
                </div>
                <h3 className="card-title">Analysis Summary</h3>
              </div>
              <p style={{ color: 'var(--gray-700)', lineHeight: '1.6', margin: 0 }}>
                {recommendations.analysis_summary}
              </p>
            </div>
          )}

          {/* Data Statistics */}
          {recommendations.data_statistics && (
            <div className="card" style={{ marginBottom: '30px' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiBarChart2 size={24} />
                </div>
                <h3 className="card-title">Data Statistics</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Total Records</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {recommendations.data_statistics.total_records_analyzed}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Matching State Records</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {recommendations.data_statistics.matching_state_records}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Matching Season Records</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {recommendations.data_statistics.matching_season_records}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Crops Found</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {recommendations.data_statistics.crops_found_in_data?.length || 0}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Yield Analysis Button */}
          {recommendations && recommendations.recommendations && recommendations.recommendations.length > 0 && (
            <div className="card" style={{ marginBottom: '30px' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiBarChart2 size={24} />
                </div>
                <h3 className="card-title">Bulk Yield Analysis</h3>
              </div>
              <div style={{ padding: '20px' }}>
                <p style={{ marginBottom: '16px', color: '#6b7280' }}>
                  Analyze yield predictions for all top 10 recommended crops and get a curated ranking based on actual yield potential.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleBulkYieldAnalysis}
                  disabled={analyzingYields || !formData.States}
                >
                  <FiBarChart2 size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  {analyzingYields ? 'Analyzing Yields...' : 'Analyze All Top 10 Crops'}
                </button>
                {!formData.States && (
                  <p style={{ marginTop: '12px', color: '#dc2626', fontSize: '14px' }}>
                    Please select a state to enable yield analysis.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Curated Rankings */}
          {curatedRankings && curatedRankings.length > 0 && (
            <div className="card" style={{ marginBottom: '30px' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiTrendingUp size={24} />
                </div>
                <h3 className="card-title">Curated Rankings (Based on Yield Analysis)</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px' }}>
                {curatedRankings.map((crop, index) => (
                  <div
                    key={index}
                    className="recommendation-card-detailed"
                    style={{
                      border: `2px solid ${getConfidenceColor(crop.confidence_score)}`,
                      borderRadius: '12px',
                      padding: '20px',
                      background: crop.newRank <= 3 ? `linear-gradient(135deg, ${getConfidenceColor(crop.confidence_score)}15 0%, ${getConfidenceColor(crop.confidence_score)}05 100%)` : 'white',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div 
                            style={{
                              width: '50px',
                              height: '50px',
                              borderRadius: '12px',
                              background: `linear-gradient(135deg, ${getConfidenceColor(crop.confidence_score)} 0%, ${getConfidenceColor(crop.confidence_score)}dd 100%)`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontSize: '20px',
                              fontWeight: '700',
                            }}
                          >
                            {crop.newRank}
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: 'var(--gray-800)' }}>
                              {crop.crop_name}
                            </h4>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '12px', color: '#6b7280' }}>
                                Original Rank: {crop.originalRank}
                              </span>
                              {crop.positionChange !== 0 && (
                                <span style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: crop.positionChange > 0 ? '#16a34a' : '#dc2626',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {crop.positionChange > 0 ? '↑' : '↓'} {Math.abs(crop.positionChange)} position{crop.positionChange !== 1 && crop.positionChange !== -1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {crop.yieldData && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginTop: '12px' }}>
                        <div>
                          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Avg Yield</div>
                          <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--primary-green-dark)' }}>
                            {crop.averageYield.toFixed(2)} kg/ha
                          </div>
                        </div>
                        {crop.yieldData.predictions && crop.yieldData.predictions.length > 0 && (
                          <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Predicted (Next Year)</div>
                            <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--primary-green-dark)' }}>
                              {crop.predictedYield.toFixed(2)} kg/ha
                            </div>
                          </div>
                        )}
                        <div>
                          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Confidence</div>
                          <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--primary-green-dark)' }}>
                            {(crop.confidence_score * 100).toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          <div className="card">
            <div className="card-header">
              <div className="card-header-icon">
                <FiCheckCircle size={24} />
              </div>
              <h3 className="card-title">AI-Powered Crop Recommendations</h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {recommendations.recommendations.map((crop, index) => (
                <div 
                  key={index}
                  className="recommendation-card-detailed"
                  style={{
                    border: `2px solid ${getConfidenceColor(crop.confidence_score)}`,
                    borderRadius: '12px',
                    padding: '24px',
                    background: index < 3 ? `linear-gradient(135deg, ${getConfidenceColor(crop.confidence_score)}15 0%, ${getConfidenceColor(crop.confidence_score)}05 100%)` : 'white',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                  onClick={() => toggleExpand(index)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                      <div 
                        style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '12px',
                          background: `linear-gradient(135deg, ${getConfidenceColor(crop.confidence_score)} 0%, ${getConfidenceColor(crop.confidence_score)}dd 100%)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '24px',
                          fontWeight: '700',
                          boxShadow: `0 4px 12px ${getConfidenceColor(crop.confidence_score)}40`
                        }}
                      >
                        {crop.rank}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                          <h4 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: 'var(--gray-800)' }}>
                            {crop.crop_name}
                          </h4>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {index < 3 && (
                              <span style={{
                                background: getConfidenceColor(crop.confidence_score),
                                color: 'white',
                                padding: '4px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <FiAward size={12} /> Top Choice
                              </span>
                            )}
                            {(crop.confidence_source === 'verified' || (!crop.confidence_source && crop.csv_evidence?.matching_records > 0)) && (
                              <span style={{
                                background: '#2d8659',
                                color: 'white',
                                padding: '4px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <FiCheckCircle size={12} /> Verified
                              </span>
                            )}
                            {(crop.confidence_source === 'ai_boosted' || (!crop.confidence_source && (!crop.csv_evidence || crop.csv_evidence?.matching_records === 0))) && (
                              <span style={{
                                background: '#4a9d75',
                                color: 'white',
                                padding: '4px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <FiZap size={12} /> AI Boosted
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FiTrendingUp size={16} color={getConfidenceColor(crop.confidence_score)} />
                            <span style={{ fontSize: '16px', fontWeight: '600', color: getConfidenceColor(crop.confidence_score) }}>
                              {(crop.confidence_score * 100).toFixed(1)}% Confidence
                            </span>
                          </div>
                          {crop.csv_evidence && (
                            <span style={{ fontSize: '14px', color: 'var(--gray-600)' }}>
                              {crop.csv_evidence.matching_records} matching records
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        color: 'var(--gray-600)'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(index);
                      }}
                    >
                      {expandedCrop === index ? <FiChevronUp size={24} /> : <FiChevronDown size={24} />}
                    </button>
                  </div>

                  <p style={{ 
                    color: 'var(--gray-700)', 
                    lineHeight: '1.6', 
                    marginBottom: '16px',
                    fontSize: '15px'
                  }}>
                    {crop.reasoning}
                  </p>

                  {expandedCrop === index && (
                    <div style={{ 
                      marginTop: '20px', 
                      paddingTop: '20px', 
                      borderTop: '2px solid var(--gray-200)',
                      animation: 'fadeIn 0.3s ease'
                    }}>
                      {/* Suitability Factors */}
                      {crop.suitability_factors && (
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                            Suitability Factors
                          </h5>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                            {Object.entries(crop.suitability_factors).map(([key, value]) => (
                              <div 
                                key={key}
                                style={{
                                  padding: '10px 14px',
                                  background: `${getMatchBadgeColor(value)}15`,
                                  borderRadius: '8px',
                                  border: `1px solid ${getMatchBadgeColor(value)}40`
                                }}
                              >
                                <div style={{ fontSize: '12px', color: 'var(--gray-600)', textTransform: 'capitalize', marginBottom: '4px' }}>
                                  {key.replace(/_/g, ' ')}
                                </div>
                                <div style={{ 
                                  fontSize: '14px', 
                                  fontWeight: '600', 
                                  color: getMatchBadgeColor(value),
                                  textTransform: 'capitalize'
                                }}>
                                  {value}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* CSV Evidence */}
                      {crop.csv_evidence && (
                        <div>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                            Data Evidence
                          </h5>
                          <div style={{ 
                            background: 'var(--gray-50)', 
                            padding: '16px', 
                            borderRadius: '8px',
                            display: 'grid',
                            gap: '12px'
                          }}>
                            {crop.csv_evidence.avg_npk_in_data && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '4px' }}>Average NPK in Data</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--gray-800)' }}>
                                  {crop.csv_evidence.avg_npk_in_data}
                                </div>
                              </div>
                            )}
                            {crop.csv_evidence.avg_climate_in_data && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '4px' }}>Average Climate in Data</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--gray-800)' }}>
                                  {crop.csv_evidence.avg_climate_in_data}
                                </div>
                              </div>
                            )}
                            {crop.csv_evidence.states_found && crop.csv_evidence.states_found.length > 0 && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '4px' }}>States Found</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--gray-800)' }}>
                                  {crop.csv_evidence.states_found.join(', ')}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Predict Yield Button */}
                      <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '2px solid var(--gray-200)' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePredictYield(crop.crop_name);
                          }}
                          style={{ width: '100%' }}
                        >
                          <FiBarChart2 size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                          Predict Yield for {crop.crop_name}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick Predict Yield Button (when collapsed) */}
                  {expandedCrop !== index && (
                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePredictYield(crop.crop_name);
                        }}
                        style={{ width: '100%', fontSize: '14px', padding: '10px 16px' }}
                      >
                        <FiBarChart2 size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        Predict Yield
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CropRecommendation;
