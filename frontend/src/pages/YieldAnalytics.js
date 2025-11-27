import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Plot from 'react-plotly.js';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiSearch, 
  FiBarChart2, 
  FiTrendingUp, 
  FiCalendar,
  FiDatabase,
  FiTrendingDown,
  FiZap,
  FiArrowUp,
  FiArrowDown,
  FiArrowLeft,
  FiCrop,
  FiAward
} from 'react-icons/fi';
import '../App.css';

const YieldAnalytics = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [states, setStates] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [yieldData, setYieldData] = useState(null);
  const [curatedRankings, setCuratedRankings] = useState(location.state?.curatedRankings || null);
  const [recommendations, setRecommendations] = useState(location.state?.recommendations || null);
  const [fromRecommendations, setFromRecommendations] = useState(location.state?.fromRecommendations || false);
  
  const [filters, setFilters] = useState({
    crop: '',
    state: '',
    season: '',
    fromYear: '',
    toYear: '',
    predictYears: 5
  });

  // Load states and crops on component mount
  useEffect(() => {
    loadOptions();
  }, []);

  const loadOptions = async () => {
    setLoading(true);
    try {
      const [statesRes, cropsRes] = await Promise.all([
        api.get('/crops/states'),
        api.get('/crops/crops')
      ]);
      setStates(statesRes.data.states);
      setCrops(cropsRes.data.crops);
    } catch (error) {
      toast.error('Failed to load options');
      console.error('Error loading options:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const handleLoadData = async () => {
    if (!filters.crop || !filters.state) {
      toast.error('Please select both crop and state');
      return;
    }

    setDataLoading(true);
    try {
      const params = new URLSearchParams({
        crop: filters.crop,
        state: filters.state,
        predictYears: filters.predictYears
      });
      
      if (filters.season) params.append('season', filters.season);
      if (filters.fromYear) params.append('fromYear', filters.fromYear);
      if (filters.toYear) params.append('toYear', filters.toYear);

      const response = await api.get(`/crops/yield-data?${params.toString()}`);
      setYieldData(response.data);
      toast.success('Data loaded successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load yield data');
      console.error('Error loading yield data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const preparePlotData = () => {
    if (!yieldData) return null;

    const historical = yieldData.historical || [];
    const predictions = yieldData.predictions || [];

    // Historical data trace
    const historicalTrace = {
      x: historical.map(d => d.year),
      y: historical.map(d => d.yield),
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Historical Yield',
      line: {
        color: '#22c55e',
        width: 3
      },
      marker: {
        color: '#22c55e',
        size: 8
      }
    };

    // Predictions trace
    const predictionsTrace = {
      x: predictions.map(d => d.year),
      y: predictions.map(d => d.yield),
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Predicted Yield',
      line: {
        color: '#10b981',
        width: 3,
        dash: 'dash'
      },
      marker: {
        color: '#10b981',
        size: 8,
        symbol: 'diamond'
      }
    };

    // Confidence intervals
    const confidenceUpper = predictions.map(d => d.yield * (1 + (100 - d.confidence) / 200));
    const confidenceLower = predictions.map(d => d.yield * (1 - (100 - d.confidence) / 200));

    const confidenceTrace = {
      x: [...predictions.map(d => d.year), ...predictions.map(d => d.year).reverse()],
      y: [...confidenceUpper, ...confidenceLower.reverse()],
      fill: 'toself',
      type: 'scatter',
      mode: 'lines',
      name: 'Confidence Interval',
      line: { color: 'transparent' },
      fillcolor: 'rgba(16, 185, 129, 0.2)',
      showlegend: true,
      hoverinfo: 'skip'
    };

    const layout = {
      title: {
        text: `Yield Analysis: ${yieldData.crop} in ${yieldData.state}`,
        font: { size: 20, color: 'var(--text-primary)' }
      },
      xaxis: {
        title: 'Year',
        gridcolor: 'var(--border-color)',
        showgrid: true
      },
      yaxis: {
        title: 'Yield',
        gridcolor: 'var(--border-color)',
        showgrid: true
      },
      plot_bgcolor: 'white',
      paper_bgcolor: 'white',
      hovermode: 'closest',
      legend: {
        x: 0,
        y: 1,
        bgcolor: 'var(--bg-secondary)',
        bordercolor: 'var(--border-color)',
        borderwidth: 1
      },
      shapes: [
        {
          type: 'line',
          xref: 'x',
          yref: 'y',
          x0: historical.length > 0 ? Math.max(...historical.map(d => d.year)) : 0,
          x1: historical.length > 0 ? Math.max(...historical.map(d => d.year)) : 0,
          y0: 0,
          y1: 1,
          yref: 'paper',
          line: {
            color: 'var(--text-secondary)',
            width: 2,
            dash: 'dot'
          }
        }
      ],
      annotations: [
        {
          x: historical.length > 0 ? Math.max(...historical.map(d => d.year)) : 0,
          y: 0.95,
          xref: 'x',
          yref: 'paper',
          text: 'Historical → Predictions',
          showarrow: false,
          font: { color: 'var(--text-secondary)', size: 12 }
        }
      ]
    };

    const data = predictions.length > 0 
      ? [historicalTrace, confidenceTrace, predictionsTrace]
      : [historicalTrace];

    return { data, layout };
  };

  const plotData = preparePlotData();


  // Get confidence color helper
  const getConfidenceColor = (score) => {
    if (score >= 0.8) return 'var(--primary-green-dark)';
    if (score >= 0.6) return 'var(--primary-green)';
    if (score >= 0.4) return 'var(--gray-600)';
    return 'var(--gray-400)';
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            <h1 className="page-title">Yield Analytics & Predictions</h1>
            <p className="page-subtitle">Analyze historical yield data and get predictions for future years</p>
          </div>
          {fromRecommendations && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/crop-recommendation', { 
                state: { 
                  recommendations: recommendations,
                  fromYieldAnalytics: true 
                } 
              })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px'
              }}
            >
              <FiArrowLeft size={18} />
              Back to Recommendations
            </button>
          )}
        </div>
      </div>

      {/* Curated Rankings from Crop Recommendation */}
      {curatedRankings && curatedRankings.length > 0 && (
        <div className="card" style={{ marginBottom: '30px' }}>
          <div className="card-header">
            <div className="card-header-icon">
              <FiTrendingUp size={24} />
            </div>
            <h3 className="card-title">Curated Rankings (Based on Yield Analysis)</h3>
            {fromRecommendations && (
              <div style={{ marginLeft: 'auto', fontSize: '13px', color: 'var(--text-secondary)' }}>
                From Crop Recommendations
              </div>
            )}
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
                  background: crop.newRank <= 3 ? `linear-gradient(135deg, ${getConfidenceColor(crop.confidence_score)}15 0%, ${getConfidenceColor(crop.confidence_score)}05 100%)` : 'var(--bg-secondary)',
                  transition: 'all 0.3s ease'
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
                        <h4 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {crop.crop_name}
                          {crop.newRank <= 3 && (
                            <span style={{
                              background: getConfidenceColor(crop.confidence_score),
                              color: 'white',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: '600',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <FiAward size={12} /> Top {crop.newRank}
                            </span>
                          )}
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                            Original Rank: {crop.rank}
                          </span>
                          {crop.positionChange !== 0 && (
                            <span style={{
                              fontSize: '13px',
                              fontWeight: '600',
                              color: crop.positionChange > 0 ? 'var(--primary-green-dark)' : '#dc2626',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {crop.positionChange > 0 ? '↑' : '↓'} {Math.abs(crop.positionChange)} position{crop.positionChange !== 1 && crop.positionChange !== -1 ? 's' : ''}
                            </span>
                          )}
                          <span style={{
                            fontSize: '13px',
                            padding: '4px 10px',
                            background: 'var(--green-gradient-light)',
                            borderRadius: '12px',
                            color: 'var(--primary-green-dark)',
                            fontWeight: '600'
                          }}>
                            Confidence: {(crop.confidence_score * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {crop.yieldData && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginTop: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Avg Yield</div>
                      <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                        {crop.averageYield.toFixed(2)} kg/ha
                      </div>
                    </div>
                    {crop.yieldData.predictions && crop.yieldData.predictions.length > 0 && (
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Predicted (Next Year)</div>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                          {crop.predictedYield.toFixed(2)} kg/ha
                        </div>
                      </div>
                    )}
                    {crop.yieldData.statistics && (
                      <>
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Max Yield</div>
                          <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary-green-dark)' }}>
                            {crop.yieldData.statistics.maxYield.toFixed(2)} kg/ha
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Min Yield</div>
                          <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                            {crop.yieldData.statistics.minYield.toFixed(2)} kg/ha
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    navigate('/yield-prediction', {
                      state: {
                        cropName: crop.crop_name,
                        state: crop.yieldData?.state || '',
                        season: crop.yieldData?.season || '',
                        autoSubmit: true
                      }
                    });
                  }}
                  style={{ 
                    width: '100%', 
                    marginTop: '12px',
                    fontSize: '14px'
                  }}
                >
                  <FiBarChart2 size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  View Detailed Yield Analysis
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters Card */}
      <div 
        className="card" 
        style={{ marginBottom: '30px' }}
      >
        <div className="card-header">
          <div className="card-header-icon">
            <FiSearch size={24} />
          </div>
          <h3 className="card-title">Filter Data</h3>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="crop">Crop *</label>
            <select
              id="crop"
              name="crop"
              value={filters.crop}
              onChange={handleFilterChange}
              disabled={loading}
            >
              <option value="">Select Crop</option>
              {crops.map(crop => (
                <option key={crop} value={crop}>{crop}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="state">State *</label>
            <select
              id="state"
              name="state"
              value={filters.state}
              onChange={handleFilterChange}
              disabled={loading}
            >
              <option value="">Select State</option>
              {states.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="season">Season (Optional)</label>
            <input
              type="text"
              id="season"
              name="season"
              value={filters.season}
              onChange={handleFilterChange}
              placeholder="e.g., Kharif, Rabi, Whole Year"
            />
          </div>

          <div className="form-group">
            <label htmlFor="predictYears">Years to Predict</label>
            <input
              type="number"
              id="predictYears"
              name="predictYears"
              value={filters.predictYears}
              onChange={handleFilterChange}
              min="1"
              max="10"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="fromYear">From Year (Optional)</label>
            <input
              type="number"
              id="fromYear"
              name="fromYear"
              value={filters.fromYear}
              onChange={handleFilterChange}
              placeholder="e.g., 2000"
            />
          </div>

          <div className="form-group">
            <label htmlFor="toYear">To Year (Optional)</label>
            <input
              type="number"
              id="toYear"
              name="toYear"
              value={filters.toYear}
              onChange={handleFilterChange}
              placeholder="e.g., 2020"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleLoadData}
          className="btn btn-primary btn-block"
          disabled={dataLoading || !filters.crop || !filters.state}
        >
          {dataLoading ? 'Loading Data...' : 'Load & Analyze Data'}
        </button>
      </div>

      {/* Graph Card */}
      
        {plotData && (
          <div 
            className="card" 
            style={{ marginBottom: '30px' }}
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiBarChart2 size={24} />
              </div>
              <h3 className="card-title">Yield Trend Analysis</h3>
            </div>
            <div style={{ width: '100%', height: '500px' }}>
              <Plot
                data={plotData.data}
                layout={plotData.layout}
                config={{
                  responsive: true,
                  displayModeBar: true,
                  modeBarButtonsToRemove: ['lasso2d', 'select2d'],
                  displaylogo: false
                }}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>
        )}
      

      {/* Statistics Card */}
      
        {yieldData && (
          <div 
            className="card"
            
           
           
           
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiTrendingUp size={24} />
              </div>
              <h3 className="card-title">Statistics</h3>
            </div>
            
            <div className="analytics-grid">
              <div 
                className="analytics-card"
              >
                <div className="analytics-icon">
                  <FiCalendar size={32} />
                </div>
                <div className="analytics-label">Year Range</div>
                <div className="analytics-value">
                  {yieldData.statistics.yearRange.from} - {yieldData.statistics.yearRange.to}
                </div>
              </div>

              <div 
                className="analytics-card"
              >
                <div className="analytics-icon">
                  <FiDatabase size={32} />
                </div>
                <div className="analytics-label">Total Records</div>
                <div className="analytics-value">{yieldData.statistics.totalRecords}</div>
              </div>

              <div 
                className="analytics-card"
              >
                <div className="analytics-icon">
                  <FiTrendingUp size={32} />
                </div>
                <div className="analytics-label">Average Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.averageYield.toFixed(2)}
                </div>
              </div>

              <div 
                className="analytics-card"
              >
                <div className="analytics-icon">
                  <FiArrowUp size={32} />
                </div>
                <div className="analytics-label">Maximum Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.maxYield.toFixed(2)}
                </div>
              </div>

              <div 
                className="analytics-card"
              >
                <div className="analytics-icon">
                  <FiArrowDown size={32} />
                </div>
                <div className="analytics-label">Minimum Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.minYield.toFixed(2)}
                </div>
              </div>

              {yieldData.predictions && yieldData.predictions.length > 0 && (
                <div 
                  className="analytics-card"
                >
                  <div className="analytics-icon">
                    <FiZap size={32} />
                  </div>
                  <div className="analytics-label">Next Year Prediction</div>
                  <div className="analytics-value">
                    {yieldData.predictions[0].yield.toFixed(2)}
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '5px' }}>
                      ({yieldData.predictions[0].confidence}% confidence)
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Predictions Table */}
            {yieldData.predictions && yieldData.predictions.length > 0 && (
              <div 
                style={{ marginTop: '30px' }}
              >
                <h4 style={{ marginBottom: '15px', color: 'var(--text-primary)' }}>Future Predictions</h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: 'var(--green-gradient-light)', borderBottom: '2px solid var(--primary-green)' }}>
                        <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-primary)' }}>Year</th>
                        <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-primary)' }}>Predicted Yield</th>
                        <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-primary)' }}>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {yieldData.predictions.map((pred, index) => (
                        <tr 
                          key={index} 
                          style={{ borderBottom: '1px solid var(--border-color)' }}
                        >
                          <td style={{ padding: '12px', color: 'var(--text-primary)' }}>{pred.year}</td>
                          <td style={{ padding: '12px', color: 'var(--primary-green)', fontWeight: '600' }}>
                            {pred.yield.toFixed(2)}
                          </td>
                          <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                            {pred.confidence}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      
    </div>
  );
};

export default YieldAnalytics;
