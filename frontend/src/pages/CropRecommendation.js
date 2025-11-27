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
  const [includeIntercropping, setIncludeIntercropping] = useState(false);
  const [multiCropMode, setMultiCropMode] = useState(false);
  const [yieldPredictions, setYieldPredictions] = useState({}); // Store yield predictions for each crop
  const [loadingYields, setLoadingYields] = useState({}); // Track which crops are loading yields
  const [expandedYieldCrop, setExpandedYieldCrop] = useState(null); // Track which crop's yield is expanded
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
        season: formData.season,
        includeIntercropping: includeIntercropping,
        multiCropMode: multiCropMode
      });
      setRecommendations(response.data);
      toast.success(`Crop recommendations generated successfully!${includeIntercropping ? ' Intercropping options included.' : ''}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to get recommendations');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 0.8) return 'var(--primary-green-dark)'; // Green
    if (score >= 0.6) return 'var(--primary-green)'; // Light green
    if (score >= 0.4) return 'var(--gray-600)'; // Brown
    return 'var(--gray-400)'; // Light brown
  };

  const getMatchBadgeColor = (match) => {
    switch(match?.toLowerCase()) {
      case 'excellent':
      case 'perfect':
      case 'high':
        return 'var(--primary-green-dark)';
      case 'good':
        return 'var(--primary-green)';
      case 'moderate':
      case 'medium':
        return 'var(--gray-600)';
      default:
        return 'var(--gray-400)';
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
      const cropNames = topCrops.map(c => c.crop_name);

      // Use bulk yield prediction endpoint
      try {
        // Show initial progress
        setCuratedRankings([]);
        
        const response = await api.post('/crops/bulk-yield-prediction', {
          crops: cropNames,
          state: state,
          season: season,
          predictYears: 5
        });

        const yieldResults = topCrops.map((crop, idx) => {
          const yieldData = response.data.predictions[crop.crop_name];
          const result = {
            ...crop,
            yieldData: yieldData,
            averageYield: yieldData?.statistics?.averageYield || 0,
            predictedYield: yieldData?.predictions?.[0]?.predictedYield || 0,
            confidence: yieldData?.predictions?.[0]?.confidence || 0
          };
          
          // Update progress as we process each crop
          setCuratedRankings(prev => [...prev, result]);
          
          return result;
        });

        // Sort by predicted yield (descending)
        yieldResults.sort((a, b) => (b.predictedYield || 0) - (a.predictedYield || 0));

        // Assign new ranks
        yieldResults.forEach((crop, index) => {
          crop.newRank = index + 1;
          crop.positionChange = crop.rank - (index + 1);
        });

        setCuratedRankings(yieldResults);
        
        // Small delay to show completion
        setTimeout(() => {
          // Navigate to Yield Analytics with the curated rankings
          navigate('/yield-analytics', {
            state: {
              curatedRankings: yieldResults,
              recommendations: recommendations,
              formData: formData,
              fromRecommendations: true
            }
          });
        }, 500);
        
        toast.success('Bulk yield analysis completed! Redirecting to Yield Analytics...');
      } catch (bulkError) {
        console.error('Bulk yield prediction error, falling back to individual calls:', bulkError);
        
        // Fallback to individual calls if bulk fails
        const yieldResults = [];
        const totalCrops = topCrops.length;

        // Predict yield for each crop with progress tracking
        for (let i = 0; i < topCrops.length; i++) {
          const crop = topCrops[i];
          try {
            // Update progress
            setAnalyzingYields(true);
            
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
            console.warn(`Yield data not found for ${crop.crop_name}:`, error);
            yieldResults.push({
              ...crop,
              yieldData: null,
              averageYield: 0,
              predictedYield: 0,
            });
          }
        }

        // Sort by predicted yield (descending)
        yieldResults.sort((a, b) => (b.predictedYield || 0) - (a.predictedYield || 0));

        // Assign new ranks
        yieldResults.forEach((crop, index) => {
          crop.newRank = index + 1;
          crop.positionChange = crop.rank - (index + 1);
        });

        setCuratedRankings(yieldResults);
        
        // Navigate to Yield Analytics
        navigate('/yield-analytics', {
          state: {
            curatedRankings: yieldResults,
            recommendations: recommendations,
            formData: formData,
            fromRecommendations: true
          }
        });
        
        toast.success('Yield analysis completed! Redirecting to Yield Analytics...');
      }
    } catch (error) {
      console.error('Error in bulk yield analysis:', error);
      toast.error('Failed to analyze yields. Please try again.');
    } finally {
      setAnalyzingYields(false);
    }
  };

  // Load yield prediction for a single crop
  const handleLoadYieldPrediction = async (cropName, index) => {
    if (yieldPredictions[cropName]) {
      // Toggle if already loaded
      setExpandedYieldCrop(expandedYieldCrop === index ? null : index);
      return;
    }

    setLoadingYields(prev => ({ ...prev, [cropName]: true }));
    
    try {
      const state = formData.States || user?.location?.state || '';
      const season = formData.season || '';

      if (!state) {
        toast.error('State is required for yield prediction');
        return;
      }

      const params = new URLSearchParams({
        crop: cropName,
        state: state,
        predictYears: '5',
      });
      
      if (season) {
        params.append('season', season);
      }

      const response = await api.get(`/crops/yield-data?${params.toString()}`);
      
      setYieldPredictions(prev => ({
        ...prev,
        [cropName]: response.data
      }));
      
      setExpandedYieldCrop(index);
    } catch (error) {
      toast.error(`Failed to load yield prediction for ${cropName}`);
      console.error('Error:', error);
    } finally {
      setLoadingYields(prev => ({ ...prev, [cropName]: false }));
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

          {/* Advanced Options */}
          <div style={{
            marginTop: '25px',
            padding: '20px',
            background: 'var(--green-gradient-light)',
            borderRadius: '12px',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              marginBottom: '15px',
              color: 'var(--primary-green)',
              fontWeight: '600',
              fontSize: '16px'
            }}>
              <FiZap size={18} />
              Advanced Options
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                padding: '10px',
                borderRadius: '8px',
                transition: 'background 0.2s ease',
                background: includeIntercropping ? 'var(--bg-secondary)' : 'transparent'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary)'}
              onMouseLeave={(e) => !includeIntercropping && (e.currentTarget.style.background = 'transparent')}
              >
                <input
                  type="checkbox"
                  checked={includeIntercropping}
                  onChange={(e) => setIncludeIntercropping(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    Include Intercropping Suggestions
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    Get compatible crop combinations that can be grown together for better land utilization and pest control. 
                    Combines verified data from Agrocrop_DB_3_India.xlsx with AI-enhanced suggestions based on your specific soil and climate conditions.
                  </div>
                </div>
              </label>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                padding: '10px',
                borderRadius: '8px',
                transition: 'background 0.2s ease',
                background: multiCropMode ? 'var(--bg-secondary)' : 'transparent'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary)'}
              onMouseLeave={(e) => !multiCropMode && (e.currentTarget.style.background = 'transparent')}
              >
                <input
                  type="checkbox"
                  checked={multiCropMode}
                  onChange={(e) => setMultiCropMode(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    Multi-Crop Recommendation Mode
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    Get multiple crop suggestions instead of single crop recommendations. Perfect for crop rotation planning and diversification strategies. 
                    Uses both verified data and AI knowledge to provide comprehensive multi-crop options.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
            style={{ marginTop: '20px' }}
          >
            {loading ? 'Analyzing & Getting Recommendations...' : 'Get AI Recommendations'}
          </button>
        </form>
      </div>

      {recommendations && recommendations.recommendations && (
        <>
          {/* Analysis Summary */}
          {recommendations.analysis_summary && (
            <div className="card" style={{ marginBottom: '30px', background: 'var(--green-gradient-light)' }}>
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
                <p style={{ marginBottom: '16px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  Analyze yield predictions for all top 10 recommended crops and get a curated ranking based on actual yield potential. 
                  Results will be shown in the <strong>Yield Analytics</strong> tab where you can view detailed charts and comparisons.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleBulkYieldAnalysis}
                  disabled={analyzingYields || !formData.States}
                  style={{ position: 'relative' }}
                >
                  <FiBarChart2 size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  {analyzingYields ? (
                    <span>
                      Analyzing Yields... 
                      {curatedRankings && curatedRankings.length > 0 && (
                        <span style={{ marginLeft: '8px', fontSize: '12px', opacity: 0.9 }}>
                          ({curatedRankings.length}/10)
                        </span>
                      )}
                    </span>
                  ) : (
                    'Analyze All Top 10 Crops & View in Yield Analytics'
                  )}
                </button>
                {analyzingYields && (
                  <div style={{ 
                    marginTop: '15px', 
                    padding: '12px', 
                    background: 'var(--green-gradient-light)', 
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <div style={{ 
                      flex: 1, 
                      height: '8px', 
                      background: 'var(--bg-tertiary)', 
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        background: 'var(--green-gradient)',
                        width: curatedRankings ? `${(curatedRankings.length / 10) * 100}%` : '0%',
                        transition: 'width 0.3s ease',
                        borderRadius: '4px'
                      }} />
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600', minWidth: '50px' }}>
                      {curatedRankings ? `${curatedRankings.length}/10` : '0/10'}
                    </span>
                  </div>
                )}
                {!formData.States && (
                  <p style={{ marginTop: '12px', color: '#dc2626', fontSize: '14px' }}>
                    Please select a state to enable yield analysis.
                  </p>
                )}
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
                                background: 'var(--primary-green-dark)',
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
                                background: 'var(--primary-green)',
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
                      {/* Soil Compatibility Check */}
                      {crop.soil_compatibility && (
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FiCheckCircle size={18} style={{ color: crop.soil_compatibility.compatible ? 'var(--primary-green)' : '#ef4444' }} />
                            Soil Compatibility Check
                            <span style={{
                              fontSize: '13px',
                              fontWeight: '500',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              background: crop.soil_compatibility.compatible 
                                ? 'var(--primary-green)' 
                                : crop.soil_compatibility.score >= 60 
                                  ? '#f59e0b' 
                                  : '#ef4444',
                              color: 'white',
                              marginLeft: 'auto'
                            }}>
                              {crop.soil_compatibility.level.toUpperCase()} ({crop.soil_compatibility.score}%)
                            </span>
                          </h5>
                          {crop.soil_compatibility.issues && crop.soil_compatibility.issues.length > 0 && (
                            <div style={{ 
                              marginBottom: '12px', 
                              padding: '12px', 
                              background: '#fee2e2', 
                              borderRadius: '8px',
                              border: '1px solid #fca5a5'
                            }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: '#dc2626', marginBottom: '8px' }}>
                                ⚠️ Compatibility Issues:
                              </div>
                              <ul style={{ margin: 0, paddingLeft: '20px', color: '#991b1b', fontSize: '13px', lineHeight: '1.6' }}>
                                {crop.soil_compatibility.issues.map((issue, idx) => (
                                  <li key={idx}>{issue}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {crop.soil_compatibility.warnings && crop.soil_compatibility.warnings.length > 0 && (
                            <div style={{ 
                              marginBottom: '12px', 
                              padding: '12px', 
                              background: '#fef3c7', 
                              borderRadius: '8px',
                              border: '1px solid #fcd34d'
                            }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: '#d97706', marginBottom: '8px' }}>
                                ⚡ Warnings:
                              </div>
                              <ul style={{ margin: 0, paddingLeft: '20px', color: '#92400e', fontSize: '13px', lineHeight: '1.6' }}>
                                {crop.soil_compatibility.warnings.map((warning, idx) => (
                                  <li key={idx}>{warning}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {crop.soil_compatibility.recommendations && crop.soil_compatibility.recommendations.length > 0 && (
                            <div style={{ 
                              marginTop: '12px', 
                              padding: '12px', 
                              background: 'var(--green-gradient-light)', 
                              borderRadius: '8px',
                              border: '1px solid var(--primary-green)'
                            }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--primary-green-dark)', marginBottom: '8px' }}>
                                💡 Recommendations:
                              </div>
                              <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6' }}>
                                {crop.soil_compatibility.recommendations.map((rec, idx) => (
                                  <li key={idx}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Suitability Factors */}
                      {crop.suitability_factors && (
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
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
                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'capitalize', marginBottom: '4px' }}>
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
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                            Data Evidence
                          </h5>
                          <div style={{ 
                            background: 'var(--bg-tertiary)', 
                            padding: '16px', 
                            borderRadius: '8px',
                            display: 'grid',
                            gap: '12px'
                          }}>
                            {crop.csv_evidence.avg_npk_in_data && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Average NPK in Data</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                  {crop.csv_evidence.avg_npk_in_data}
                                </div>
                              </div>
                            )}
                            {crop.csv_evidence.avg_climate_in_data && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Average Climate in Data</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                  {crop.csv_evidence.avg_climate_in_data}
                                </div>
                              </div>
                            )}
                            {crop.csv_evidence.states_found && crop.csv_evidence.states_found.length > 0 && (
                              <div>
                                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>States Found</div>
                                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                  {crop.csv_evidence.states_found.join(', ')}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Intercropping Options */}
                      {crop.intercropping_options && crop.intercropping_options.length > 0 && (
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <FiCrop size={18} />
                            Compatible Intercropping Options
                            <span style={{ 
                              fontSize: '12px', 
                              fontWeight: '400', 
                              color: 'var(--text-secondary)',
                              marginLeft: 'auto',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {crop.intercropping_options.filter(o => o.source === 'excel_data').length > 0 && (
                                <span style={{ fontSize: '11px' }}>📊 {crop.intercropping_options.filter(o => o.source === 'excel_data').length}</span>
                              )}
                              {crop.intercropping_options.filter(o => o.source === 'ai_enhanced').length > 0 && (
                                <span style={{ fontSize: '11px' }}>🤖 {crop.intercropping_options.filter(o => o.source === 'ai_enhanced').length}</span>
                              )}
                            </span>
                          </h5>
                          <div style={{ 
                            background: 'var(--green-gradient-light)', 
                            padding: '16px', 
                            borderRadius: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px'
                          }}>
                            {crop.intercropping_options.map((option, optIndex) => (
                              <div key={optIndex} style={{
                                padding: '12px',
                                background: 'var(--bg-secondary)',
                                borderRadius: '8px',
                                border: `1px solid ${option.source === 'ai_enhanced' ? '#667eea40' : 'var(--border-color)'}`,
                                borderLeft: `4px solid ${option.source === 'ai_enhanced' ? '#667eea' : 'var(--primary-green)'}`
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                                  <FiCheckCircle size={16} style={{ color: option.source === 'ai_enhanced' ? '#667eea' : 'var(--primary-green)' }} />
                                  <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>
                                    {option.crop}
                                  </strong>
                                  {option.source && (
                                    <span style={{
                                      fontSize: '10px',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      background: option.source === 'excel_data' 
                                        ? 'var(--primary-green)15' 
                                        : 'linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)',
                                      color: option.source === 'excel_data' 
                                        ? 'var(--primary-green-dark)' 
                                        : '#667eea',
                                      fontWeight: '600',
                                      border: `1px solid ${option.source === 'excel_data' ? 'var(--primary-green)40' : '#667eea40'}`
                                    }}>
                                      {option.source === 'excel_data' ? '📊 From Data' : '🤖 AI Enhanced'}
                                    </span>
                                  )}
                                </div>
                                {option.benefits && (
                                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', lineHeight: '1.5' }}>
                                    <strong>Benefits:</strong> {option.benefits}
                                  </div>
                                )}
                                {option.spacing && (
                                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                                    <strong>Spacing:</strong> {option.spacing}
                                  </div>
                                )}
                                {option.economic_benefit && (
                                  <div style={{ fontSize: '13px', color: 'var(--primary-green-dark)', marginBottom: '6px', fontWeight: '500' }}>
                                    <strong>💰 Economic Benefit:</strong> {option.economic_benefit}
                                  </div>
                                )}
                                {option.notes && (
                                  <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', marginTop: '4px', lineHeight: '1.5' }}>
                                    {option.notes}
                                  </div>
                                )}
                              </div>
                            ))}
                            <div style={{ 
                              marginTop: '8px', 
                              padding: '12px', 
                              background: 'var(--bg-primary)', 
                              borderRadius: '6px',
                              fontSize: '12px',
                              color: 'var(--text-secondary)',
                              lineHeight: '1.5',
                              border: '1px solid var(--border-color)'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                                <strong style={{ color: 'var(--text-primary)' }}>💡 Intercropping Benefits:</strong>
                              </div>
                              <ul style={{ margin: '4px 0 0 20px', padding: 0, lineHeight: '1.6' }}>
                                <li>Improves soil health through complementary root systems</li>
                                <li>Reduces pest and disease pressure through natural diversity</li>
                                <li>Maximizes land utilization and increases overall yield</li>
                                <li>Provides economic diversification and risk reduction</li>
                                <li>Enhances nutrient cycling and reduces fertilizer needs</li>
                              </ul>
                              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color)', fontSize: '11px', fontStyle: 'italic' }}>
                                Suggestions combine verified data from Agrocrop_DB_3_India.xlsx and AI-enhanced recommendations based on your specific soil and climate conditions.
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Cost Estimates */}
                      {crop.estimated_costs && (
                        <div style={{ marginBottom: '20px' }}>
                          <h5 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FiPackage size={18} />
                            Estimated Costs (per hectare)
                            {user?.farmDetails?.farmSize && (
                              <span style={{ fontSize: '13px', fontWeight: '400', color: 'var(--text-secondary)' }}>
                                (Based on your {user.farmDetails.farmSize} ha farm)
                              </span>
                            )}
                          </h5>
                          <div style={{ 
                            background: 'var(--bg-tertiary)', 
                            padding: '16px', 
                            borderRadius: '8px',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '12px'
                          }}>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Land Preparation</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.land_preparation?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Seeds</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.seeds?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Fertilizers</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.fertilizers?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Pesticides</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.pesticides?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Labor</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.labor?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Irrigation</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.irrigation?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Harvesting</div>
                              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                ₹{crop.estimated_costs.harvesting?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            <div style={{ gridColumn: '1 / -1', paddingTop: '12px', borderTop: '2px solid var(--border-color)', marginTop: '8px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Total Estimated Cost</div>
                                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                  ₹{crop.estimated_costs.total?.toLocaleString() || 'N/A'}
                                </div>
                              </div>
                              {crop.estimated_costs.intercropping_additional && (
                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', fontStyle: 'italic' }}>
                                  + ₹{crop.estimated_costs.intercropping_additional.toLocaleString()} for intercropping
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ 
                            marginTop: '12px', 
                            padding: '12px', 
                            background: 'var(--green-gradient-light)', 
                            borderRadius: '8px',
                            fontSize: '13px',
                            color: 'var(--text-secondary)',
                            lineHeight: '1.5'
                          }}>
                            <strong>📊 Note:</strong> These are estimated costs based on standard farming practices. 
                            Actual costs may vary based on local market prices, farm size, and specific requirements. 
                            {!user?.farmDetails?.farmSize && (
                              <span> Update your <strong>User Profile</strong> with farm size for more accurate estimates.</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Yield Prediction Dropdown */}
                      <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '2px solid var(--border-color)' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadYieldPrediction(crop.crop_name, index);
                          }}
                          style={{ 
                            width: '100%', 
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                          }}
                          disabled={loadingYields[crop.crop_name]}
                        >
                          <FiBarChart2 size={18} />
                          {loadingYields[crop.crop_name] ? (
                            'Loading Yield Prediction...'
                          ) : yieldPredictions[crop.crop_name] ? (
                            expandedYieldCrop === index ? 'Hide Yield Prediction' : 'Show Yield Prediction'
                          ) : (
                            'View Yield Prediction'
                          )}
                        </button>

                        {/* Yield Prediction Display */}
                        {yieldPredictions[crop.crop_name] && expandedYieldCrop === index && (
                          <div style={{
                            marginTop: '15px',
                            padding: '16px',
                            background: 'var(--green-gradient-light)',
                            borderRadius: '12px',
                            border: '2px solid var(--primary-green)'
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '15px' }}>
                              {yieldPredictions[crop.crop_name].statistics && (
                                <>
                                  <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Avg Yield</div>
                                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                      {yieldPredictions[crop.crop_name].statistics.averageYield.toFixed(2)} kg/ha
                                    </div>
                                  </div>
                                  <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Max Yield</div>
                                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                      {yieldPredictions[crop.crop_name].statistics.maxYield.toFixed(2)} kg/ha
                                    </div>
                                  </div>
                                  <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Min Yield</div>
                                    <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                                      {yieldPredictions[crop.crop_name].statistics.minYield.toFixed(2)} kg/ha
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>

                            {yieldPredictions[crop.crop_name].predictions && yieldPredictions[crop.crop_name].predictions.length > 0 && (
                              <div>
                                <h5 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '10px' }}>
                                  Future Predictions (Next 5 Years)
                                </h5>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {yieldPredictions[crop.crop_name].predictions.slice(0, 5).map((pred, predIndex) => (
                                    <div key={predIndex} style={{
                                      padding: '10px',
                                      background: 'var(--bg-secondary)',
                                      borderRadius: '8px',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center'
                                    }}>
                                      <span style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: '600' }}>
                                        Year {pred.year || (new Date().getFullYear() + predIndex + 1)}
                                      </span>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '15px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                          {(pred.predictedYield || pred.yield || 0).toFixed(2)} kg/ha
                                        </span>
                                        {pred.confidence && (
                                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                            ({pred.confidence.toFixed(1)}% confidence)
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePredictYield(crop.crop_name);
                              }}
                              style={{ 
                                width: '100%', 
                                marginTop: '12px',
                                fontSize: '14px'
                              }}
                            >
                              View Full Yield Analysis
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Quick Yield Prediction Button (when collapsed) */}
                  {expandedCrop !== index && (
                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (yieldPredictions[crop.crop_name]) {
                            setExpandedYieldCrop(expandedYieldCrop === index ? null : index);
                          } else {
                            handleLoadYieldPrediction(crop.crop_name, index);
                          }
                        }}
                        style={{ width: '100%', fontSize: '14px', padding: '10px 16px' }}
                        disabled={loadingYields[crop.crop_name]}
                      >
                        <FiBarChart2 size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        {loadingYields[crop.crop_name] ? 'Loading...' : yieldPredictions[crop.crop_name] ? 'View Yield' : 'Quick Yield View'}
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
