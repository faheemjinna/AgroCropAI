import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiLayers, 
  FiThermometer, 
  FiDroplet, 
  FiCloud,
  FiMapPin,
  FiCalendar,
  FiSave,
  FiRefreshCw,
  FiInfo,
  FiDatabase,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiX
} from 'react-icons/fi';
import '../App.css';

const SoilMetrics = () => {
  const { user, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [availableStates, setAvailableStates] = useState([]);

  // Helper function to format numeric values to 2 decimal places
  const formatNumericValue = (value) => {
    if (value === null || value === undefined || value === '') return '';
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return '';
    return numValue.toFixed(2);
  };

  const [formData, setFormData] = useState({
    N: formatNumericValue(user?.soilMetrics?.N),
    P: formatNumericValue(user?.soilMetrics?.P),
    K: formatNumericValue(user?.soilMetrics?.K),
    temperature: formatNumericValue(user?.soilMetrics?.temperature),
    humidity: formatNumericValue(user?.soilMetrics?.humidity),
    ph: formatNumericValue(user?.soilMetrics?.ph),
    updated_rainfall: formatNumericValue(user?.soilMetrics?.updated_rainfall),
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

  // Update form data when user changes
  useEffect(() => {
    if (user?.soilMetrics) {
      setFormData({
        N: formatNumericValue(user.soilMetrics.N),
        P: formatNumericValue(user.soilMetrics.P),
        K: formatNumericValue(user.soilMetrics.K),
        temperature: formatNumericValue(user.soilMetrics.temperature),
        humidity: formatNumericValue(user.soilMetrics.humidity),
        ph: formatNumericValue(user.soilMetrics.ph),
        updated_rainfall: formatNumericValue(user.soilMetrics.updated_rainfall),
        States: user.soilMetrics.States || user?.location?.state || '',
        season: user.soilMetrics.season || 'Kharif',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const soilMetrics = {
        N: formData.N ? parseFloat(formData.N) : undefined,
        P: formData.P ? parseFloat(formData.P) : undefined,
        K: formData.K ? parseFloat(formData.K) : undefined,
        temperature: formData.temperature ? parseFloat(formData.temperature) : undefined,
        humidity: formData.humidity ? parseFloat(formData.humidity) : undefined,
        ph: formData.ph ? parseFloat(formData.ph) : undefined,
        updated_rainfall: formData.updated_rainfall ? parseFloat(formData.updated_rainfall) : undefined,
        States: formData.States || undefined,
        season: formData.season || undefined,
      };

      const result = await updateProfile({ soilMetrics });
      if (result.success) {
        toast.success('Soil metrics saved successfully! These values will now prefill forms across the application.');
      }
    } catch (error) {
      toast.error('Failed to save soil metrics');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = async () => {
    setLoading(true);
    try {
      const response = await api.get('/crops/sample-crop-input');
      setFormData({
        N: formatNumericValue(response.data.N),
        P: formatNumericValue(response.data.P),
        K: formatNumericValue(response.data.K),
        temperature: formatNumericValue(response.data.temperature),
        humidity: formatNumericValue(response.data.humidity),
        ph: formatNumericValue(response.data.ph),
        updated_rainfall: formatNumericValue(response.data.updated_rainfall),
        States: response.data.States || formData.States,
        season: response.data.season || formData.season,
      });
      toast.info('Sample data loaded. Review and save if needed.');
    } catch (error) {
      toast.error('Failed to load sample data');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const [testRecords, setTestRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [showTestSelector, setShowTestSelector] = useState(false); // Will be set to true when data loads
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [csvLoading, setCsvLoading] = useState(true);
  const [hasLoadedCSV, setHasLoadedCSV] = useState(false);

  // Auto-load CSV data on component mount (only once)
  useEffect(() => {
    // Prevent double loading in React StrictMode
    if (hasLoadedCSV) return;

    let isMounted = true;
    const loadCSVData = async () => {
      setCsvLoading(true);
      try {
        const response = await api.get('/crops/test-samples');
        if (!isMounted) return; // Prevent state update if component unmounted

        if (response.data.records && response.data.records.length > 0) {
          setTestRecords(response.data.records);
          setFilteredRecords(response.data.records);
          setShowTestSelector(true);
          setHasLoadedCSV(true);
          toast.success(`${response.data.count} CSV records loaded successfully.`);
        } else {
          toast.error('No test data available in CSV');
          setShowTestSelector(false);
          setHasLoadedCSV(true);
        }
      } catch (error) {
        if (!isMounted) return;
        toast.error('Failed to load test CSV data');
        console.error('Error:', error);
        setShowTestSelector(false);
        setHasLoadedCSV(true);
      } finally {
        if (isMounted) {
          setCsvLoading(false);
        }
      }
    };
    
    loadCSVData();

    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, [hasLoadedCSV]);

  // Filter records based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredRecords(testRecords);
      setCurrentPage(1);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const filtered = testRecords.filter((record) => {
      return (
        String(record.N || '').toLowerCase().includes(query) ||
        String(record.P || '').toLowerCase().includes(query) ||
        String(record.K || '').toLowerCase().includes(query) ||
        String(record.temperature || '').toLowerCase().includes(query) ||
        String(record.humidity || '').toLowerCase().includes(query) ||
        String(record.ph || '').toLowerCase().includes(query) ||
        String(record.updated_rainfall || '').toLowerCase().includes(query) ||
        String(record.States || '').toLowerCase().includes(query) ||
        String(record.season || '').toLowerCase().includes(query) ||
        String(record.label || '').toLowerCase().includes(query)
      );
    });
    setFilteredRecords(filtered);
    setCurrentPage(1); // Reset to first page on new search
  }, [searchQuery, testRecords]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
  const currentRecords = filteredRecords.slice(startIndex, endIndex);

  const handleLoadTestCSV = async () => {
    setCsvLoading(true);
    try {
      const response = await api.get('/crops/test-samples');
      if (response.data.records && response.data.records.length > 0) {
        setTestRecords(response.data.records);
        setFilteredRecords(response.data.records);
        setShowTestSelector(true);
        setSearchQuery(''); // Clear search on refresh
        setCurrentPage(1); // Reset to first page
        setHasLoadedCSV(true);
        toast.success(`${response.data.count} CSV records refreshed successfully.`);
      } else {
        toast.error('No test data available in CSV');
        setShowTestSelector(false);
      }
    } catch (error) {
      toast.error('Failed to load test CSV data');
      console.error('Error:', error);
    } finally {
      setCsvLoading(false);
    }
  };

  const loadTestRecord = (record) => {
    setFormData({
      N: formatNumericValue(record.N),
      P: formatNumericValue(record.P),
      K: formatNumericValue(record.K),
      temperature: formatNumericValue(record.temperature),
      humidity: formatNumericValue(record.humidity),
      ph: formatNumericValue(record.ph),
      updated_rainfall: formatNumericValue(record.updated_rainfall),
      States: record.States || formData.States,
      season: record.season || formData.season,
    });
    // Keep CSV data table visible after loading a record
    // setShowTestSelector(false); // Removed - table should stay visible
  };

  const seasons = ['Kharif', 'Rabi', 'Zaid', 'Summer', 'Winter', 'Spring', 'Autumn'];

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Soil Metrics</h1>
        <p className="page-subtitle">Manage your soil and climate parameters. These values will be used to prefill forms across the application.</p>
      </div>

      <div className="card" style={{ marginBottom: '30px' }}>
        <div className="card-header">
          <div className="card-header-icon">
            <FiLayers size={24} />
          </div>
          <h3 className="card-title">Soil & Climate Parameters</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="N">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Nitrogen (N) - kg/ha
              </label>
              <input
                type="number"
                id="N"
                name="N"
                value={formData.N}
                onChange={handleChange}
                placeholder="e.g., 28"
                step="0.01"
              />
            </div>

            <div className="form-group">
              <label htmlFor="P">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Phosphorus (P) - kg/ha
              </label>
              <input
                type="number"
                id="P"
                name="P"
                value={formData.P}
                onChange={handleChange}
                placeholder="e.g., 80"
                step="0.01"
              />
            </div>

            <div className="form-group">
              <label htmlFor="K">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Potassium (K) - kg/ha
              </label>
              <input
                type="number"
                id="K"
                name="K"
                value={formData.K}
                onChange={handleChange}
                placeholder="e.g., 18"
                step="0.01"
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
              />
            </div>

            <div className="form-group">
              <label htmlFor="humidity">
                <FiDroplet size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Humidity (%)
              </label>
              <input
                type="number"
                id="humidity"
                name="humidity"
                value={formData.humidity}
                onChange={handleChange}
                placeholder="e.g., 20.91"
                step="0.01"
                min="0"
                max="100"
              />
            </div>

            <div className="form-group">
              <label htmlFor="ph">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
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
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="updated_rainfall">
                <FiCloud size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Rainfall (mm)
              </label>
              <input
                type="number"
                id="updated_rainfall"
                name="updated_rainfall"
                value={formData.updated_rainfall}
                onChange={handleChange}
                placeholder="e.g., 114.28"
                step="0.01"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="States">
                <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                State
              </label>
              {availableStates.length > 0 ? (
                <select
                  id="States"
                  name="States"
                  value={formData.States}
                  onChange={handleChange}
                >
                  <option value="">Select a state</option>
                  {availableStates.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  id="States"
                  name="States"
                  value={formData.States}
                  onChange={handleChange}
                  placeholder="e.g., Maharashtra"
                />
              )}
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
              >
                {seasons.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              <FiSave size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              {loading ? 'Saving...' : 'Save Metrics'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLoadSample}
              disabled={loading}
            >
              <FiRefreshCw size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Load Sample Data
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLoadTestCSV}
              disabled={csvLoading || loading}
            >
              <FiDatabase size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              {csvLoading ? 'Loading...' : 'Refresh CSV Data'}
            </button>
          </div>
        </form>

        {/* CSV Data Table with Search and Pagination */}
        {showTestSelector && (
          <div className="csv-data-container" style={{ marginTop: '30px' }}>
            <div className="csv-data-header">
              <div className="csv-data-title-section">
                <h4 className="csv-data-title">
                  <FiDatabase size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  CSV Test Data Records
                </h4>
                <span className="csv-data-count">
                  {filteredRecords.length} of {testRecords.length} records
                  {searchQuery && ` (filtered)`}
                </span>
              </div>
              <button
                type="button"
                className="csv-close-button"
                onClick={() => setShowTestSelector(false)}
                aria-label="Close CSV data table"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Search and Controls Bar */}
            <div className="csv-controls-bar">
              <div className="csv-search-container">
                <FiSearch size={18} className="csv-search-icon" />
                <input
                  type="text"
                  className="csv-search-input"
                  placeholder="Search by N, P, K, State, Season, Temperature, Humidity, pH, Rainfall, or Crop..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="csv-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <FiX size={16} />
                  </button>
                )}
              </div>
              <div className="csv-pagination-controls">
                <label className="csv-records-label">
                  Records per page:
                  <select
                    className="csv-records-select"
                    value={recordsPerPage}
                    onChange={(e) => {
                      setRecordsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Loading State */}
            {csvLoading && (
              <div className="csv-loading-state">
                <FiRefreshCw size={24} className="spinning" />
                <span>Loading CSV data...</span>
              </div>
            )}

            {/* Table Container */}
            {!csvLoading && (
              <>
                <div className="csv-data-table-wrapper">
                  <div className="csv-data-table">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>N</th>
                          <th>P</th>
                          <th>K</th>
                          <th>Temp (°C)</th>
                          <th>Humidity (%)</th>
                          <th>pH</th>
                          <th>Rainfall (mm)</th>
                          <th>State</th>
                          <th>Season</th>
                          <th>Crop</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentRecords.length > 0 ? (
                          currentRecords.map((record, index) => (
                            <tr key={record.id || startIndex + index}>
                              <td>{startIndex + index + 1}</td>
                              <td>{record.N || '-'}</td>
                              <td>{record.P || '-'}</td>
                              <td>{record.K || '-'}</td>
                              <td>{record.temperature ? Number(record.temperature).toFixed(2) : '-'}</td>
                              <td>{record.humidity ? Number(record.humidity).toFixed(2) : '-'}</td>
                              <td>{record.ph ? Number(record.ph).toFixed(2) : '-'}</td>
                              <td>{record.updated_rainfall ? Number(record.updated_rainfall).toFixed(2) : '-'}</td>
                              <td>{record.States || '-'}</td>
                              <td>{record.season || '-'}</td>
                              <td>{record.label || '-'}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn-prefill"
                                  onClick={() => {
                                    loadTestRecord(record);
                                    toast.success('Record loaded into form. Review and save if needed.');
                                  }}
                                >
                                  Load
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="12" className="csv-empty-state">
                              {searchQuery ? 'No records found matching your search.' : 'No records available.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pagination */}
                {filteredRecords.length > 0 && (
                  <div className="csv-pagination">
                    <div className="csv-pagination-info">
                      Showing {startIndex + 1} to {Math.min(endIndex, filteredRecords.length)} of {filteredRecords.length} records
                    </div>
                    <div className="csv-pagination-buttons">
                      <button
                        type="button"
                        className="csv-pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        aria-label="Previous page"
                      >
                        <FiChevronLeft size={18} />
                        <span>Previous</span>
                      </button>
                      <div className="csv-pagination-numbers">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              className={`csv-pagination-number ${currentPage === pageNum ? 'active' : ''}`}
                              onClick={() => setCurrentPage(pageNum)}
                              aria-label={`Go to page ${pageNum}`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        className="csv-pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        aria-label="Next page"
                      >
                        <span>Next</span>
                        <FiChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-header-icon">
            <FiInfo size={24} />
          </div>
          <h3 className="card-title">About Soil Metrics</h3>
        </div>
        <div style={{ padding: '20px' }}>
          <p style={{ marginBottom: '15px', lineHeight: '1.6' }}>
            <strong>Why save soil metrics?</strong>
          </p>
          <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
            <li>Your saved metrics will automatically prefill forms in Crop Recommendation and other features</li>
            <li>This saves time and ensures consistency across your analyses</li>
            <li>You can update these values anytime as your soil conditions change</li>
            <li>All fields are optional - fill in only what you know</li>
          </ul>
          <p style={{ marginTop: '15px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
            <strong>Tip:</strong> Use "Load Sample Data" to see example values, then adjust them to match your actual conditions.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SoilMetrics;
