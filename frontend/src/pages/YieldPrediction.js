import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { FiBarChart2, FiTrendingUp, FiCrop, FiCalendar, FiDroplet, FiCloud } from 'react-icons/fi';
import '../App.css';

const YieldPrediction = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [formData, setFormData] = useState({
    cropName: '',
    season: '',
    expectedRainfall: '',
    expectedTemperature: '',
    farmSize: user?.farmDetails?.farmSize || '',
  });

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
      const response = await api.post('/crops/predict-yield', {
        ...formData,
        location: user?.location,
        farmDetails: user?.farmDetails
      });
      setPrediction(response.data);
      toast.success('Yield prediction generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to predict yield');
      console.error('Error:', error);
    } finally {
      setLoading(false);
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
                <option value="spring">Spring</option>
                <option value="summer">Summer</option>
                <option value="autumn">Autumn</option>
                <option value="winter">Winter</option>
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
      </div>

      {prediction && (
        <div className="card">
          <div className="card-header">
            <div className="card-header-icon">
              <FiTrendingUp size={24} />
            </div>
            <h3 className="card-title">Yield Prediction Results</h3>
          </div>
          <div className="prediction-results">
            <div className="prediction-card">
              <div className="prediction-label">Predicted Yield</div>
              <div className="prediction-value">
                {prediction.predictedYield} {prediction.unit || 'kg/hectare'}
              </div>
            </div>
            {prediction.confidence && (
              <div className="prediction-card">
                <div className="prediction-label">Confidence Level</div>
                <div className="prediction-value">{prediction.confidence}%</div>
              </div>
            )}
            {prediction.factors && (
              <div className="prediction-factors">
                <h4>Key Factors</h4>
                <ul>
                  {prediction.factors.map((factor, index) => (
                    <li key={index}>
                      {factor}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default YieldPrediction;
