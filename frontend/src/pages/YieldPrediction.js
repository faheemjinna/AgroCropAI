import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { FiBarChart2, FiTrendingUp, FiCrop, FiCalendar, FiDroplet, FiCloud } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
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
        <h1 className="page-title">Yield Prediction</h1>
        <p className="page-subtitle">Predict crop yields using advanced AI models and historical data</p>
      </motion.div>

      <motion.div 
        className="card" 
        style={{ marginBottom: '30px' }}
        variants={cardVariants}
        whileHover={{ scale: 1.01 }}
      >
        <div className="card-header">
          <div className="card-header-icon">
            <FiBarChart2 size={24} />
          </div>
          <h3 className="card-title">Prediction Parameters</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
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
            </motion.div>

            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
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
            </motion.div>
          </div>

          <div className="form-row">
            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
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
            </motion.div>

            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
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
            </motion.div>
          </div>

          <motion.div 
            className="form-group"
            whileHover={{ scale: 1.02 }}
          >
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
          </motion.div>

          <motion.button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? 'Predicting Yield...' : 'Predict Yield'}
          </motion.button>
        </form>
      </motion.div>

      <AnimatePresence>
        {prediction && (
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
              <h3 className="card-title">Yield Prediction Results</h3>
            </div>
            <div className="prediction-results">
              <motion.div 
                className="prediction-card"
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300 }}
                whileHover={{ scale: 1.05 }}
              >
                <div className="prediction-label">Predicted Yield</div>
                <div className="prediction-value">
                  {prediction.predictedYield} {prediction.unit || 'kg/hectare'}
                </div>
              </motion.div>
              {prediction.confidence && (
                <motion.div 
                  className="prediction-card"
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
                  whileHover={{ scale: 1.05 }}
                >
                  <div className="prediction-label">Confidence Level</div>
                  <div className="prediction-value">{prediction.confidence}%</div>
                </motion.div>
              )}
              {prediction.factors && (
                <motion.div 
                  className="prediction-factors"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <h4>Key Factors</h4>
                  <ul>
                    {prediction.factors.map((factor, index) => (
                      <motion.li 
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + index * 0.1 }}
                      >
                        {factor}
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default YieldPrediction;
