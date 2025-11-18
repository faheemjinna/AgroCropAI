import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiCrop, 
  FiBarChart2, 
  FiStar, 
  FiTrendingUp,
  FiActivity,
  FiZap,
  FiDroplet,
  FiCloud
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import '../App.css';

const PredictiveAnalytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      setAnalytics({
        totalCrops: 0,
        averageYield: 0,
        bestPerformingCrop: 'N/A',
        seasonalTrends: []
      });
    } catch (error) {
      toast.error('Failed to load analytics');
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
        <h1 className="page-title">Predictive Analytics</h1>
        <p className="page-subtitle">Track your farming performance and get insights</p>
      </motion.div>

      {loading ? (
        <motion.div 
          className="card"
          variants={cardVariants}
        >
          <div className="loading-state">Loading analytics...</div>
        </motion.div>
      ) : (
        <>
          <div className="analytics-grid">
            <motion.div 
              className="analytics-card"
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5, rotate: 2 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="analytics-icon">
                <FiCrop size={32} />
              </div>
              <div className="analytics-label">Total Crops</div>
              <div className="analytics-value">{analytics?.totalCrops || 0}</div>
            </motion.div>

            <motion.div 
              className="analytics-card"
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5, rotate: -2 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="analytics-icon">
                <FiBarChart2 size={32} />
              </div>
              <div className="analytics-label">Average Yield</div>
              <div className="analytics-value">
                {analytics?.averageYield || 0} kg/hectare
              </div>
            </motion.div>

            <motion.div 
              className="analytics-card"
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5, rotate: 2 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="analytics-icon">
                <FiStar size={32} />
              </div>
              <div className="analytics-label">Best Performing Crop</div>
              <div className="analytics-value">{analytics?.bestPerformingCrop || 'N/A'}</div>
            </motion.div>

            <motion.div 
              className="analytics-card"
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5, rotate: -2 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="analytics-icon">
                <FiTrendingUp size={32} />
              </div>
              <div className="analytics-label">Growth Rate</div>
              <div className="analytics-value">+12.5%</div>
            </motion.div>
          </div>

          <motion.div 
            className="card" 
            style={{ marginTop: '30px' }}
            variants={cardVariants}
            whileHover={{ scale: 1.01 }}
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiActivity size={24} />
              </div>
              <h3 className="card-title">Seasonal Trends</h3>
            </div>
            <div className="trends-container">
              {analytics?.seasonalTrends?.length > 0 ? (
                <div className="trends-list">
                  {analytics.seasonalTrends.map((trend, index) => (
                    <motion.div 
                      key={index} 
                      className="trend-item"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02, x: 5 }}
                    >
                      <div className="trend-season">{trend.season}</div>
                      <div className="trend-value">{trend.value}</div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No seasonal data available yet. Start using crop recommendations and yield predictions to build your analytics.</p>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div 
            className="card" 
            style={{ marginTop: '30px' }}
            variants={cardVariants}
            whileHover={{ scale: 1.01 }}
          >
            <div className="card-header">
              <div className="card-header-icon">
                <FiZap size={24} />
              </div>
              <h3 className="card-title">Insights & Recommendations</h3>
            </div>
            <div className="insights-container">
              <motion.div 
                className="insight-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                whileHover={{ scale: 1.02, x: 5 }}
              >
                <div className="insight-icon">
                  <FiCrop size={32} />
                </div>
                <div className="insight-content">
                  <h4>Optimize Crop Selection</h4>
                  <p>Based on your farm location and soil type, consider diversifying your crop selection for better yield stability.</p>
                </div>
              </motion.div>
              <motion.div 
                className="insight-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                whileHover={{ scale: 1.02, x: 5 }}
              >
                <div className="insight-icon">
                  <FiDroplet size={32} />
                </div>
                <div className="insight-content">
                  <h4>Irrigation Management</h4>
                  <p>Monitor soil moisture levels and adjust irrigation schedules based on seasonal weather patterns.</p>
                </div>
              </motion.div>
              <motion.div 
                className="insight-item"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.02, x: 5 }}
              >
                <div className="insight-icon">
                  <FiCloud size={32} />
                </div>
                <div className="insight-content">
                  <h4>Climate Adaptation</h4>
                  <p>Stay updated with weather forecasts and adjust planting schedules accordingly for optimal yields.</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

export default PredictiveAnalytics;
