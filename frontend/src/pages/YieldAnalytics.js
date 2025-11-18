import React, { useState, useEffect } from 'react';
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
  FiArrowDown
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import '../App.css';

const YieldAnalytics = () => {
  const [states, setStates] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [yieldData, setYieldData] = useState(null);
  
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
        font: { size: 20, color: '#1f2937' }
      },
      xaxis: {
        title: 'Year',
        gridcolor: '#e5e7eb',
        showgrid: true
      },
      yaxis: {
        title: 'Yield',
        gridcolor: '#e5e7eb',
        showgrid: true
      },
      plot_bgcolor: 'white',
      paper_bgcolor: 'white',
      hovermode: 'closest',
      legend: {
        x: 0,
        y: 1,
        bgcolor: 'rgba(255, 255, 255, 0.8)',
        bordercolor: '#e5e7eb',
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
            color: '#6b7280',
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
          font: { color: '#6b7280', size: 12 }
        }
      ]
    };

    const data = predictions.length > 0 
      ? [historicalTrace, confidenceTrace, predictionsTrace]
      : [historicalTrace];

    return { data, layout };
  };

  const plotData = preparePlotData();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { 
      opacity: 1, 
      scale: 1,
      transition: { duration: 0.4 }
    }
  };

  return (
    <motion.div 
      className="page-content"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div className="page-header" variants={itemVariants}>
        <h1 className="page-title">Yield Analytics & Predictions</h1>
        <p className="page-subtitle">Analyze historical yield data and get predictions for future years</p>
      </motion.div>

      {/* Filters Card */}
      <motion.div 
        className="card" 
        style={{ marginBottom: '30px' }}
        variants={cardVariants}
        whileHover={{ scale: 1.01 }}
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

        <motion.button
          type="button"
          onClick={handleLoadData}
          className="btn btn-primary btn-block"
          disabled={dataLoading || !filters.crop || !filters.state}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {dataLoading ? 'Loading Data...' : 'Load & Analyze Data'}
        </motion.button>
      </motion.div>

      {/* Graph Card */}
      <AnimatePresence>
        {plotData && (
          <motion.div 
            className="card" 
            style={{ marginBottom: '30px' }}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            whileHover={{ scale: 1.01 }}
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* Statistics Card */}
      <AnimatePresence>
        {yieldData && (
          <motion.div 
            className="card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiTrendingUp size={24} />
              </div>
              <h3 className="card-title">Statistics</h3>
            </div>
            
            <div className="analytics-grid">
              <motion.div 
                className="analytics-card"
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="analytics-icon">
                  <FiCalendar size={32} />
                </div>
                <div className="analytics-label">Year Range</div>
                <div className="analytics-value">
                  {yieldData.statistics.yearRange.from} - {yieldData.statistics.yearRange.to}
                </div>
              </motion.div>

              <motion.div 
                className="analytics-card"
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="analytics-icon">
                  <FiDatabase size={32} />
                </div>
                <div className="analytics-label">Total Records</div>
                <div className="analytics-value">{yieldData.statistics.totalRecords}</div>
              </motion.div>

              <motion.div 
                className="analytics-card"
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="analytics-icon">
                  <FiTrendingUp size={32} />
                </div>
                <div className="analytics-label">Average Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.averageYield.toFixed(2)}
                </div>
              </motion.div>

              <motion.div 
                className="analytics-card"
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="analytics-icon">
                  <FiArrowUp size={32} />
                </div>
                <div className="analytics-label">Maximum Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.maxYield.toFixed(2)}
                </div>
              </motion.div>

              <motion.div 
                className="analytics-card"
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="analytics-icon">
                  <FiArrowDown size={32} />
                </div>
                <div className="analytics-label">Minimum Yield</div>
                <div className="analytics-value">
                  {yieldData.statistics.minYield.toFixed(2)}
                </div>
              </motion.div>

              {yieldData.predictions && yieldData.predictions.length > 0 && (
                <motion.div 
                  className="analytics-card"
                  whileHover={{ scale: 1.05, y: -5 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <div className="analytics-icon">
                    <FiZap size={32} />
                  </div>
                  <div className="analytics-label">Next Year Prediction</div>
                  <div className="analytics-value">
                    {yieldData.predictions[0].yield.toFixed(2)}
                    <span style={{ fontSize: '12px', color: '#6b7280', marginLeft: '5px' }}>
                      ({yieldData.predictions[0].confidence}% confidence)
                    </span>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Predictions Table */}
            {yieldData.predictions && yieldData.predictions.length > 0 && (
              <motion.div 
                style={{ marginTop: '30px' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <h4 style={{ marginBottom: '15px', color: '#1f2937' }}>Future Predictions</h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: 'var(--green-gradient-light)', borderBottom: '2px solid #22c55e' }}>
                        <th style={{ padding: '12px', textAlign: 'left', color: '#1f2937' }}>Year</th>
                        <th style={{ padding: '12px', textAlign: 'left', color: '#1f2937' }}>Predicted Yield</th>
                        <th style={{ padding: '12px', textAlign: 'left', color: '#1f2937' }}>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {yieldData.predictions.map((pred, index) => (
                        <motion.tr 
                          key={index} 
                          style={{ borderBottom: '1px solid #e5e7eb' }}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          whileHover={{ backgroundColor: '#f9fafb' }}
                        >
                          <td style={{ padding: '12px', color: '#1f2937' }}>{pred.year}</td>
                          <td style={{ padding: '12px', color: '#22c55e', fontWeight: '600' }}>
                            {pred.yield.toFixed(2)}
                          </td>
                          <td style={{ padding: '12px', color: '#6b7280' }}>
                            {pred.confidence}%
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default YieldAnalytics;
