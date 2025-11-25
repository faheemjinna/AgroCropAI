import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiBarChart2, 
  FiTrendingUp, 
  FiCrop, 
  FiCalendar, 
  FiDroplet, 
  FiCloud,
  FiArrowLeft,
  FiCheckCircle,
  FiAward,
  FiInfo,
  FiPackage,
  FiDollarSign,
  FiAlertCircle,
  FiChevronDown,
  FiChevronUp,
  FiMapPin,
  FiThermometer,
  FiDatabase,
  FiSearch,
  FiX
} from 'react-icons/fi';
import '../App.css';

const YieldPrediction = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [expandedCrop, setExpandedCrop] = useState(null);
  const [showDataSelector, setShowDataSelector] = useState(false);
  const [csvData, setCsvData] = useState([]);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvFilters, setCsvFilters] = useState({
    state: '',
    season: '',
    crop: '',
  });
  const [selectedRow, setSelectedRow] = useState(null);
  
  // Check if coming from recommendations
  const fromRecommendations = location.state?.fromRecommendations || false;
  const initialRecommendations = location.state?.recommendations || null;
  const initialInputParams = location.state?.inputParams || null;

  // Form data for standalone mode
  const [formData, setFormData] = useState({
    cropName: '',
    season: '',
    N: '',
    P: '',
    K: '',
    temperature: '',
    humidity: '',
    ph: '',
    rainfall: '',
    state: user?.location?.state || '',
  });

  useEffect(() => {
    // If coming from recommendations, automatically analyze
    if (fromRecommendations && initialRecommendations && initialInputParams) {
      handleAnalyzeYield(initialRecommendations, initialInputParams);
    }
  }, []);

  // Fetch CSV data when selector is opened
  useEffect(() => {
    if (showDataSelector) {
      loadCSVData();
    }
  }, [showDataSelector, csvFilters]);

  const loadCSVData = async () => {
    setCsvLoading(true);
    try {
      const params = new URLSearchParams({
        limit: '50',
        offset: '0'
      });
      if (csvFilters.state) params.append('state', csvFilters.state);
      if (csvFilters.season) params.append('season', csvFilters.season);
      if (csvFilters.crop) params.append('crop', csvFilters.crop);

      const response = await api.get(`/crops/csv-data?${params.toString()}`);
      setCsvData(response.data.data || []);
    } catch (error) {
      console.error('Error loading CSV data:', error);
      toast.error('Failed to load CSV data');
    } finally {
      setCsvLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setCsvFilters({
      ...csvFilters,
      [e.target.name]: e.target.value
    });
  };

  const handleRowSelect = (row) => {
    setSelectedRow(row);
    setFormData({
      cropName: row.label || '',
      season: row.season || '',
      N: row.N ? parseFloat(row.N).toFixed(2) : '',
      P: row.P ? parseFloat(row.P).toFixed(2) : '',
      K: row.K ? parseFloat(row.K).toFixed(2) : '',
      temperature: row.temperature ? parseFloat(row.temperature).toFixed(2) : '',
      humidity: row.humidity ? parseFloat(row.humidity).toFixed(2) : '',
      ph: row.ph ? parseFloat(row.ph).toFixed(2) : '',
      rainfall: row.updated_rainfall ? parseFloat(row.updated_rainfall).toFixed(2) : (row.rainfall ? parseFloat(row.rainfall).toFixed(2) : ''),
      state: row.States || user?.location?.state || '',
    });
    setShowDataSelector(false);
    toast.success('Form prefilled with selected data!');
  };

  const handleSingleCropAnalysis = async () => {
    if (!formData.cropName) {
      toast.error('Please enter a crop name');
      return;
    }

    setLoading(true);
    setAnalysis(null);
    
    try {
      const inputParams = {
        N: formData.N,
        P: formData.P,
        K: formData.K,
        temperature: formData.temperature,
        humidity: formData.humidity,
        ph: formData.ph,
        updated_rainfall: formData.rainfall,
        States: formData.state,
        season: formData.season
      };

      const response = await api.post('/crops/analyze-single-crop', {
        cropName: formData.cropName,
        inputParams
      });

      setAnalysis(response.data);
      toast.success('Crop analysis completed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to analyze crop');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAnalyzeYield = async (recommendations = null, inputParams = null) => {
    setLoading(true);
    setAnalysis(null);
    
    try {
      const recommendationsToUse = recommendations || initialRecommendations;
      const inputParamsToUse = inputParams || {
        N: formData.N,
        P: formData.P,
        K: formData.K,
        temperature: formData.temperature,
        humidity: formData.humidity,
        ph: formData.ph,
        updated_rainfall: formData.rainfall,
        States: formData.state,
        season: formData.season
      };

      if (!recommendationsToUse) {
        toast.error('Please provide crop recommendations first');
        return;
      }

      const response = await api.post('/crops/analyze-yield', {
        recommendations: recommendationsToUse,
        inputParams: inputParamsToUse
      });

      setAnalysis(response.data);
      toast.success('Yield analysis completed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to analyze yield');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStandaloneSubmit = async (e) => {
    e.preventDefault();
    // For standalone mode, analyze single crop
    await handleSingleCropAnalysis();
  };

  const toggleExpand = (index) => {
    setExpandedCrop(expandedCrop === index ? null : index);
  };

  const getConfidenceColor = (score) => {
    if (score >= 0.8) return '#2d8659';
    if (score >= 0.6) return '#4a9d75';
    if (score >= 0.4) return '#8b6f47';
    return '#d4c4a8';
  };

  const getPositionChangeColor = (change) => {
    if (change > 0) return '#2d8659'; // Green for moved up
    if (change < 0) return '#dc2626'; // Red for moved down
    return '#6b7280'; // Gray for no change
  };

  return (
    <div className="page-content">
      <div className="page-header">
        {fromRecommendations && (
          <button
            onClick={() => navigate('/crop-recommendation', { 
              state: { 
                recommendations: initialRecommendations,
                inputParams: initialInputParams 
              } 
            })}
            className="btn btn-secondary"
            style={{ 
              marginBottom: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px'
            }}
          >
            <FiArrowLeft size={18} />
            Back to Recommendations
          </button>
        )}
        <h1 className="page-title">Comprehensive Yield Analysis</h1>
        <p className="page-subtitle">
          {fromRecommendations 
            ? 'Data-driven yield analysis with enhanced rankings and fertilizer requirements'
            : 'Get comprehensive yield analysis for your crop recommendations'}
        </p>
      </div>

      {/* CSV Data Selector Modal */}
      {showDataSelector && (
        <div className="data-selector-overlay" onClick={() => setShowDataSelector(false)}>
          <div className="data-selector-modal" onClick={(e) => e.stopPropagation()}>
            <div className="data-selector-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <FiDatabase size={24} color="var(--primary-green-dark)" />
                <h3 style={{ margin: 0, color: 'var(--primary-green-dark)' }}>Select Data to Prefill</h3>
              </div>
              <button 
                className="close-button"
                onClick={() => setShowDataSelector(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '8px' }}
              >
                <FiX size={24} color="var(--gray-600)" />
              </button>
            </div>

            {/* Filters */}
            <div style={{ padding: '20px', borderBottom: '1px solid var(--gray-200)', background: 'var(--gray-50)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '13px', marginBottom: '6px' }}>Filter by State</label>
                  <input
                    type="text"
                    name="state"
                    value={csvFilters.state}
                    onChange={handleFilterChange}
                    placeholder="e.g., Tamil Nadu"
                    style={{ padding: '8px 12px', fontSize: '14px' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '13px', marginBottom: '6px' }}>Filter by Season</label>
                  <select
                    name="season"
                    value={csvFilters.season}
                    onChange={handleFilterChange}
                    style={{ padding: '8px 12px', fontSize: '14px' }}
                  >
                    <option value="">All Seasons</option>
                    <option value="Kharif">Kharif</option>
                    <option value="Rabi">Rabi</option>
                    <option value="Zaid">Zaid</option>
                    <option value="Perennial">Perennial</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '13px', marginBottom: '6px' }}>Filter by Crop</label>
                  <input
                    type="text"
                    name="crop"
                    value={csvFilters.crop}
                    onChange={handleFilterChange}
                    placeholder="e.g., Rice"
                    style={{ padding: '8px 12px', fontSize: '14px' }}
                  />
                </div>
              </div>
              <button
                onClick={loadCSVData}
                className="btn btn-primary"
                style={{ marginTop: '15px', padding: '10px 20px', fontSize: '14px' }}
                disabled={csvLoading}
              >
                <FiSearch size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                {csvLoading ? 'Loading...' : 'Search'}
              </button>
            </div>

            {/* Data Table */}
            <div className="data-selector-content">
              {csvLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--gray-600)' }}>
                  Loading data...
                </div>
              ) : csvData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--gray-600)' }}>
                  No data found. Try adjusting filters.
                </div>
              ) : (
                <div className="csv-data-table">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Crop</th>
                        <th>State</th>
                        <th>Season</th>
                        <th>N</th>
                        <th>P</th>
                        <th>K</th>
                        <th>Temp</th>
                        <th>Humidity</th>
                        <th>pH</th>
                        <th>Rainfall</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvData.map((row, index) => (
                        <tr 
                          key={index}
                          className={selectedRow === row ? 'selected-row' : ''}
                          onClick={() => handleRowSelect(row)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>{index + 1}</td>
                          <td><strong>{row.label || 'N/A'}</strong></td>
                          <td>{row.States || 'N/A'}</td>
                          <td>{row.season || 'N/A'}</td>
                          <td>{row.N?.toFixed(1) || 'N/A'}</td>
                          <td>{row.P?.toFixed(1) || 'N/A'}</td>
                          <td>{row.K?.toFixed(1) || 'N/A'}</td>
                          <td>{row.temperature?.toFixed(1) || 'N/A'}°C</td>
                          <td>{row.humidity?.toFixed(1) || 'N/A'}%</td>
                          <td>{row.ph?.toFixed(2) || 'N/A'}</td>
                          <td>{row.updated_rainfall?.toFixed(2) || row.rainfall?.toFixed(2) || 'N/A'}mm</td>
                          <td>
                            <button
                              className="btn-prefill"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRowSelect(row);
                              }}
                            >
                              Use
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Standalone Form */}
      {!fromRecommendations && !analysis && (
        <div className="card" style={{ marginBottom: '30px' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="card-header-icon">
                <FiBarChart2 size={24} />
              </div>
              <h3 className="card-title">Input Parameters</h3>
            </div>
            <button
              onClick={() => setShowDataSelector(true)}
              className="btn btn-secondary"
              style={{ 
                padding: '10px 20px', 
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <FiDatabase size={16} />
              Prefill from Data
            </button>
          </div>

          <form onSubmit={handleStandaloneSubmit}>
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
                  placeholder="e.g., Coconut, Rice, Coffee"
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
                  <option value="Kharif">Kharif</option>
                  <option value="Rabi">Rabi</option>
                  <option value="Zaid">Zaid</option>
                  <option value="Perennial">Perennial</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="N">Nitrogen (N)</label>
                <input
                  type="number"
                  id="N"
                  name="N"
                  value={formData.N}
                  onChange={handleChange}
                  placeholder="e.g., 29"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="P">Phosphorus (P)</label>
                <input
                  type="number"
                  id="P"
                  name="P"
                  value={formData.P}
                  onChange={handleChange}
                  placeholder="e.g., 8"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="K">Potassium (K)</label>
                <input
                  type="number"
                  id="K"
                  name="K"
                  value={formData.K}
                  onChange={handleChange}
                  placeholder="e.g., 28"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="temperature">Temperature (°C)</label>
                <input
                  type="number"
                  id="temperature"
                  name="temperature"
                  value={formData.temperature}
                  onChange={handleChange}
                  placeholder="e.g., 26.87"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="humidity">Humidity (%)</label>
                <input
                  type="number"
                  id="humidity"
                  name="humidity"
                  value={formData.humidity}
                  onChange={handleChange}
                  placeholder="e.g., 91.73"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="ph">pH</label>
                <input
                  type="number"
                  id="ph"
                  name="ph"
                  value={formData.ph}
                  onChange={handleChange}
                  placeholder="e.g., 6.1"
                  step="0.01"
                  min="0"
                  max="14"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="rainfall">Rainfall (mm)</label>
                <input
                  type="number"
                  id="rainfall"
                  name="rainfall"
                  value={formData.rainfall}
                  onChange={handleChange}
                  placeholder="e.g., 214.42"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="state">State</label>
                <input
                  type="text"
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="e.g., Tamil Nadu"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="season">Season</label>
                <select
                  id="season"
                  name="season"
                  value={formData.season}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Season</option>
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
              {loading ? 'Analyzing...' : 'Analyze Yield'}
            </button>
          </form>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="card">
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--gray-600)' }}>
            <div style={{ fontSize: '18px', marginBottom: '10px' }}>Analyzing yield data...</div>
            <div style={{ fontSize: '14px' }}>This may take a few moments</div>
          </div>
        </div>
      )}

      {/* Single Crop Analysis Results */}
      {analysis && analysis.analysis && !fromRecommendations && (
        <div className="card">
          <div className="card-header">
            <div className="card-header-icon">
              <FiCrop size={24} />
            </div>
            <h3 className="card-title">Crop Analysis: {analysis.analysis.cropName}</h3>
          </div>

          {/* Crop Overview */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px',
            marginBottom: '30px',
            padding: '20px',
            background: 'var(--green-gradient-light)',
            borderRadius: '12px'
          }}>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Confidence Score</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: getConfidenceColor(analysis.analysis.finalConfidenceScore) }}>
                {(analysis.analysis.finalConfidenceScore * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Data Support</div>
              <div style={{ fontSize: '18px', fontWeight: '600', color: analysis.analysis.dataSupportLevel === 'Strong' ? '#2d8659' : analysis.analysis.dataSupportLevel === 'Moderate' ? '#4a9d75' : '#8b6f47' }}>
                {analysis.analysis.dataSupportLevel}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Yield Range (Low)</div>
              <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--gray-800)' }}>
                {analysis.analysis.yieldAnalysis.expectedYieldRange.low} {analysis.analysis.yieldAnalysis.expectedYieldRange.unit}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Yield Range (High)</div>
              <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--primary-green-dark)' }}>
                {analysis.analysis.yieldAnalysis.expectedYieldRange.high} {analysis.analysis.yieldAnalysis.expectedYieldRange.unit}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Fertilizer Cost</div>
              <div style={{ fontSize: '18px', fontWeight: '600', color: '#dc2626' }}>
                ₹{analysis.analysis.yieldAnalysis.fertilizerAmendmentRequirements.totalCost.toLocaleString()}/ha
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginBottom: '5px' }}>Time to Harvest</div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                {analysis.analysis.yieldAnalysis.timeToFirstHarvest}
              </div>
            </div>
          </div>

          {/* Comprehensive Reasoning */}
          <div style={{ marginBottom: '30px', padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid var(--gray-200)' }}>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
              <FiInfo size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Comprehensive Analysis
            </h4>
            <p style={{ fontSize: '15px', color: 'var(--gray-700)', lineHeight: '1.8' }}>
              {analysis.analysis.comprehensiveReasoning}
            </p>
          </div>

          {/* Yield Analysis Details */}
          <div style={{ marginBottom: '30px' }}>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
              <FiTrendingUp size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Yield Analysis
            </h4>
            <div style={{ padding: '20px', background: 'var(--green-gradient-light)', borderRadius: '12px', marginBottom: '15px' }}>
              <div style={{ fontSize: '14px', marginBottom: '10px' }}>
                <strong>Low Scenario:</strong> {analysis.analysis.yieldAnalysis.expectedYieldRange.lowScenario}
              </div>
              <div style={{ fontSize: '14px' }}>
                <strong>High Scenario:</strong> {analysis.analysis.yieldAnalysis.expectedYieldRange.highScenario}
              </div>
            </div>

            {analysis.analysis.yieldLimitingFactors && analysis.analysis.yieldLimitingFactors.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-700)' }}>
                  Yield Limiting Factors:
                </div>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  {analysis.analysis.yieldLimitingFactors.map((factor, idx) => (
                    <li key={idx} style={{ fontSize: '14px', color: 'var(--gray-700)', marginBottom: '8px', lineHeight: '1.6' }}>
                      {factor}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Fertilizer Requirements */}
          <div style={{ marginBottom: '30px' }}>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
              <FiPackage size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Fertilizer Amendment Requirements
            </h4>
            <div style={{ padding: '20px', background: '#fef3c7', borderRadius: '12px', border: '1px solid #fcd34d' }}>
              <div style={{ fontSize: '15px', marginBottom: '15px', lineHeight: '1.6' }}>
                {analysis.analysis.yieldAnalysis.fertilizerAmendmentRequirements.summary}
              </div>
              <div style={{ 
                fontSize: '16px', 
                fontWeight: '700', 
                color: '#92400e',
                padding: '12px',
                background: 'white',
                borderRadius: '8px',
                marginTop: '10px'
              }}>
                Total Annual Cost: ₹{analysis.analysis.yieldAnalysis.fertilizerAmendmentRequirements.totalCost.toLocaleString()}/hectare
              </div>
            </div>
          </div>

          {/* Suitability Factors */}
          <div style={{ marginBottom: '30px' }}>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
              <FiCheckCircle size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Suitability Assessment
            </h4>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '15px' 
            }}>
              {Object.entries(analysis.analysis.suitabilityFactors).map(([key, value]) => (
                <div key={key} style={{ 
                  padding: '15px', 
                  background: 'white', 
                  borderRadius: '8px',
                  border: '1px solid var(--gray-200)'
                }}>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px', textTransform: 'capitalize' }}>
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </div>
                  <div style={{ 
                    fontSize: '16px', 
                    fontWeight: '600', 
                    color: value === 'excellent' || value === 'high' ? '#2d8659' : 
                           value === 'good' || value === 'medium' ? '#4a9d75' : 
                           value === 'moderate' ? '#8b6f47' : '#d4c4a8',
                    textTransform: 'capitalize'
                  }}>
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Success Requirements */}
          {analysis.analysis.keySuccessRequirements && analysis.analysis.keySuccessRequirements.length > 0 && (
            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
                <FiAlertCircle size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Key Success Requirements
              </h4>
              <div style={{ padding: '20px', background: '#eff6ff', borderRadius: '12px', border: '1px solid #93c5fd' }}>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  {analysis.analysis.keySuccessRequirements.map((req, idx) => (
                    <li key={idx} style={{ fontSize: '14px', color: '#1e40af', marginBottom: '10px', lineHeight: '1.6' }}>
                      {req}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* CSV Yield Statistics */}
          {analysis.analysis.csvYieldStats && (
            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: 'var(--gray-800)' }}>
                <FiBarChart2 size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Historical Yield Data (from CSV)
              </h4>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
                gap: '15px',
                padding: '20px',
                background: 'white',
                borderRadius: '12px',
                border: '1px solid var(--gray-200)'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Records Found</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {analysis.analysis.csvYieldStats.recordCount}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Average Yield</div>
                  <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    {analysis.analysis.csvYieldStats.averageYield} tons/ha
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Min Yield</div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--gray-700)' }}>
                    {analysis.analysis.csvYieldStats.minYield} tons/ha
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Max Yield</div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--gray-700)' }}>
                    {analysis.analysis.csvYieldStats.maxYield} tons/ha
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Std Deviation</div>
                  <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-700)' }}>
                    {analysis.analysis.csvYieldStats.stdDev} tons/ha
                  </div>
                </div>
                {analysis.analysis.csvYieldStats.averageFertilizer > 0 && (
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '5px' }}>Avg Fertilizer</div>
                    <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-700)' }}>
                      ₹{analysis.analysis.csvYieldStats.averageFertilizer.toLocaleString()}/ha
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Market Viability */}
          <div style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(45, 134, 89, 0.1) 0%, rgba(74, 157, 117, 0.05) 100%)', borderRadius: '12px' }}>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '10px', color: 'var(--gray-800)' }}>
              <FiDollarSign size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Market Viability
            </h4>
            <p style={{ fontSize: '15px', color: 'var(--gray-700)', lineHeight: '1.6', margin: 0 }}>
              {analysis.analysis.yieldAnalysis.marketViability}
            </p>
          </div>
        </div>
      )}

      {/* Analysis Results - Multi Crop (from Recommendations) */}
      {analysis && analysis.enhancedRecommendations && (
        <>
          {/* Summary Card */}
          {analysis.summary && (
            <div className="card" style={{ marginBottom: '30px', background: 'linear-gradient(135deg, rgba(45, 134, 89, 0.1) 0%, rgba(74, 157, 117, 0.05) 100%)' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiInfo size={24} />
                </div>
                <h3 className="card-title">Executive Summary</h3>
              </div>
              
              {analysis.summary.criticalWarnings && analysis.summary.criticalWarnings.length > 0 && (
                <div style={{ marginBottom: '20px', padding: '15px', background: '#fef2f2', borderRadius: '8px', borderLeft: '4px solid #dc2626' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <FiAlertCircle size={20} color="#dc2626" />
                    <strong style={{ color: '#dc2626' }}>Critical Warnings</strong>
                  </div>
                  {analysis.summary.criticalWarnings.map((warning, idx) => (
                    <div key={idx} style={{ marginTop: '8px', color: '#991b1b', fontSize: '14px' }}>
                      • {warning}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Top 3 Crops</div>
                  {analysis.summary.top3Crops?.map((crop, idx) => (
                    <div key={idx} style={{ fontSize: '16px', fontWeight: '600', color: 'var(--primary-green-dark)', marginTop: '5px' }}>
                      {idx + 1}. {crop.name} (Score: {crop.finalConfidenceScore?.toFixed(3)})
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '5px' }}>Estimated Investment</div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                    ₹{analysis.summary.estimatedInvestment?.top3Average?.toLocaleString()}/ha
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginTop: '5px' }}>
                    {analysis.summary.estimatedInvestment?.breakdown}
                  </div>
                </div>
              </div>

              {analysis.summary.majorRankingChanges && analysis.summary.majorRankingChanges.length > 0 && (
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px', color: 'var(--gray-700)' }}>
                    Major Ranking Changes:
                  </div>
                  {analysis.summary.majorRankingChanges.map((change, idx) => (
                    <div key={idx} style={{ marginTop: '8px', fontSize: '14px', color: 'var(--gray-700)' }}>
                      • <strong>{change.crop}</strong>: {change.change} - {change.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Enhanced Recommendations */}
          <div className="card">
            <div className="card-header">
              <div className="card-header-icon">
                <FiAward size={24} />
              </div>
              <h3 className="card-title">Enhanced Top 10 Crop Rankings</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {analysis.enhancedRecommendations.map((crop, index) => (
                <div
                  key={index}
                  style={{
                    border: `2px solid ${getConfidenceColor(crop.finalConfidenceScore)}`,
                    borderRadius: '12px',
                    padding: '24px',
                    background: index < 3 ? `linear-gradient(135deg, ${getConfidenceColor(crop.finalConfidenceScore)}15 0%, ${getConfidenceColor(crop.finalConfidenceScore)}05 100%)` : 'white',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <span style={{
                          background: index < 3 ? 'var(--green-gradient)' : 'var(--gray-200)',
                          color: index < 3 ? 'white' : 'var(--gray-700)',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '14px',
                          fontWeight: '700'
                        }}>
                          Rank #{crop.finalRank}
                        </span>
                        {index < 3 && (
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
                            <FiAward size={12} /> Top Choice
                          </span>
                        )}
                        {crop.positionChange !== 0 && (
                          <span style={{
                            background: crop.positionChange > 0 ? '#d1fae5' : '#fee2e2',
                            color: crop.positionChange > 0 ? '#065f46' : '#991b1b',
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            {crop.positionChange > 0 ? '↑' : '↓'} {crop.positionChangeText}
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '22px', fontWeight: '700', color: 'var(--gray-800)', margin: '8px 0' }}>
                        {crop.crop_name}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <div>
                          <span style={{ fontSize: '13px', color: 'var(--gray-600)' }}>Final Score: </span>
                          <span style={{ fontSize: '18px', fontWeight: '700', color: getConfidenceColor(crop.finalConfidenceScore) }}>
                            {(crop.finalConfidenceScore * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span style={{ fontSize: '13px', color: 'var(--gray-600)' }}>Original Rank: </span>
                          <span style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-700)' }}>
                            #{crop.originalRank}
                          </span>
                        </div>
                        <div>
                          <span style={{ fontSize: '13px', color: 'var(--gray-600)' }}>Data Support: </span>
                          <span style={{ fontSize: '14px', fontWeight: '600', color: crop.dataSupportLevel === 'Strong' ? '#2d8659' : crop.dataSupportLevel === 'Moderate' ? '#4a9d75' : '#8b6f47' }}>
                            {crop.dataSupportLevel}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleExpand(index)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '8px',
                        color: 'var(--gray-600)'
                      }}
                    >
                      {expandedCrop === index ? <FiChevronUp size={24} /> : <FiChevronDown size={24} />}
                    </button>
                  </div>

                  {/* Yield Analysis Summary */}
                  {crop.yieldAnalysis && (
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                      gap: '15px',
                      marginTop: '15px',
                      padding: '15px',
                      background: 'var(--gray-50)',
                      borderRadius: '8px'
                    }}>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '4px' }}>Expected Yield (Low)</div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                          {crop.yieldAnalysis.expectedYieldRange.low} {crop.yieldAnalysis.expectedYieldRange.unit}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '4px' }}>Expected Yield (High)</div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--primary-green-dark)' }}>
                          {crop.yieldAnalysis.expectedYieldRange.high} {crop.yieldAnalysis.expectedYieldRange.unit}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '4px' }}>Fertilizer Cost</div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: '#dc2626' }}>
                          ₹{crop.yieldAnalysis.fertilizerAmendmentRequirements.totalCost.toLocaleString()}/ha
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '4px' }}>Time to Harvest</div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--gray-800)' }}>
                          {crop.yieldAnalysis.timeToFirstHarvest}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Expanded Details */}
                  {expandedCrop === index && (
                    <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '2px solid var(--gray-200)' }}>
                      {/* Yield Details */}
                      {crop.yieldAnalysis && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-800)' }}>
                            Yield Analysis
                          </h4>
                          <div style={{ padding: '15px', background: 'var(--green-gradient-light)', borderRadius: '8px', marginBottom: '10px' }}>
                            <div style={{ fontSize: '14px', marginBottom: '8px' }}>
                              <strong>Low Scenario:</strong> {crop.yieldAnalysis.expectedYieldRange.lowScenario}
                            </div>
                            <div style={{ fontSize: '14px' }}>
                              <strong>High Scenario:</strong> {crop.yieldAnalysis.expectedYieldRange.highScenario}
                            </div>
                          </div>
                          
                          {crop.yieldAnalysis.yieldLimitingFactors && crop.yieldAnalysis.yieldLimitingFactors.length > 0 && (
                            <div style={{ marginTop: '15px' }}>
                              <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: 'var(--gray-700)' }}>
                                Yield Limiting Factors:
                              </div>
                              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                {crop.yieldAnalysis.yieldLimitingFactors.map((factor, idx) => (
                                  <li key={idx} style={{ fontSize: '14px', color: 'var(--gray-700)', marginBottom: '5px' }}>
                                    {factor}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Fertilizer Requirements */}
                      {crop.yieldAnalysis?.fertilizerAmendmentRequirements && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-800)' }}>
                            Fertilizer Amendment Requirements
                          </h4>
                          <div style={{ padding: '15px', background: '#fef3c7', borderRadius: '8px' }}>
                            <div style={{ fontSize: '14px', marginBottom: '10px' }}>
                              {crop.yieldAnalysis.fertilizerAmendmentRequirements.summary}
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
                              Total Annual Cost: ₹{crop.yieldAnalysis.fertilizerAmendmentRequirements.totalCost.toLocaleString()}/hectare
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Key Success Requirements */}
                      {crop.keySuccessRequirements && crop.keySuccessRequirements.length > 0 && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-800)' }}>
                            Key Success Requirements
                          </h4>
                          <ul style={{ margin: 0, paddingLeft: '20px' }}>
                            {crop.keySuccessRequirements.map((req, idx) => (
                              <li key={idx} style={{ fontSize: '14px', color: 'var(--gray-700)', marginBottom: '8px' }}>
                                {req}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* CSV Yield Stats */}
                      {crop.csvYieldStats && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-800)' }}>
                            Historical Yield Data (from CSV)
                          </h4>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px' }}>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--gray-600)' }}>Records Found</div>
                              <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                {crop.csvYieldStats.recordCount}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--gray-600)' }}>Average Yield</div>
                              <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                                {crop.csvYieldStats.averageYield} tons/ha
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '12px', color: 'var(--gray-600)' }}>Range</div>
                              <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--gray-700)' }}>
                                {crop.csvYieldStats.minYield} - {crop.csvYieldStats.maxYield} tons/ha
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Comprehensive Reasoning */}
                      {crop.reasoning && (
                        <div>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--gray-800)' }}>
                            Analysis Reasoning
                          </h4>
                          <p style={{ fontSize: '14px', color: 'var(--gray-700)', lineHeight: '1.6' }}>
                            {crop.reasoning}
                          </p>
                        </div>
                      )}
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

export default YieldPrediction;
