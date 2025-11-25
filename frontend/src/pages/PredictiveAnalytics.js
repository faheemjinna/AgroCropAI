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

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Predictive Analytics</h1>
        <p className="page-subtitle">Track your farming performance and get insights</p>
      </div>

      {loading ? (
        <div className="card">
          <div className="loading-state">Loading analytics...</div>
        </div>
      ) : (
        <>
          <div className="analytics-grid">
            <div className="analytics-card">
              <div className="analytics-icon">
                <FiCrop size={32} />
              </div>
              <div className="analytics-label">Total Crops</div>
              <div className="analytics-value">{analytics?.totalCrops || 0}</div>
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiBarChart2 size={32} />
              </div>
              <div className="analytics-label">Average Yield</div>
              <div className="analytics-value">
                {analytics?.averageYield || 0} kg/hectare
              </div>
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiStar size={32} />
              </div>
              <div className="analytics-label">Best Performing Crop</div>
              <div className="analytics-value">{analytics?.bestPerformingCrop || 'N/A'}</div>
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiTrendingUp size={32} />
              </div>
              <div className="analytics-label">Growth Rate</div>
              <div className="analytics-value">+12.5%</div>
            </div>
          </div>

          <div className="card" style={{ marginTop: '30px' }}>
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
                    <div key={index} className="trend-item">
                      <div className="trend-season">{trend.season}</div>
                      <div className="trend-value">{trend.value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No seasonal data available yet. Start using crop recommendations and yield predictions to build your analytics.</p>
                </div>
              )}
            </div>
          </div>

          <div className="card" style={{ marginTop: '30px' }}>
            <div className="card-header">
              <div className="card-header-icon">
                <FiZap size={24} />
              </div>
              <h3 className="card-title">Insights & Recommendations</h3>
            </div>
            <div className="insights-container">
              <div className="insight-item">
                <div className="insight-icon">
                  <FiCrop size={32} />
                </div>
                <div className="insight-content">
                  <h4>Optimize Crop Selection</h4>
                  <p>Based on your farm location and soil type, consider diversifying your crop selection for better yield stability.</p>
                </div>
              </div>
              <div className="insight-item">
                <div className="insight-icon">
                  <FiDroplet size={32} />
                </div>
                <div className="insight-content">
                  <h4>Irrigation Management</h4>
                  <p>Monitor soil moisture levels and adjust irrigation schedules based on seasonal weather patterns.</p>
                </div>
              </div>
              <div className="insight-item">
                <div className="insight-icon">
                  <FiCloud size={32} />
                </div>
                <div className="insight-content">
                  <h4>Climate Adaptation</h4>
                  <p>Stay updated with weather forecasts and adjust planting schedules accordingly for optimal yields.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PredictiveAnalytics;
