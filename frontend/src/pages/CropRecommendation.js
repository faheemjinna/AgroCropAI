import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
  FiZap,
  FiDatabase,
  FiSearch,
  FiX
} from 'react-icons/fi';
import '../App.css';

const CropRecommendation = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [availableStates, setAvailableStates] = useState([]);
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
  const [formData, setFormData] = useState({
    N: '',
    P: '',
    K: '',
    temperature: '',
    humidity: '',
    ph: '',
    updated_rainfall: '',
    States: user?.location?.state || '',
    season: 'Kharif',
  });

  // Restore recommendations and form data from navigation state
  useEffect(() => {
    if (location.state?.recommendations) {
      setRecommendations(location.state.recommendations);
    }
    if (location.state?.inputParams) {
      const inputParams = location.state.inputParams;
      setFormData({
        N: inputParams.N?.toString() || '',
        P: inputParams.P?.toString() || '',
        K: inputParams.K?.toString() || '',
        temperature: inputParams.temperature?.toString() || '',
        humidity: inputParams.humidity?.toString() || '',
        ph: inputParams.ph?.toString() || '',
        updated_rainfall: inputParams.updated_rainfall?.toString() || inputParams.rainfall?.toString() || '',
        States: inputParams.States || user?.location?.state || '',
        season: inputParams.season || 'Kharif',
      });
    }
  }, [location.state, user?.location?.state]);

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
    
    // Match state from CSV to available states (case-insensitive)
    let matchedState = '';
    if (row.States && availableStates.length > 0) {
      const csvState = row.States.trim();
      // Try exact match first
      matchedState = availableStates.find(state => state.toLowerCase() === csvState.toLowerCase()) || '';
      // If no exact match, try partial match
      if (!matchedState) {
        matchedState = availableStates.find(state => 
          state.toLowerCase().includes(csvState.toLowerCase()) || 
          csvState.toLowerCase().includes(state.toLowerCase())
        ) || '';
      }
      // If still no match, use the CSV value (might be added to dropdown later)
      if (!matchedState) {
        matchedState = csvState;
      }
    } else if (row.States) {
      matchedState = row.States.trim();
    }
    
    setFormData({
      N: row.N ? parseFloat(row.N).toFixed(2) : '',
      P: row.P ? parseFloat(row.P).toFixed(2) : '',
      K: row.K ? parseFloat(row.K).toFixed(2) : '',
      temperature: row.temperature ? parseFloat(row.temperature).toFixed(2) : '',
      humidity: row.humidity ? parseFloat(row.humidity).toFixed(2) : '',
      ph: row.ph ? parseFloat(row.ph).toFixed(2) : '',
      updated_rainfall: row.updated_rainfall ? parseFloat(row.updated_rainfall).toFixed(2) : (row.rainfall ? parseFloat(row.rainfall).toFixed(2) : ''),
      States: matchedState || user?.location?.state || '',
      season: row.season || 'Kharif',
    });
    setShowDataSelector(false);
    toast.success('Form prefilled with selected data!');
  };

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

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Crop Recommendation</h1>
        <p className="page-subtitle">Get AI-powered crop recommendations based on soil nutrients, climate, and regional data</p>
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
                    placeholder="e.g., Kerala"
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

      <div className="card" style={{ marginBottom: '30px' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="card-header-icon">
              <FiCrop size={24} />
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
                placeholder="e.g., 6.5"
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
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Analyze Yield Button */}
            <div style={{ marginTop: '30px', padding: '20px', background: 'var(--green-gradient-light)', borderRadius: '12px', textAlign: 'center' }}>
              <button
                onClick={() => {
                  navigate('/yield-prediction', {
                    state: {
                      fromRecommendations: true,
                      recommendations: recommendations,
                      inputParams: formData
                    }
                  });
                }}
                className="btn btn-primary"
                style={{
                  padding: '14px 32px',
                  fontSize: '16px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <FiBarChart2 size={20} />
                Analyze Yield & Get Enhanced Rankings
              </button>
              <p style={{ marginTop: '12px', fontSize: '14px', color: 'var(--gray-600)' }}>
                Get comprehensive yield analysis, fertilizer requirements, and data-driven crop rankings
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CropRecommendation;
