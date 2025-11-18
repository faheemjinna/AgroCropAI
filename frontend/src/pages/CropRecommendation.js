import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { FiCrop, FiCheckCircle, FiPackage, FiDroplet, FiLayers, FiCalendar } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import '../App.css';

const CropRecommendation = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [formData, setFormData] = useState({
    season: '',
    soilType: user?.farmDetails?.soilType || '',
    irrigationType: user?.farmDetails?.irrigationType || '',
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
      const response = await api.post('/crops/recommend', {
        ...formData,
        location: user?.location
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
        <h1 className="page-title">Crop Recommendation</h1>
        <p className="page-subtitle">Get AI-powered crop recommendations based on your farm details</p>
      </motion.div>

      <motion.div 
        className="card" 
        style={{ marginBottom: '30px' }}
        variants={cardVariants}
        whileHover={{ scale: 1.01 }}
      >
        <div className="card-header">
          <div className="card-header-icon">
            <FiCrop size={24} />
          </div>
          <h3 className="card-title">Recommendation Parameters</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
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

            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
              <label htmlFor="soilType">
                <FiLayers size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Soil Type
              </label>
              <input
                type="text"
                id="soilType"
                name="soilType"
                value={formData.soilType}
                onChange={handleChange}
                placeholder="e.g., Loamy, Clay, Sandy"
              />
            </motion.div>
          </div>

          <div className="form-row">
            <motion.div 
              className="form-group"
              whileHover={{ scale: 1.02 }}
            >
              <label htmlFor="irrigationType">
                <FiDroplet size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Irrigation Type
              </label>
              <select
                id="irrigationType"
                name="irrigationType"
                value={formData.irrigationType}
                onChange={handleChange}
              >
                <option value="rainfed">Rainfed</option>
                <option value="irrigated">Irrigated</option>
                <option value="mixed">Mixed</option>
              </select>
            </motion.div>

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
          </div>

          <motion.button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {loading ? 'Getting Recommendations...' : 'Get Recommendations'}
          </motion.button>
        </form>
      </motion.div>

      <AnimatePresence>
        {recommendations && (
          <motion.div 
            className="card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiCheckCircle size={24} />
              </div>
              <h3 className="card-title">Recommended Crops</h3>
            </div>
            <div className="recommendations-grid">
              {recommendations.crops?.map((crop, index) => (
                <motion.div 
                  key={index} 
                  className="recommendation-card"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                >
                  <div className="recommendation-icon">
                    <FiPackage size={40} />
                  </div>
                  <h4 className="recommendation-name">{crop.name}</h4>
                  <p className="recommendation-description">{crop.description || 'Recommended for your farm conditions'}</p>
                  {crop.confidence && (
                    <div className="recommendation-confidence">
                      Confidence: {crop.confidence}%
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CropRecommendation;
